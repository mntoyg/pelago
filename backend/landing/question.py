"""Read a typed question (Thai or English) about the landing data, without any language model.

Every part of the text must be a word listed here or a name the model knows; otherwise the question is "not understood".
Nothing is corrected, completed or picked: two provinces, two months or a group such as "squid and cuttlefish" ask back.
The reply holds only names from the model and numbers from the same computation as `estimate()`; the page words it.
"""
from __future__ import annotations

import re

from .data import THAI_MONTHS
from .model import LIMITS, LandingModel

_THAI = r"฀-๿"
_THAI_DIGITS = str.maketrans("๐๑๒๓๔๕๖๗๘๙", "0123456789")


def _normalise(text: str) -> str:
    text = text.casefold().translate(_THAI_DIGITS)
    text = re.sub("[​‌‍﻿.'’]", "", text.replace("§", "#"))
    text = re.sub("[?!,:()\"ๆฯ…–-]", " ", text)
    return re.sub(rf"(?<=[{_THAI}])\s+(?=[{_THAI}])", "", text)       # Thai is written without spaces anyway


def _words(*groups: str) -> list[str]:
    return [word for group in groups for word in group.split("|")]


# phrases that need nothing from the model: kind -> phrases
_FIXED = {
    "filler": _words(
        "ครับ|ค่ะ|คะ|ครับผม|นะ|จ้า|จ้ะ|หน่อย|บ้าง|ไหม|มั้ย|หรือเปล่า|หรือไม่|ไหน|มี|ที่|ใน|ของ|จาก|จังหวัด|จ|เดือน|ช่วง|ปลา",
        "สัตว์น้ำ|ชนิด|ประเภท|ขึ้นท่า|ขึ้น|เรือ|ประมง|พาณิชย์|ได้|มาก|เยอะ|ที่สุด|สุด|ส่วนใหญ่|บ่อย|เท่าไหร่|เท่าไร|ประมาณ",
        "กิโล|กิโลกรัม|โล|ต่อ|ละ|อยาก|รู้|ถาม|ขอ|ดู|บอก|ช่วย|คือ|กับ|และ|หรือ|ล่ะ|ดี|ปกติ|ทั่วไป|เป็น|ผม|ฉัน|เรา",
        "a|an|the|is|are|was|were|be|in|at|on|of|for|to|do|does|did|i|we|you|me|my|it|they|them|there|can|could|would",
        "will|please|show|tell|give|list|have|has|how|much|many|fish|fishes|seafood|species|kind|kinds|type|types|landed|land",
        "landing|lands|usually|typically|mostly|during|month|months|province|and|or|some|any|about|around|may i|may we"),
    "top": _words("อะไร|อะไรบ้าง|ชนิดไหน|ชนิดใด|ไหนบ้าง|อันดับ|what|whats|which|top|most|popular|common"),
    "places": _words("จังหวัดไหน|จังหวัดใด|จังหวัดอะไร|which province|which provinces|what province|what provinces"),
    "where": _words("ที่ไหน|where"),
    "catch": _words("จับ|จับได้|หา|หาปลา|catch|caught|get|find"),
    "price": _words("ราคา|ราคาขาย|กิโลละ|โลละ|กี่บาท|บาท|price|prices|cost|costs|baht|per kg|per kilo",
                    "how much is|how much are"),
    "unsupported": _words("เดือนไหน|เดือนใด|เดือนอะไร|which month|what month"),      # asks for something no answer holds
    "this_month": _words("เดือนนี้|this month"),
    "next_month": _words("เดือนหน้า|next month"),
    "out_of_scope": _words(
        "อากาศ|คลื่น|ลม|ฝน|พายุ|มรสุม|ปลอดภัย|อันตราย|ออกเรือ|ออกทะเล|ออกได้|ออกหาปลา|น้ำขึ้น|น้ำลง|พยากรณ์|วันนี้",
        "พรุ่งนี้|คืนนี้|สัปดาห์|อาทิตย์|ปีนี้|ปีหน้า|ตกปลา|จุด|หมาย|ตรงไหน|แถวไหน",
        "weather|wave|waves|wind|winds|windy|rain|rainy|storm|storms|safe|safety|dangerous|forecast|tide|tides|today",
        "tomorrow|tonight|week|this year|next year|go out|going out|go fishing|go to sea|fishing spot|fishing spots",
        "spot|spots|where to fish|can i fish"),
    "province_group": _words("สมุทร|samut"),
    "species_group": _words(
        "ปลาหมึก|หมึก|กุ้ง|กุ้งกุลา|ปู|หอย|กั้ง|ปลาทูน่า|ทูน่า|ปลาโอ|ปลากะพง|ปลาจะละเม็ด|ปลาจาระเม็ด|ปลาทราย|ปลาดาบ",
        "ปลาดุก|ปลากด|shrimp|shrimps|prawn|prawns|crab|crabs|mackerel|tuna|pomfret|clam|clams|shellfish|catfish|snapper"),
}
_MONTHS_SHORT = _words("มค|กพ|มีค|เมย|พค|มิย|กค|สค|กย|ตค|พย|ธค")
_MONTHS_SPOKEN = _words("มกรา|กุมภา|มีนา|เมษา|พฤษภา|มิถุนา|กรกฎา|สิงหา|กันยา|ตุลา|พฤศจิกา|ธันวา")
_MONTHS_ENGLISH = ("january|jan", "february|feb", "march|mar", "april|apr", "may", "june|jun", "july|jul", "august|aug",
                   "september|sep|sept", "october|oct", "november|nov", "december|dec")

_PROVINCE_ALIASES = {
    "กระบี่": "krabi", "จันทบุรี": "chanthaburi", "ชลบุรี": "chonburi|chon buri", "ชุมพร": "chumphon", "ตรัง": "trang",
    "ตราด": "trat", "นครศรีธรรมราช": "nakhon si thammarat|นครศรี", "นราธิวาส": "narathiwat",
    "ประจวบคีรีขันธ์": "prachuap khiri khan|prachuap|ประจวบ", "ปัตตานี": "pattani", "พังงา": "phang nga|phangnga",
    "ภูเก็ต": "phuket", "ระนอง": "ranong", "ระยอง": "rayong", "สงขลา": "songkhla", "สตูล": "satun",
    "สมุทรปราการ": "samut prakan", "สมุทรสงคราม": "samut songkhram", "สมุทรสาคร": "samut sakhon",
    "สุราษฎร์ธานี": "surat thani|suratthani|surat|สุราษฎร์", "เพชรบุรี": "phetchaburi|phetburi",
}
# only names that point at one species of the landing statistics; anything broader is in "species_group"
_SPECIES_ALIASES = {
    "หมึกกล้วย": "squid|squids", "หมึกหอม": "soft cuttlefish|bigfin reef squid", "หมึกกระดอง": "cuttlefish",
    "หมึกสาย": "octopus", "ปลากะตัก": "anchovy|anchovies", "ปลาทู": "short mackerel", "ปลาลัง": "indian mackerel",
    "ปลาอินทรี": "king mackerel|spanish mackerel", "ปลาทูแขก": "round scad",
    "ปลาหลังเขียว": "sardine|sardines|sardinella", "ปลาทูน่าท้องแถบ": "skipjack|skipjack tuna",
    "กุ้งแชบ๊วย": "banana prawn|banana shrimp", "กุ้งกุลาดำ": "tiger prawn|tiger shrimp|black tiger prawn",
    "ปูม้า": "blue swimming crab|blue crab", "ปูทะเล": "mud crab|mud crabs", "ปลาฉลาม": "shark|sharks",
    "ปลากระเบน": "stingray|stingrays", "ปลากระบอก": "mullet", "ปลาเก๋า": "grouper|groupers",
    "ปลาน้ำดอกไม้": "barracuda", "ปลากะพงแดง": "red snapper", "ปลาจะละเม็ดขาว": "white pomfret|ปลาจาระเม็ดขาว",
    "ปลาจะละเม็ดดำ": "black pomfret|ปลาจาระเม็ดดำ", "หอยแครง": "cockle|cockles|blood cockle",
    "หอยเชลล์": "scallop|scallops",
}


def _lexicon(model: LandingModel) -> dict[str, list[tuple[str, object]]]:
    lexicon: dict[str, list[tuple[str, object]]] = {}

    def add(phrase: str, *tags: tuple[str, object]) -> None:
        lexicon[_normalise(phrase)] = list(tags)

    for kind, phrases in _FIXED.items():
        for phrase in phrases:
            add(phrase, (kind, None))
    for number, names in enumerate(zip(THAI_MONTHS, _MONTHS_SHORT, _MONTHS_SPOKEN, _MONTHS_ENGLISH), 1):
        for name in (*names[:3], *names[3].split("|")):
            add(name, ("month", number))
    for province in model.provinces():
        for name in (province, *filter(None, _PROVINCE_ALIASES.get(province, "").split("|"))):
            add(name, ("province", province))
    for species in model.species():
        names = list(filter(None, _SPECIES_ALIASES.get(species, "").split("|")))
        if species == "เคย":                     # the same word means "ever": a species only where it cannot be that
            add("กุ้งเคย", ("species", species))
            add("ราคาเคย", ("price", None), ("species", species))
        else:
            names.append(species)
            if species.startswith("หมึก"):
                names.append("ปลา" + species)
        for name in names:
            add(name, ("species", species))
    return lexicon


def _split_thai(run: str, lexicon: dict, longest: int) -> tuple[int, list]:
    """Cover a Thai run with known phrases, leaving as few characters unknown as possible, then using the longest."""
    best: list = [(0, 0, [])] * (len(run) + 1)
    for start in range(len(run) - 1, -1, -1):
        unknown, count, found = best[start + 1]
        choice = (unknown + 1, count, found)
        for end in range(start + 1, min(len(run), start + longest) + 1):
            tags = lexicon.get(run[start:end])
            if tags:
                unknown, count, found = best[end]
                if (unknown, count + 1) < choice[:2]:
                    choice = (unknown, count + 1, tags + found)
        best[start] = choice
    return best[0][0], best[0][2]


def _read(text: str, lexicon: dict) -> tuple[bool, list[tuple[str, object]]]:
    """(some part is unknown, the tags of every known phrase)."""
    text = _normalise(text)
    text = re.sub(r"(เดือน(?:ที่)?|\bmonth)\s*([0-9]{1,2})(?![0-9])",
                  lambda m: f" §{int(m[2])} " if 1 <= int(m[2]) <= 12 else m[0], text)
    text = re.sub(r"\btop\s*[0-9]{1,2}\b", "top", text)
    tokens = re.findall(rf"§[0-9]+|[{_THAI}]+|[a-z]+|[0-9]+|\S", text)
    longest = max(map(len, lexicon))
    unknown, found, i = False, [], 0
    while i < len(tokens):
        token = tokens[i]
        if token.startswith("§"):
            found.append(("month", int(token[1:])))
        elif re.match(rf"[{_THAI}]", token):
            missed, tags = _split_thai(token, lexicon, longest)
            unknown = unknown or missed > 0
            found += tags
        else:
            for size in range(4, 0, -1):
                tags = lexicon.get(" ".join(tokens[i:i + size])) if i + size <= len(tokens) else None
                if tags:
                    found += tags
                    i += size - 1
                    break
            else:
                unknown = True
        i += 1
    return unknown, found


def _one(values: set):
    return next(iter(values)) if len(values) == 1 else None


def answer(model: LandingModel, text: str, today_month: int) -> dict:
    unknown, tags = _read(text, _lexicon(model))
    kinds = {kind for kind, _ in tags}
    body = {"status": "not_understood", "intent": None,
            "understood": {"province": None, "month": None, "species": None}, "missing": [], "answer": None,
            "basis": model.basis(), "limits": list(LIMITS)}
    if "out_of_scope" in kinds or {"catch", "where"} <= kinds:
        return {**body, "status": "out_of_scope"}
    if unknown or "unsupported" in kinds or not kinds & {"province", "province_group", "month", "this_month", "next_month", "species",
                               "species_group", "price", "places", "top"}:
        return body

    provinces = {value for kind, value in tags if kind == "province"}
    species = {value for kind, value in tags if kind == "species"}
    months = {value for kind, value in tags if kind == "month"}
    months |= {today_month} if "this_month" in kinds else set()
    months |= {today_month % 12 + 1} if "next_month" in kinds else set()
    understood = {"province": None if "province_group" in kinds else _one(provinces), "month": _one(months),
                  "species": None if "species_group" in kinds else _one(species)}
    if "price" in kinds:
        intent, needed = "species_price", ["species"]
    elif kinds & {"species", "species_group", "places", "where"}:
        intent, needed = "species_places", ["species", "month"]
    else:
        intent, needed = "top_species", ["province", "month"]
    if intent != "top_species" and (len(provinces) > 1 or "province_group" in kinds):
        needed = [*needed, "province"]       # a province was named but not one: do not answer as if none was
    missing = [name for name in ("province", "month", "species") if name in needed and understood[name] is None]
    body.update(intent=intent, understood=understood, missing=missing, status="need_more" if missing else "ok")
    if missing:
        return body

    province, month, name = understood["province"], understood["month"], understood["species"]
    if intent == "top_species":
        body["answer"] = {"species": model.estimate(province, month)["species"]}
    elif intent == "species_places":
        body["answer"] = {"places": model.places(name, month, province)}
    else:
        body["answer"] = {"prices": model.prices(name, province)}
    return body
