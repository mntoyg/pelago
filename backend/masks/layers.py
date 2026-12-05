"""Read the polygon layers of one area from backend/config/layers/<area_id>/ (untrusted files, validated before use).

A layer is either usable or absent. Anything wrong with a file (missing, symlink, too big, not JSON, not polygons, NaN,
out-of-range coordinate, unclosed ring, no overlap with the area) makes the layer ABSENT with a short reason code, and an
absent layer means "unknown" in the mask, which is never recommended. The reason is a code, not the file's text.
"""
from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass, field
from pathlib import Path

from ingest.config import _AREA_ID
from .fetch_eez import check_collection

LAYERS_DIR = Path(__file__).resolve().parent.parent / "config" / "layers"
MAX_FILE_BYTES = 40 * 1024 * 1024
BOUNDARY_FILE = "boundary.json"
MAX_BOUNDARY_BYTES = 4096
FILES = {"land": "land.geojson", "eez": "eez.geojson", "internal_waters": "internal_waters.geojson"}


class LayerError(ValueError):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


@dataclass(frozen=True)
class Boundary:
    iso_ter1: str
    accept: dict[str, tuple[str, ...]]


@dataclass
class LoadedLayers:
    geoms: dict[str, list[str]] = field(default_factory=dict)       # layer -> GeoJSON geometry strings
    sha256: dict[str, str] = field(default_factory=dict)            # layer -> hash of the file bytes
    problems: dict[str, str] = field(default_factory=dict)          # layer -> reason code (absent layers only)

    @property
    def land(self) -> list[str] | None:
        return self.geoms.get("land")

    @property
    def eez(self) -> list[str] | None:
        """EEZ and internal waters together: the national waters. Needs both files (and see geo.py: also the land)."""
        if "eez" in self.geoms and "internal_waters" in self.geoms:
            return self.geoms["eez"] + self.geoms["internal_waters"]
        return None


def _bbox_of(doc) -> tuple[float, float, float, float]:
    xs, ys = [], []
    for f in doc["features"]:
        g = f["geometry"]
        for poly in ([g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]):
            for ring in poly:
                xs += [p[0] for p in ring]
                ys += [p[1] for p in ring]
    return min(xs), min(ys), max(xs), max(ys)


def read_boundary(path: Path) -> tuple[Boundary, str]:
    """Read and validate a layer selector and return it with the hash of its source bytes."""
    try:
        if path.is_symlink() or not path.is_file():
            raise LayerError("boundary_missing")
        with path.open("rb") as source:
            data = source.read(MAX_BOUNDARY_BYTES + 1)
    except LayerError:
        raise
    except OSError:
        raise LayerError("boundary_missing") from None
    if len(data) > MAX_BOUNDARY_BYTES:
        raise LayerError("boundary_invalid")
    try:
        doc = json.loads(data.decode("utf-8"), parse_constant=_reject_constant, object_pairs_hook=_unique_object)
    except (UnicodeDecodeError, ValueError, RecursionError):
        raise LayerError("boundary_invalid") from None
    if not isinstance(doc, dict) or set(doc) != {"iso_ter1", "accept"}:
        raise LayerError("boundary_invalid")
    iso_ter1 = doc["iso_ter1"]
    accept = doc["accept"]
    if not isinstance(iso_ter1, str) or len(iso_ter1) != 3 or not all("A" <= ch <= "Z" for ch in iso_ter1):
        raise LayerError("boundary_invalid")
    if not isinstance(accept, dict) or set(accept) != {"eez", "internal_waters"}:
        raise LayerError("boundary_invalid")
    accepted: dict[str, tuple[str, ...]] = {}
    for name, values in accept.items():
        if not isinstance(values, list) or not values:
            raise LayerError("boundary_invalid")
        if any(not isinstance(value, str) or not value.strip() for value in values):
            raise LayerError("boundary_invalid")
        accepted[name] = tuple(values)
    return Boundary(iso_ter1, accepted), hashlib.sha256(data).hexdigest()


def read_layer_file(path: Path, area_bbox, keep: tuple[str, tuple[str, ...]] | None = None,
                    allow_empty: bool = False) -> tuple[list[str], str]:
    """(GeoJSON geometry strings, sha256 of the bytes). Raises LayerError(code)."""
    try:
        if path.is_symlink() or not path.is_file():
            raise LayerError("missing")
        if path.stat().st_size > MAX_FILE_BYTES:
            raise LayerError("too_large")
        data = path.read_bytes()
    except OSError:
        raise LayerError("unreadable") from None
    try:
        doc = json.loads(data.decode("utf-8"), parse_constant=_reject_constant)
    except (UnicodeDecodeError, ValueError):
        raise LayerError("not_json") from None
    try:
        check_collection(doc, allow_empty=allow_empty)
    except (ValueError, TypeError, KeyError, IndexError):
        raise LayerError("bad_geometry") from None
    features = doc["features"]
    if keep is not None:
        keep_iso_ter1, accepted_values = keep
        features = [f for f in features if isinstance(f.get("properties"), dict)
                    and f["properties"].get("iso_ter1") == keep_iso_ter1
                    and f["properties"].get("pol_type") in accepted_values]
    if not features:
        if allow_empty:
            return [], hashlib.sha256(data).hexdigest()
        raise LayerError("no_national_feature")
    selected = {"type": "FeatureCollection", "features": features}
    x0, y0, x1, y1 = _bbox_of(selected)
    a0, b0, a1, b1 = area_bbox
    if x1 < a0 or x0 > a1 or y1 < b0 or y0 > b1:
        raise LayerError("no_overlap")
    return [json.dumps(f["geometry"], separators=(",", ":")) for f in features], hashlib.sha256(data).hexdigest()


def _reject_constant(name):         # json accepts NaN / Infinity by default; refuse them
    raise ValueError("non-finite number")


def _unique_object(pairs: list[tuple[str, object]]) -> dict[str, object]:
    """Reject duplicate JSON keys so the boundary policy has one unambiguous value per key."""
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate JSON key")
        result[key] = value
    return result


def load_layers(area_id: str, area_bbox, directory: Path | None = None) -> LoadedLayers:
    if not _AREA_ID.fullmatch(area_id):          # also blocks path traversal through the folder name
        raise LayerError("bad_area_id")
    base = (directory or LAYERS_DIR) / area_id
    out = LoadedLayers()
    try:
        boundary, out.sha256["boundary"] = read_boundary(base / BOUNDARY_FILE)
    except LayerError as exc:
        for name in ("eez", "internal_waters"):
            out.problems[name] = exc.code
        boundary = None
    for name, fname in FILES.items():
        if name in ("eez", "internal_waters") and boundary is None:
            continue
        try:
            if name == "land":
                out.geoms[name], out.sha256[name] = read_layer_file(base / fname, area_bbox)
            elif name == "eez":
                out.geoms[name], out.sha256[name] = read_layer_file(
                    base / fname, area_bbox, (boundary.iso_ter1, boundary.accept["eez"])
                )
            else:
                out.geoms[name], out.sha256[name] = read_layer_file(
                    base / fname, area_bbox, (boundary.iso_ter1, boundary.accept["internal_waters"]), allow_empty=True
                )
        except LayerError as exc:
            out.problems[name] = exc.code
    return out
