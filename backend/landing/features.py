"""Tables and the one feature builder. Training and serving both call `design_row`."""
from __future__ import annotations

import math
from collections.abc import Iterable

import numpy as np

from .data import LandingRow

FEATURE_VERSION = 2
HARMONICS = (1, 2)


def monthly_table(rows: Iterable[LandingRow], years: list[int]) -> dict[tuple[str, str], np.ndarray]:
    """(province, species) -> tonnes, shape (years, 12), summed over gear. A month without a row is 0 in a year the
    province reports at all, and NaN (unknown) in a year it does not."""
    index = {year: i for i, year in enumerate(years)}
    kept = [row for row in rows if row.year in index]
    reported: dict[str, set[int]] = {}
    for row in kept:
        reported.setdefault(row.province, set()).add(index[row.year])
    table: dict[tuple[str, str], np.ndarray] = {}
    for row in kept:
        key = (row.province, row.species)
        if key not in table:
            values = np.full((len(years), 12), np.nan)
            values[sorted(reported[row.province])] = 0.0
            table[key] = values
        table[key][index[row.year], row.month - 1] += row.tonnes
    return table


def eligible(table: dict[tuple[str, str], np.ndarray], min_months: int = 24) -> list[tuple[str, str]]:
    return sorted(key for key, values in table.items() if np.count_nonzero(np.nan_to_num(values)) >= min_months)


def design_row(series_mean_log: float, month_mean_log: float, province: int, n_provinces: int, species: int,
               n_species: int, month: int) -> np.ndarray:
    """series mean, the series' own mean for this month, province and species one-hot, month harmonics,
    species x month harmonics. Both means come from the fitting years only."""
    season = np.array([f(2 * math.pi * h * (month - 1) / 12) for h in HARMONICS for f in (math.sin, math.cos)])
    provinces = np.zeros(n_provinces)
    provinces[province] = 1.0
    kinds = np.zeros(n_species)
    kinds[species] = 1.0
    return np.concatenate(([series_mean_log, month_mean_log], provinces, kinds, season, np.outer(kinds, season).ravel()))
