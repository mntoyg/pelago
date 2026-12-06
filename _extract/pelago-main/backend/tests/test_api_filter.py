import pytest

from api.main import _filter_spots


@pytest.mark.parametrize(
    "sea_state_level, expected_count",
    [("red", 0), ("yellow", 1)],
)
def test_filter_spots_withholds_red_sea_state_but_keeps_yellow(
    make_area, sea_state_level, expected_count
):
    row = {
        "lat": 12.2,
        "lon": 100.7,
        "fsi": 0.7,
        "sst_c": 29.0,
        "eligible": True,
        "is_water": True,
        "eez_ok": True,
        "disputed_ok": True,
        "protected_ok": True,
        "closure_ok": True,
        "boat_zone_ok": True,
        "forecast_ok": True,
        "sea_state_level": sea_state_level,
        "mask_legal_status": "complete",
        "confidence": "medium",
        "wx_source": "fixture",
    }

    assert _filter_spots([row], make_area(), "beta", limit=1) == (
        [] if expected_count == 0 else [row]
    )
