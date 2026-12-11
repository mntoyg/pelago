"""Fit, measure against simple baselines on a year never used for fitting, save as JSON, and answer from the file.

The ridge regression predicts log1p(tonnes). It is served only when its error on the test year is strictly lower than
both baselines; otherwise the better baseline is served and the answer says so.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np

from .data import LandingRow
from .features import FEATURE_VERSION, design_row, eligible, monthly_table

PENALTIES = (0.1, 1.0, 3.0, 10.0, 30.0, 100.0)
METHODS = ("ridge", "same_month_last_year", "month_mean")
LIMITS = ("commercial_fisheries_only", "landing_place_not_fishing_place", "not_a_forecast_of_this_year",
          "not_a_catch_promise")
MAX_SPECIES = 5
MAX_MODEL_BYTES = 20 * 1024 * 1024
TONNE_FIELDS = ("month_mean", "month_min", "month_max", "last_year")
# A size training cannot reach. Ridge never scores worse than all-zero weights, so ||weights||^2 is at most
# ||y - mean(y)||^2 / penalty. With y = log1p(tonnes) within 0..20 (the clip in `_ridge_tonnes`), up to a million
# monthly cells and the smallest penalty, 0.1, that norm is below 32,000. The intercept is
# mean(y) - mean(x) . weights, and the mean feature row has a norm below 30, so it stays below a million too.
MAX_WEIGHT = 1e6


class ModelError(ValueError):
    """The model file exists but cannot be trusted."""


def fit_ridge(x: np.ndarray, y: np.ndarray, penalty: float) -> np.ndarray:
    """Closed-form ridge. Returns [intercept, weights...]; the intercept is not penalised."""
    x_mean, y_mean = x.mean(axis=0), y.mean()
    centred = x - x_mean
    gram = centred.T @ centred + penalty * np.eye(x.shape[1])
    weights = np.linalg.solve(gram, centred.T @ (y - y_mean))
    return np.concatenate(([y_mean - x_mean @ weights], weights))


def release_choice(mae_ridge: float, mae_last_year: float, mae_month_mean: float) -> str:
    if mae_ridge < mae_last_year and mae_ridge < mae_month_mean:
        return "ridge"
    return "same_month_last_year" if mae_last_year < mae_month_mean else "month_mean"


def _names(series):
    return sorted({p for p, _ in series}), sorted({s for _, s in series})


def _history(values: np.ndarray) -> tuple[float, np.ndarray]:
    """(mean log tonnes of the series, mean log tonnes of each month) over the given years."""
    logs = np.log1p(values)
    return float(np.nanmean(logs)), np.nanmean(logs, axis=0)


def _matrix(means, series, provinces, species):
    """One row per series and month 1..12, in that order."""
    return np.array([design_row(means[key][0], means[key][1][month - 1], provinces.index(key[0]), len(provinces),
                                species.index(key[1]), len(species), month)
                     for key in series for month in range(1, 13)])


def _fit(table, series, provinces, species, years: slice, penalty: float):
    means = {key: _history(table[key][years]) for key in series}
    x = _matrix(means, series, provinces, species)
    count = table[series[0]][years].shape[0]
    xs = np.tile(x.reshape(len(series), 12, -1), (1, count, 1)).reshape(len(series) * count * 12, -1)
    y = np.concatenate([np.log1p(table[key][years]).ravel() for key in series])
    known = ~np.isnan(y)
    return means, fit_ridge(xs[known], y[known], penalty)


def _ridge_tonnes(weights: np.ndarray, x: np.ndarray) -> np.ndarray:
    return np.maximum(np.expm1(np.clip(weights[0] + x @ weights[1:], 0.0, 20.0)), 0.0)


def _errors(predicted: np.ndarray, actual: np.ndarray) -> tuple[float, float]:
    known = ~np.isnan(actual) & ~np.isnan(predicted)
    gap = np.abs(predicted[known] - actual[known])
    return float(gap.mean()), float(gap.sum() / max(actual[known].sum(), 1e-9))


def _top5_overlap(predicted: np.ndarray, series, table, year: int) -> float:
    """Share of the real top species of each province and month (all species) found in the estimated top five."""
    shares = []
    for province in sorted({p for p, _ in series}):
        ours = [i for i, key in enumerate(series) if key[0] == province]
        for month in range(12):
            real = sorted(((v[year, month], s) for (p, s), v in table.items() if p == province and v[year, month] > 0),
                          reverse=True)[:MAX_SPECIES]
            if not real:
                continue
            guess = sorted(((np.nan_to_num(predicted[i, month]), series[i][1]) for i in ours), reverse=True)
            names = {s for value, s in guess[:MAX_SPECIES] if value > 0}
            shares.append(len(names & {s for _, s in real}) / len(real))
    return float(np.mean(shares)) if shares else 0.0


def train(rows: list[LandingRow], test_year: int = 2023, data_sha256: dict[str, str] | None = None) -> dict:
    years = sorted({row.year for row in rows if row.year <= test_year})
    gap = sorted(set(range(years[0], years[-1])) - set(years)) if years else []
    if gap:                                                    # the answer names the whole range of years
        raise ModelError(f"training data has no rows for the year(s) {', '.join(map(str, gap))}")
    if len(years) < 4 or years[-1] != test_year:
        raise ModelError("training needs at least three years before the test year, and the test year itself")
    table = monthly_table(rows, years)
    past = len(years) - 1                                      # index of the test year
    train_table = {key: values[:past] for key, values in table.items()}
    series = eligible(train_table)                             # chosen without looking at the test year
    if not series:
        raise ModelError("no province and species has 24 months of landings before the test year")
    provinces, species = _names(series)
    actual = np.array([table[key][past] for key in series])

    # the penalty is chosen on the last training year, fitted on the years before it
    def inner(penalty: float) -> float:
        means, weights = _fit(train_table, series, provinces, species, slice(0, past - 1), penalty)
        guess = _ridge_tonnes(weights, _matrix(means, series, provinces, species)).reshape(len(series), 12)
        return _errors(guess, np.array([table[key][past - 1] for key in series]))[0]

    penalty = min(PENALTIES, key=inner)
    means, evaluation = _fit(train_table, series, provinces, species, slice(0, past), penalty)
    guesses = {
        "ridge": _ridge_tonnes(evaluation, _matrix(means, series, provinces, species)).reshape(len(series), 12),
        "same_month_last_year": np.array([table[key][past - 1] for key in series]),
        "month_mean": np.array([np.nanmean(table[key][:past], axis=0) for key in series]),
    }
    # every method is judged on the same cells: a baseline that cannot answer somewhere must not change the comparison
    scored = np.all([~np.isnan(guess) for guess in guesses.values()], axis=0)
    truth = np.where(scored, actual, np.nan)
    if np.isnan(truth).all():
        raise ModelError("no month of the test year can be scored for every method")
    mae = {name: _errors(guess, truth)[0] for name, guess in guesses.items()}
    chosen = release_choice(*(mae[name] for name in METHODS))

    # serve the chosen method refitted on every year
    serving = eligible(table)
    all_provinces = sorted({province for province, _ in table})          # a quiet province answers with an empty list
    all_species = _names(serving)[1]
    final_means, final = _fit(table, serving, all_provinces, all_species, slice(0, len(years)), penalty)
    prices: dict[tuple[str, str], dict[int, list[float]]] = {}
    for row in rows:
        if row.year <= test_year:
            total = prices.setdefault((row.province, row.species), {}).setdefault(row.year, [0.0, 0.0])
            total[0] += row.tonnes
            total[1] += row.value_kthb
    entries = []
    for key in serving:
        values = table[key]
        price_year = max(year for year, (tonnes, _) in prices[key].items() if tonnes > 0)
        tonnes, value = prices[key][price_year]
        entries.append({
            "province": key[0], "species": key[1], "mean_log": final_means[key][0],
            "month_log": final_means[key][1].tolist(),
            "month_mean": np.nanmean(values, axis=0).tolist(),
            "month_min": np.nanmin(values, axis=0).tolist(),
            "month_max": np.nanmax(values, axis=0).tolist(),
            "last_year": np.nan_to_num(values[-1]).tolist(),
            "price": value / tonnes, "price_year": price_year,         # thousand baht per tonne = baht per kg
        })
    return {
        "version": FEATURE_VERSION, "chosen": chosen, "method": "ridge" if chosen == "ridge" else "baseline",
        "years": [years[0], years[-1]], "provinces": all_provinces, "species": all_species,
        "weights": final.tolist(), "evaluation_weights": evaluation.tolist(), "series": entries,
        "test": {"year": test_year, "penalty": penalty, "series": len(series), "mae": mae,
                 "wape": {name: _errors(guess, truth)[1] for name, guess in guesses.items()},
                 "top5_overlap": {name: _top5_overlap(guess, series, table, past) for name, guess in guesses.items()}},
        "data_sha256": data_sha256 or {},
    }


def save_model(document: dict, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(document, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    temporary = path.with_name(path.name + ".part")
    temporary.write_text(text, encoding="utf-8")
    temporary.replace(path)


def _finite(value) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ModelError("model holds a value that is not a finite number")
    return float(value)


class LandingModel:
    def __init__(self, document: dict):
        if document["version"] != FEATURE_VERSION:
            raise ModelError("model was built with another feature version")
        self._chosen = document["chosen"]
        if self._chosen not in METHODS:
            raise ModelError("unknown method")
        first, last = (int(_finite(v)) for v in document["years"])
        if first > last:
            raise ModelError("model years are reversed")
        self._years = (first, last)
        self._provinces = [str(p) for p in document["provinces"]]
        self._species = [str(s) for s in document["species"]]
        self._weights = np.array([_finite(v) for v in document["weights"]])
        length = len(design_row(0.0, 0.0, 0, len(self._provinces), 0, len(self._species), 1))
        if len(self._weights) != length + 1:
            raise ModelError("weights do not match the features")
        if np.any(np.abs(self._weights) > MAX_WEIGHT):
            raise ModelError("model holds a weight of an implausible size")
        self._series: dict[str, list[dict]] = {}
        for entry in document["series"]:
            item = {"species": str(entry["species"]), "mean_log": _finite(entry["mean_log"]),
                    "price": _finite(entry["price"]), "price_year": int(_finite(entry["price_year"]))}
            for field in ("month_log", "month_mean", "month_min", "month_max", "last_year"):
                item[field] = [_finite(v) for v in entry[field]]
                if len(item[field]) != 12:
                    raise ModelError("a series does not have twelve months")
            if item["price"] < 0 or any(v < 0 for field in TONNE_FIELDS for v in item[field]):
                raise ModelError("a series holds a negative price or negative tonnes")
            if any(low > high for low, high in zip(item["month_min"], item["month_max"])):
                raise ModelError("a series has a monthly minimum above its maximum")
            if item["species"] not in self._species or entry["province"] not in self._provinces:
                raise ModelError("a series names an unknown province or species")
            self._series.setdefault(entry["province"], []).append(item)
        test = document["test"]
        errors = {name: _finite(test["mae"][name]) for name in METHODS}
        if min(errors.values()) < 0:
            raise ModelError("model holds a negative test error")
        share = _finite(test["top5_overlap"][self._chosen])
        if not 0.0 <= share <= 1.0:
            raise ModelError("model holds a top-five share outside 0..1")
        self._test = {"year": int(_finite(test["year"])), "mae_model": errors["ridge"],
                      "mae_baseline": min(errors["same_month_last_year"], errors["month_mean"]), "top5_overlap": share}

    def provinces(self) -> list[str]:
        return list(self._provinces)

    def data_years(self) -> tuple[int, int]:
        return self._years

    def species(self) -> list[str]:
        return list(self._species)

    def basis(self) -> str:
        return f"typical month, {self._years[0]}-{self._years[1]} commercial landings"

    def estimate(self, province: str, month: int) -> dict | None:
        """The typical month for a province: at most five species. None means the province is unknown."""
        if type(month) is not int or not 1 <= month <= 12:
            raise ValueError("month must be an integer from 1 to 12")
        if province not in self._provinces:
            return None
        return {"province": province, "month": month, "method": "ridge" if self._chosen == "ridge" else "baseline",
                "basis": self.basis(), "species": self._month_items(province, month)[:MAX_SPECIES],
                "test": dict(self._test), "limits": list(LIMITS)}

    def places(self, species: str, month: int, province: str | None = None) -> list[dict]:
        """The provinces where `estimate` gives the species the most tonnes in that month, or only the one asked."""
        found = []
        for name in [province] if province else self._provinces:
            for item in self._month_items(name, month):
                if item["name_th"] == species:
                    found.append({"province": name, "tonnes_estimate": item["tonnes_estimate"],
                                  "price_baht_per_kg": item["price_baht_per_kg"], "price_year": item["price_year"]})
        found.sort(key=lambda p: (-p["tonnes_estimate"], p["province"]))
        return found[:MAX_SPECIES]

    def prices(self, species: str, province: str | None = None) -> list[dict]:
        """Latest yearly price per province, highest first; a price that would show as 0.0 is unknown, not free."""
        found = [{"province": name, "price_baht_per_kg": round(item["price"], 1), "price_year": item["price_year"]}
                 for name in ([province] if province else self._provinces)
                 for item in self._series.get(name, []) if item["species"] == species and round(item["price"], 1) > 0]
        found.sort(key=lambda p: (-p["price_baht_per_kg"], p["province"]))
        return found[:MAX_SPECIES]

    def _month_items(self, province: str, month: int) -> list[dict]:
        """Every species of a province with something to show in that month, most tonnes first."""
        found = []
        for item in self._series.get(province, []):
            if self._chosen == "ridge":
                row = design_row(item["mean_log"], item["month_log"][month - 1], self._provinces.index(province),
                                 len(self._provinces), self._species.index(item["species"]), len(self._species),
                                 month)
                tonnes = float(_ridge_tonnes(self._weights, row))
            else:
                tonnes = item["last_year" if self._chosen == "same_month_last_year" else "month_mean"][month - 1]
            if tonnes > 0:
                found.append({"name_th": item["species"], "tonnes_estimate": round(tonnes, 1),
                              "tonnes_min": round(item["month_min"][month - 1], 1),
                              "tonnes_max": round(item["month_max"][month - 1], 1),
                              "price_baht_per_kg": round(item["price"], 1), "price_year": item["price_year"]})
        found.sort(key=lambda s: (-s["tonnes_estimate"], s["name_th"]))
        return found


def load_model(path: Path) -> LandingModel | None:
    """None when there is no file. A file that exists but is wrong raises ModelError; it is never half used."""
    if not path.is_file():
        return None
    try:
        if path.stat().st_size > MAX_MODEL_BYTES:
            raise ModelError("model file too large")
        return LandingModel(json.loads(path.read_text(encoding="utf-8")))
    except ModelError:
        raise
    except (OSError, ValueError, KeyError, TypeError, IndexError, OverflowError, RecursionError) as exc:
        raise ModelError(f"model file unreadable ({type(exc).__name__})") from None
