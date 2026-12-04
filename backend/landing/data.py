"""Read the landing files (CSV or .xlsx, standard library only). The files are data from outside: validate everything."""
from __future__ import annotations

import csv
import hashlib
import io
import math
import re
import xml.etree.ElementTree as ET
import zipfile
import zlib
from dataclasses import dataclass
from pathlib import Path

COLUMNS = ("ปี", "เดือน", "ประเภทการทำการประมง", "เครื่องมือ", "จังหวัด", "ชนิดสัตว์น้ำ", "ปริมาณ (ตัน)", "มูลค่า (พันบาท)")
THAI_MONTHS = ("มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน",
               "ตุลาคม", "พฤศจิกายน", "ธันวาคม")
# 2562 records one trash-fish category that later years split in two; the split names are joined back to it.
SPECIES_ALIASES = {"ปลาเลยผิวน้ำ": "ปลาเลย", "ปลาเลยหน้าดิน": "ปลาเลย"}
BUDDHIST_OFFSET = 543
MAX_FILE_BYTES = 50 * 1024 * 1024
_NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


class DataError(ValueError):
    """A landing file cannot be used. The message names the file and row, never the row's content."""


@dataclass(frozen=True)
class LandingRow:
    year: int           # CE
    month: int          # 1..12
    province: str
    species: str
    gear: str
    tonnes: float
    value_kthb: float   # thousand baht


def _name(text: str) -> str:
    return " ".join(text.split())


def _number(text: str) -> float:
    value = float(text.replace(",", "").strip())
    if not math.isfinite(value) or value < 0:
        raise ValueError("not a finite non-negative number")
    return value


def _csv_rows(raw: bytes) -> list[list[str]]:
    return list(csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline="")))


def _xlsx_rows(raw: bytes) -> list[list[str]]:
    with zipfile.ZipFile(io.BytesIO(raw)) as book:
        if sum(item.file_size for item in book.infolist()) > 4 * MAX_FILE_BYTES:
            raise ValueError("workbook too large")
        shared = []
        if "xl/sharedStrings.xml" in book.namelist():
            for item in ET.fromstring(book.read("xl/sharedStrings.xml")).findall(f"{_NS}si"):
                shared.append("".join(t.text or "" for t in item.iter(f"{_NS}t")))
        sheet = ET.fromstring(book.read("xl/worksheets/sheet1.xml"))
    rows = []
    for row in sheet.iter(f"{_NS}row"):
        cells = {}
        for cell in row.findall(f"{_NS}c"):
            column = re.match(r"[A-Z]+", cell.get("r", "")).group()
            node = cell.find(f"{_NS}v")
            text = "" if node is None else node.text or ""
            if cell.get("t") == "s" and text:
                text = shared[int(text)]
            cells[column] = text
        rows.append([cells.get(letter, "") for letter in "ABCDEFGH"])
    return rows


def read_file(path: Path) -> list[LandingRow]:
    try:
        if path.stat().st_size > MAX_FILE_BYTES:
            raise DataError(f"{path.name}: file too large")
        raw = path.read_bytes()
        table = _xlsx_rows(raw) if path.suffix.lower() == ".xlsx" else _csv_rows(raw)
    except DataError:
        raise
    except (OSError, ValueError, KeyError, IndexError, AttributeError, csv.Error, zipfile.BadZipFile, zlib.error,
            ET.ParseError) as exc:
        raise DataError(f"{path.name}: unreadable ({type(exc).__name__})") from None
    if not table or tuple(cell.strip() for cell in table[0]) != COLUMNS:
        raise DataError(f"{path.name}: unexpected header")
    out = []
    for number, row in enumerate(table[1:], 2):
        if not any(cell.strip() for cell in row):
            continue
        try:
            year, month, _, gear, province, species, tonnes, value = row
            record = LandingRow(int(year.strip()) - BUDDHIST_OFFSET, THAI_MONTHS.index(month.strip()) + 1,
                                _name(province), SPECIES_ALIASES.get(_name(species), _name(species)), _name(gear),
                                _number(tonnes), _number(value))
            if not record.province or not record.species or not 1900 <= record.year <= 2200:
                raise ValueError("empty name or impossible year")
        except ValueError:
            raise DataError(f"{path.name}: row {number} is invalid") from None
        out.append(record)
    return out


def read_dir(path: Path) -> tuple[list[LandingRow], dict[str, str]]:
    """Every landing_*.csv / .xlsx of a folder, with the sha256 of each file."""
    files = sorted(p for p in path.glob("landing_*") if p.suffix.lower() in (".csv", ".xlsx"))
    if not files:
        raise DataError(f"no landing_*.csv or .xlsx file in {path.name or path}")
    rows: list[LandingRow] = []
    hashes = {}
    for file in files:
        rows.extend(read_file(file))
        hashes[file.name] = hashlib.sha256(file.read_bytes()).hexdigest()
    return rows, hashes
