from __future__ import annotations

import asyncio
import json
from urllib.parse import quote

import httpx
import pytest

from api.main import create_app
from landing import model
from tests.test_api_http import FakeRepository
from tests.test_landing import PROVINCES, synthetic


@pytest.fixture(scope="module")
def model_path(tmp_path_factory):
    folder = tmp_path_factory.mktemp("landing_api")
    path = folder / "model.json"
    model.save_model(model.train(synthetic(folder)), path)
    return path


def send(path, model_file, method="GET"):
    app = create_app(FakeRepository(), cors_origins=("http://localhost:8000",), landing_model_path=model_file)

    async def go():
        transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            return await client.request(method, path)

    return asyncio.run(go())


def estimate(province=PROVINCES[0], month="3"):
    return f"/v1/landings/estimate?province={quote(province)}&month={quote(month)}"


def test_provinces_lists_what_the_model_knows(model_path):
    response = send("/v1/landings/provinces", model_path)

    assert response.status_code == 200
    assert response.json() == {"provinces": list(PROVINCES), "data_years": [2019, 2023]}


def test_estimate_answers_with_at_most_five_ranked_species_and_its_limits(model_path):
    response = send(estimate(), model_path)
    body = response.json()
    tonnes = [item["tonnes_estimate"] for item in body["species"]]

    assert response.status_code == 200 and response.headers["cache-control"] == "public, max-age=3600"
    assert body["province"] == PROVINCES[0] and body["month"] == 3 and 0 < len(tonnes) <= 5
    assert tonnes == sorted(tonnes, reverse=True) and "not_a_catch_promise" in body["limits"]


def test_unknown_province_is_404_and_the_text_is_not_echoed(model_path):
    response = send(estimate("what should I cook"), model_path)

    assert response.status_code == 404 and response.json()["code"] == "province_not_found"
    assert "cook" not in response.text


@pytest.mark.parametrize("query", [
    "province=x&month=0", "province=x&month=13", "province=x&month=abc", "province=x&month=1.5", "province=x&month=-1",
    "province=x&month=", "province=x", "month=3", "province=&month=3", "province=%20%20&month=3",
    "province=x&month=3&month=4", "province=x&province=y&month=3", "province=x&month=3&recipe=curry",
    "province=" + "a" * 65 + "&month=3", ""])
def test_bad_input_is_422_never_an_answer(model_path, query):
    response = send("/v1/landings/estimate?" + query, model_path)

    assert response.status_code == 422 and response.json()["code"] == "validation_error"
    assert "species" not in response.json()


@pytest.mark.parametrize("path", ["/v1/landings/provinces", estimate()])
@pytest.mark.parametrize("content", [None, "{", json.dumps({"version": 999})])
def test_without_a_usable_model_both_routes_are_503(tmp_path, path, content):
    file = tmp_path / "model.json"
    if content is not None:
        file.write_text(content, encoding="utf-8")

    response = send(path, file)

    assert response.status_code == 503 and response.json()["code"] == "model_unavailable"


def test_head_has_no_body(model_path):
    response = send(estimate(), model_path, method="HEAD")

    assert response.status_code == 200 and response.content == b""
