"""Landing estimate model. Every row here is synthetic: no figure of the real landing files enters the tests."""
from __future__ import annotations

import csv
import json
import math
import subprocess
import sys
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

import numpy as np
import pytest

from landing import ask, data, features, model

ROOT = Path(__file__).resolve().parents[2]
PROVINCES = ("จังหวัดก", "จังหวัดข")
SPECIES = ("ปลาหนึ่ง", "ปลาสอง", "ปลาสาม", "ปลาสี่", "ปลาห้า", "ปลาหก")


def table_rows(years=range(2562, 2567), scale=None):
    """Seasonal synthetic landings: each species peaks in its own month. `scale` maps a Buddhist year to a factor."""
    rng = np.random.default_rng(7)
    out = [list(data.COLUMNS)]
    for year in years:
        for month in range(12):
            for p, province in enumerate(PROVINCES):
                for s, species in enumerate(SPECIES):
                    season = 1 + math.cos(2 * math.pi * (month - 2 * s) / 12)
                    tonnes = round((20 + 10 * s + 5 * p) * (0.3 + season) * rng.uniform(0.9, 1.1))
                    tonnes = max(1, round(tonnes * (scale or {}).get(year, 1)))
                    out.append([str(year), data.THAI_MONTHS[month], "พาณิชย์", "อวนทดสอบ", province, species,
                                str(tonnes), str(tonnes * (30 + s))])
    return out


def write_csv(path, rows):
    with open(path, "w", encoding="utf-8-sig", newline="") as handle:
        csv.writer(handle).writerows(rows)
    return path


def write_xlsx(path, rows):
    """A minimal workbook with shared strings, the way the 2563 file stores text."""
    strings: list[str] = []
    body = []
    for r, row in enumerate(rows, 1):
        cells = []
        for c, value in enumerate(row):
            ref = f"{'ABCDEFGH'[c]}{r}"
            if value.isdigit():
                cells.append(f'<c r="{ref}"><v>{value}</v></c>')
            else:
                strings.append(value)
                cells.append(f'<c r="{ref}" t="s"><v>{len(strings) - 1}</v></c>')
        body.append(f'<row r="{r}">{"".join(cells)}</row>')
    ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    with zipfile.ZipFile(path, "w") as z:
        z.writestr("xl/sharedStrings.xml",
                   f'<sst xmlns="{ns}">' + "".join(f"<si><t>{escape(s)}</t></si>" for s in strings) + "</sst>")
        z.writestr("xl/worksheets/sheet1.xml", f'<worksheet xmlns="{ns}"><sheetData>{"".join(body)}</sheetData></worksheet>')
    return path


def synthetic(tmp_path, scale=None):
    return data.read_file(write_csv(tmp_path / "landing_all.csv", table_rows(scale=scale)))


def test_csv_and_xlsx_give_the_same_rows(tmp_path):
    rows = table_rows(years=[2563])[:40]
    from_csv = data.read_file(write_csv(tmp_path / "a.csv", rows))
    from_xlsx = data.read_file(write_xlsx(tmp_path / "a.xlsx", rows))

    assert from_csv == from_xlsx
    assert (from_csv[0].year, from_csv[0].month, from_csv[0].province) == (2020, 1, PROVINCES[0])


def test_split_trash_fish_names_join_the_old_one_and_spaces_are_cleaned(tmp_path):
    rows = [list(data.COLUMNS),
            ["2563", "มกราคม", "พาณิชย์", "อวน", " จังหวัดก ", "ปลาเลยผิวน้ำ", "1,200", "5"],
            ["2563", "มกราคม", "พาณิชย์", "อวน", "จังหวัดก", "ปลาเลยหน้าดิน", "3", "5"],
            ["2563", "มกราคม", "พาณิชย์", "อวน", "จังหวัดก", "หมึก   กล้วย", "3", "5"]]
    got = data.read_file(write_csv(tmp_path / "a.csv", rows))

    assert [r.species for r in got] == ["ปลาเลย", "ปลาเลย", "หมึก กล้วย"]
    assert {r.province for r in got} == {"จังหวัดก"} and got[0].tonnes == 1200


def test_a_wrong_header_is_refused(tmp_path):
    rows = table_rows(years=[2563])[:3]
    rows[0][6] = "น้ำหนัก"
    with pytest.raises(data.DataError, match="header"):
        data.read_file(write_csv(tmp_path / "a.csv", rows))


@pytest.mark.parametrize("column,value", [(0, "ปีหน้า"), (1, "Smarch"), (4, "  "), (6, "-1"), (6, "nan"), (7, "inf"),
                                          (6, "")])
def test_bad_numbers_and_months_are_refused_without_echoing_the_row(tmp_path, column, value):
    rows = table_rows(years=[2563])[:3]
    rows[2][column] = value
    with pytest.raises(data.DataError) as caught:
        data.read_file(write_csv(tmp_path / "a.csv", rows))

    assert "a.csv" in str(caught.value) and "row 3" in str(caught.value) and PROVINCES[0] not in str(caught.value)


def test_read_dir_needs_files_and_returns_their_hashes(tmp_path):
    with pytest.raises(data.DataError, match="no landing"):
        data.read_dir(tmp_path)
    write_csv(tmp_path / "landing_2563.csv", table_rows(years=[2563]))

    rows, hashes = data.read_dir(tmp_path)

    assert rows and list(hashes) == ["landing_2563.csv"] and len(hashes["landing_2563.csv"]) == 64


def test_a_missing_month_is_zero_only_in_reported_years():
    rows = [data.LandingRow(2020, 3, "p", "s", "g", 4.0, 1.0), data.LandingRow(2020, 3, "p", "s", "h", 1.0, 1.0)]

    table = features.monthly_table(rows, [2019, 2020])

    assert table[("p", "s")][1, 2] == 5.0 and table[("p", "s")][1, 0] == 0.0
    assert np.isnan(table[("p", "s")][0]).all()


def test_series_need_24_months():
    short = np.zeros((2, 12))
    short.flat[:23] = 1
    full = np.zeros((2, 12))
    full.flat[:24] = 1

    assert features.eligible({("p", "short"): short, ("p", "full"): full}) == [("p", "full")]


def test_design_row_has_a_fixed_length_and_month_12_neighbours_month_1():
    rows = {m: features.design_row(1.0, 1.0, 0, 2, 1, 3, m) for m in (1, 6, 12)}

    assert {len(r) for r in rows.values()} == {2 + 2 + 3 + 4 + 3 * 4}
    assert np.linalg.norm(rows[12] - rows[1]) < np.linalg.norm(rows[6] - rows[1])


def test_the_model_follows_a_season_that_belongs_to_one_province_only(tmp_path):
    """The same species peaks sharply in different months in two provinces; the estimate must keep each peak."""
    rows = []
    for year in range(2019, 2024):
        for month in range(1, 13):
            for province, peak in ((PROVINCES[0], 3), (PROVINCES[1], 9)):
                rows.append(data.LandingRow(year, month, province, SPECIES[0], "g", 2000.0 if month == peak else 100.0, 1.0))
                rows.append(data.LandingRow(year, month, province, SPECIES[1], "g", 50.0 + month, 1.0))
    doc = model.train(rows)
    doc.update(chosen="ridge", method="ridge")
    model.save_model(doc, tmp_path / "model.json")
    loaded = model.load_model(tmp_path / "model.json")

    for province, peak, quiet in ((PROVINCES[0], 3, 9), (PROVINCES[1], 9, 3)):
        at = {m: next(s for s in loaded.estimate(province, m)["species"] if s["name_th"] == SPECIES[0]) for m in (peak, quiet)}
        assert at[peak]["tonnes_estimate"] == pytest.approx(2000, rel=0.25)
        assert at[quiet]["tonnes_estimate"] == pytest.approx(100, rel=0.25)


def test_ridge_recovers_a_line_and_leaves_the_intercept_free():
    x = np.arange(20, dtype=float).reshape(-1, 1)

    exact = model.fit_ridge(x, 100 + 2 * x[:, 0], 1e-9)
    flattened = model.fit_ridge(x, 100 + 2 * x[:, 0], 1e12)

    assert exact == pytest.approx([100, 2], abs=1e-5)
    assert flattened[0] == pytest.approx(119) and abs(flattened[1]) < 1e-6


@pytest.mark.parametrize("scores,choice", [((1.0, 2.0, 3.0), "ridge"), ((2.0, 1.0, 3.0), "same_month_last_year"),
                                           ((3.0, 2.0, 1.0), "month_mean"), ((1.0, 1.0, 1.0), "month_mean"),
                                           ((1.0, 1.0, 2.0), "same_month_last_year")])
def test_release_rule_takes_the_baseline_when_it_is_better_or_equal(scores, choice):
    assert model.release_choice(*scores) == choice


def test_the_test_year_never_reaches_fitting(tmp_path):
    plain = model.train(synthetic(tmp_path))
    shifted = model.train(synthetic(tmp_path, scale={2566: 40}))

    assert shifted["test"]["penalty"] == plain["test"]["penalty"]
    assert shifted["evaluation_weights"] == plain["evaluation_weights"]
    assert shifted["test"]["mae"]["ridge"] != plain["test"]["mae"]["ridge"]


def test_a_series_long_enough_only_with_the_test_year_is_not_evaluated(tmp_path):
    base = synthetic(tmp_path)
    late = [data.LandingRow(year, month, PROVINCES[0], "ปลามาใหม่", "g", 5.0, 100.0)
            for year, months in ((2021, 11), (2022, 12), (2023, 12)) for month in range(1, months + 1)]

    plain, doc = model.train(base), model.train(base + late)

    assert "ปลามาใหม่" in doc["species"]                     # 35 months in all, so it is served after the test
    assert doc["test"]["series"] == plain["test"]["series"]  # 23 months before the test year, so it is not judged


def test_the_month_mean_baseline_does_not_see_the_test_year():
    rows = [data.LandingRow(year, month, PROVINCES[0], species, "g", float((10 + 7 * s + month) * factor), 1.0)
            for year, factor in ((2019, 1), (2020, 1), (2021, 1), (2022, 1), (2023, 3))
            for month in range(1, 13) for s, species in enumerate(SPECIES)]
    typical = sum(10 + 7 * s + month for month in range(1, 13) for s in range(len(SPECIES))) / (12 * len(SPECIES))

    mae = model.train(rows)["test"]["mae"]

    assert mae["month_mean"] == pytest.approx(2 * typical)   # the past is 1x and the test year 3x


def test_training_reports_both_baselines_and_the_served_method(tmp_path):
    doc = model.train(synthetic(tmp_path))
    test = doc["test"]

    assert test["year"] == 2023 and doc["years"] == [2019, 2023]
    assert set(test["mae"]) == set(test["wape"]) == set(test["top5_overlap"]) == {
        "ridge", "same_month_last_year", "month_mean"}
    best = model.release_choice(*(test["mae"][k] for k in ("ridge", "same_month_last_year", "month_mean")))
    assert doc["chosen"] == best and doc["method"] == ("ridge" if best == "ridge" else "baseline")
    assert all(0 <= v <= 1 for v in test["top5_overlap"].values())


@pytest.mark.parametrize("factors,winner", [
    ({2019: 1, 2020: 3, 2021: 1, 2022: 2, 2023: 2}, "same_month_last_year"),        # the test year repeats the year before
    ({2019: 1, 2020: 3, 2021: 1, 2022: 3, 2023: 2}, "month_mean"),                  # the test year is the mean of the past
])
def test_training_serves_the_baseline_when_the_model_does_not_beat_it(tmp_path, factors, winner):
    """The release rule at training level: when a plain baseline answers the test year exactly, the ridge model must not be
    served, and the served answer must be that baseline's number."""
    rows = [data.LandingRow(year, month, PROVINCES[0], species, "g", float((10 + 7 * s + month) * factor), 1.0)
            for year, factor in factors.items() for month in range(1, 13) for s, species in enumerate(SPECIES)]

    doc = model.train(rows)

    mae = doc["test"]["mae"]
    assert mae[winner] == pytest.approx(0.0, abs=1e-9) and mae["ridge"] > 1.0      # otherwise this test proves nothing
    assert all(mae[name] > 1.0 for name in mae if name != winner)
    assert doc["chosen"] == winner and doc["method"] == "baseline"
    model.save_model(doc, tmp_path / "model.json")
    answer = model.load_model(tmp_path / "model.json").estimate(PROVINCES[0], 4)
    top = answer["species"][0]
    assert answer["method"] == "baseline" and top["name_th"] == SPECIES[-1]
    base = 10 + 7 * (len(SPECIES) - 1) + 4
    expected = factors[2023] if winner == "same_month_last_year" else sum(factors.values()) / len(factors)
    assert top["tonnes_estimate"] == pytest.approx(base * expected, abs=0.05)


@pytest.mark.parametrize("chosen", ["ridge", "same_month_last_year", "month_mean"])
def test_estimates_are_ranked_finite_non_negative_and_at_most_five(tmp_path, chosen):
    doc = model.train(synthetic(tmp_path))
    doc.update(chosen=chosen, method="ridge" if chosen == "ridge" else "baseline")
    model.save_model(doc, tmp_path / "model.json")
    loaded = model.load_model(tmp_path / "model.json")

    answer = loaded.estimate(PROVINCES[1], 5)
    tonnes = [s["tonnes_estimate"] for s in answer["species"]]

    assert len(tonnes) == 5 and tonnes == sorted(tonnes, reverse=True)
    assert all(math.isfinite(t) and t >= 0 for t in tonnes)
    first = answer["species"][0]
    assert first["tonnes_min"] <= first["tonnes_max"] and first["price_year"] == 2023
    assert first["price_baht_per_kg"] == pytest.approx(30 + SPECIES.index(first["name_th"]), abs=0.1)
    assert answer["method"] == doc["method"] and "not_a_catch_promise" in answer["limits"]
    assert loaded.provinces() == list(PROVINCES) and loaded.data_years() == (2019, 2023)


def test_unknown_province_gives_none_and_a_bad_month_is_refused(tmp_path):
    model.save_model(model.train(synthetic(tmp_path)), tmp_path / "model.json")
    loaded = model.load_model(tmp_path / "model.json")

    assert loaded.estimate("ไม่มีจังหวัดนี้", 1) is None
    for month in (0, 13, True, 1.5):
        with pytest.raises(ValueError):
            loaded.estimate(PROVINCES[0], month)


def test_a_province_without_a_long_enough_series_answers_with_an_empty_list(tmp_path):
    rare = data.LandingRow(2020, 5, "จังหวัดเงียบ", SPECIES[0], "g", 3.0, 90.0)
    model.save_model(model.train(synthetic(tmp_path) + [rare]), tmp_path / "model.json")
    loaded = model.load_model(tmp_path / "model.json")

    assert "จังหวัดเงียบ" in loaded.provinces()
    assert loaded.estimate("จังหวัดเงียบ", 5)["species"] == []


def test_load_model_absent_is_none_and_anything_wrong_is_refused(tmp_path, monkeypatch):
    path = tmp_path / "model.json"
    assert model.load_model(path) is None
    doc = model.train(synthetic(tmp_path))
    broken = {
        "not json": "{",
        "wrong version": json.dumps({**doc, "version": 999}),
        "non-finite": json.dumps({**doc, "weights": [float("nan")] + doc["weights"][1:]}),
        "short weights": json.dumps({**doc, "chosen": "ridge", "method": "ridge", "weights": doc["weights"][:3]}),
        "missing series": json.dumps({k: v for k, v in doc.items() if k != "series"}),
        "short month list": json.dumps({**doc, "series": [{**doc["series"][0], "month_mean": [1.0]}]}),
    }
    for name, text in broken.items():
        path.write_text(text, encoding="utf-8")
        with pytest.raises(model.ModelError):
            model.load_model(path)
            pytest.fail(f"accepted: {name}")
    model.save_model(doc, path)
    monkeypatch.setattr(model, "MAX_MODEL_BYTES", 10)
    with pytest.raises(model.ModelError, match="large"):
        model.load_model(path)


def with_first_series(doc, **changes):
    return {**doc, "series": [{**doc["series"][0], **changes}, *doc["series"][1:]]}


def with_test(doc, section, name, value):
    return {**doc, "test": {**doc["test"], section: {**doc["test"][section], name: value}}}


def first_month(doc, field, value):
    return with_first_series(doc, **{field: [value, *doc["series"][0][field][1:]]})


IMPOSSIBLE = {
    "price": (lambda d: with_first_series(d, price=-0.1), "negative price or negative tonnes"),
    "month_mean": (lambda d: first_month(d, "month_mean", -1.0), "negative price or negative tonnes"),
    "month_min": (lambda d: first_month(d, "month_min", -1.0), "negative price or negative tonnes"),
    "month_max": (lambda d: first_month(d, "month_max", -1.0), "negative price or negative tonnes"),
    "last_year": (lambda d: first_month(d, "last_year", -1.0), "negative price or negative tonnes"),
    "min above max": (lambda d: first_month(d, "month_min", d["series"][0]["month_max"][0] + 1), "minimum above"),
    "reversed years": (lambda d: {**d, "years": [2023, 2019]}, "years are reversed"),
    "ridge error": (lambda d: with_test(d, "mae", "ridge", -0.1), "negative test error"),
    "last-year error": (lambda d: with_test(d, "mae", "same_month_last_year", -0.1), "negative test error"),
    "mean error": (lambda d: with_test(d, "mae", "month_mean", -0.1), "negative test error"),
    "share below": (lambda d: with_test(d, "top5_overlap", d["chosen"], -0.1), "share outside"),
    "share above": (lambda d: with_test(d, "top5_overlap", d["chosen"], 1.1), "share outside"),
    "huge weight": (lambda d: {**d, "weights": [1.1e6, *d["weights"][1:]]}, "implausible size"),
    "huge negative weight": (lambda d: {**d, "weights": [*d["weights"][:-1], -1.1e6]}, "implausible size"),
}


@pytest.mark.parametrize("case", IMPOSSIBLE)
def test_a_model_holding_a_value_training_cannot_produce_is_refused(tmp_path, case):
    change, reason = IMPOSSIBLE[case]

    with pytest.raises(model.ModelError, match=reason):
        model.LandingModel(change(model.train(synthetic(tmp_path))))


@pytest.mark.parametrize("share", [0.0, 1.0])
def test_a_model_with_values_on_the_limits_loads(tmp_path, share):
    doc = model.train(synthetic(tmp_path))
    edge = with_first_series(doc, price=0.0, month_mean=[0.0] * 12, month_min=[0.0] * 12, month_max=[0.0] * 12,
                             last_year=[0.0] * 12)
    edge = with_test(edge, "top5_overlap", doc["chosen"], share)
    for name in model.METHODS:
        edge = with_test(edge, "mae", name, 0.0)

    model.LandingModel({**edge, "years": [2023, 2023], "weights": [1e6, -1e6, *doc["weights"][2:]]})


@pytest.mark.parametrize("gone,named", [({2021}, "2021"), ({2020, 2022}, "2020, 2022")])
def test_a_missing_year_stops_training_and_is_named(tmp_path, gone, named):
    rows = [row for row in synthetic(tmp_path) if row.year not in gone]

    with pytest.raises(model.ModelError, match=f"no rows for the year\\(s\\) {named}"):
        model.train(rows)


def test_a_gap_after_the_test_year_does_not_stop_training(tmp_path):
    later = data.LandingRow(2025, 1, PROVINCES[0], SPECIES[0], "g", 1.0, 1.0)

    assert model.train(synthetic(tmp_path) + [later])["years"] == [2019, 2023]


def test_train_script_writes_a_loadable_model(tmp_path):
    folder = tmp_path / "data"
    folder.mkdir()
    for year in range(2562, 2567):
        write_csv(folder / f"landing_{year}.csv", table_rows(years=[year]))
    out = tmp_path / "out" / "model.json"

    done = subprocess.run([sys.executable, "-X", "utf8", str(ROOT / "AI" / "train.py"), "--data", str(folder),
                           "--out", str(out)], capture_output=True, text=True, encoding="utf-8", timeout=120)

    assert done.returncode == 0, done.stderr
    assert json.loads(done.stdout)["rows"] == 5 * 12 * len(PROVINCES) * len(SPECIES)
    assert model.load_model(out).provinces() == list(PROVINCES)


def test_a_csv_the_csv_module_rejects_is_a_data_error(tmp_path):
    path = tmp_path / "landing_x.csv"
    path.write_text(",".join(data.COLUMNS) + "\n" + "a" * (csv.field_size_limit() + 1) + "\n", encoding="utf-8")

    with pytest.raises(data.DataError, match="unreadable"):
        data.read_file(path)


def test_a_workbook_with_a_damaged_stream_is_a_data_error(tmp_path):
    path = tmp_path / "landing_x.xlsx"
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr("xl/worksheets/sheet1.xml", "<worksheet/>" * 20)
    raw = bytearray(path.read_bytes())
    start = 30 + int.from_bytes(raw[26:28], "little") + int.from_bytes(raw[28:30], "little")
    raw[start] = 0x07                                           # deflate block type 11 does not exist
    path.write_bytes(bytes(raw))

    with pytest.raises(data.DataError, match="unreadable"):
        data.read_file(path)


def test_a_number_too_large_for_a_float_is_a_model_error(tmp_path):
    path = tmp_path / "model.json"
    doc = model.train(synthetic(tmp_path))
    path.write_text(json.dumps({**doc, "years": [10 ** 400, 2023]}), encoding="utf-8")

    with pytest.raises(model.ModelError):
        model.load_model(path)


def test_every_method_is_scored_on_the_same_cells(tmp_path):
    def rows(factor):
        """The second province skips the year before the test year, so one baseline cannot answer for it."""
        table = table_rows(scale={2566: 1})
        kept = [r for r in table[1:] if not (r[4] == PROVINCES[1] and r[0] == "2565")]
        for row in kept:
            if row[4] == PROVINCES[1] and row[0] == "2566":
                row[6] = str(int(row[6]) * factor)
        return data.read_file(write_csv(tmp_path / "landing_gap.csv", [table[0], *kept]))

    plain, shifted = model.train(rows(1))["test"], model.train(rows(40))["test"]

    assert shifted["mae"] == plain["mae"] and shifted["wape"] == plain["wape"]


def test_landing_data_stays_out_of_git_and_out_of_a_cli_deploy():
    ignored = (ROOT / ".gitignore").read_text(encoding="utf-8").split()
    not_uploaded = (ROOT / ".vercelignore").read_text(encoding="utf-8").split()

    assert "AI/Data/" in ignored and "backend/landing/model.json" in ignored
    assert "AI/" in not_uploaded and "backend/" in not_uploaded


@pytest.mark.parametrize("folder", [".worktrees/", ".claude/", ".local/"])
def test_agent_folders_stay_out_of_a_cli_deploy(folder):
    assert folder in (ROOT / ".vercelignore").read_text(encoding="utf-8").split()


@pytest.fixture(scope="module")
def trained(tmp_path_factory):
    folder = tmp_path_factory.mktemp("ask")
    path = folder / "model.json"
    model.save_model(model.train(synthetic(folder)), path)
    return path


@pytest.mark.parametrize("province,reason", [
    ("", "province_missing"), ("   ", "province_missing"), (None, "province_missing"), (5, "province_missing"),
    ([PROVINCES[0]], "province_missing"), ("Bangkok noodle recipe", "unknown_province"),
    ("what is the weather today", "unknown_province"), (PROVINCES[0] + "'; DROP TABLE cells;--", "unknown_province"),
    (PROVINCES[0] + "\x00", "unknown_province"), ("ก" * 100_000, "unknown_province")])
def test_ask_calls_a_bad_province_invalid_input_without_echoing_it(trained, province, reason):
    answer = ask.ask(model.load_model(trained), province, 3)

    assert answer["ok"] is False and answer["error"] == "invalid input" and answer["reason"] == reason
    assert "species" not in answer and len(json.dumps(answer, ensure_ascii=False)) < 400


@pytest.mark.parametrize("month", [0, 13, -1, 1.5, True, None, "", "abc", "1.5", "+3", "1_2", "-1", "999999999999",
                                   "march", "๓"])
def test_ask_calls_a_bad_month_invalid_input(trained, month):
    answer = ask.ask(model.load_model(trained), PROVINCES[0], month)

    assert answer["ok"] is False and answer["error"] == "invalid input" and answer["reason"] == "month_not_1_to_12"


@pytest.mark.parametrize("province,month", [(PROVINCES[0], 3), (f"  {PROVINCES[1]} ", " 12 "), (PROVINCES[0], "01")])
def test_ask_answers_a_known_province_and_month(trained, province, month):
    answer = ask.ask(model.load_model(trained), province, month)

    assert answer["ok"] is True and answer["province"] == province.strip() and answer["month"] == int(month)
    assert answer["species"] and answer["limits"]


@pytest.mark.parametrize("words,code,expected", [
    ([PROVINCES[0], "3"], 0, '"ok": true'), ([], 2, "invalid input"), (["how", "do", "I", "cook", "rice"], 2, "invalid input"),
    (["how do I cook rice"], 2, "invalid input"), ([PROVINCES[0], "13"], 2, "invalid input"),
    ([PROVINCES[0], "3", "--recipe"], 2, "invalid input")])
def test_ask_script_says_invalid_input_for_anything_but_a_province_and_a_month(trained, words, code, expected):
    done = subprocess.run([sys.executable, "-X", "utf8", str(ROOT / "AI" / "ask.py"), "--model", str(trained), *words],
                          capture_output=True, text=True, encoding="utf-8", timeout=60)

    assert done.returncode == code, done.stdout + done.stderr
    assert expected in done.stdout and "Traceback" not in done.stderr


def test_ask_script_without_a_model_says_so(tmp_path):
    done = subprocess.run([sys.executable, "-X", "utf8", str(ROOT / "AI" / "ask.py"), "--model", str(tmp_path / "no.json"),
                           PROVINCES[0], "3"], capture_output=True, text=True, encoding="utf-8", timeout=60)

    assert done.returncode == 1 and "model is not trained" in done.stderr
