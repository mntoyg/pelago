---
name: pelago-asia
description: >
  Keeps the Pelago Asia fishing map as a flat 2D satellite map with NASA chlorophyll
  and live-only fish scores. Use when editing Pelago spots, the 2D map, NASA GIBS
  chlorophyll, live spot temperature, country coverage, or a Vercel deploy.
---

# Pelago Asia map

## Do not change

Leave `backend/` and `AI/` byte-for-byte as they shipped. The Chonburi API area is
`API_AREA_NODE = { country: 'th', province: 0 }`. Province 0 of `th` stays `ชลบุรี`.

Regenerate the catalog from `tools/build_asia_spots.py`. Do not hand-edit the data
block in `src/data/spots.js`.

## Map

The map is flat Web Mercator in `src/map/projection.js`, `src/map/tiles.js`, and
`src/map/globe.js`. Do not draw a sphere, star field, or warped tiles. Those stutter
phones.

Base imagery is NASA Blue Marble, then Esri above zoom 5. Chlorophyll is NASA GIBS
PACE OCI (`OCI_PACE_Chlorophyll_a`), yesterday UTC, on by default. A Level-7 tile
over the Gulf (z/y/x 4/7/13) returns HTTP 200 and about 34 KB. MODIS Aqua L2 tiles
on the same path are about 1 KB and look empty, so do not switch back to that layer.
Say the imagery date on screen. It is the latest complete day, not a per-second reading.

Point temperature is Open-Meteo Marine, a 15-minute value. NOAA ERDDAP does not
answer from this browser, so do not score spots from it and do not invent a
chlorophyll number at the point. The chlorophyll the fisher sees is the NASA tile.

## What a spot is

A spot is a nearshore shelf point inside that country's own coast. Coordinates are
where to sample. They are not a displayed score.

Show FSI, SST, chlorophyll, and depth only after `spot.signal` has a live SST,
chlorophyll, or depth value, or the spot came from the backend (`spot.api`).
Until then show that the reading is still loading. If the fetch returns nothing,
say there is no fresh reading. Do not fall back to `demoMetrics` or the catalog FSI.

`stage` stays `trial` and `hitRate` stays null until real trip logs exist. The 80%
figure is the bar for a later verified stage. Do not print a measured accuracy.

Regional factor lines (salinity, monsoon, catch pattern) are context, not a live
sensor. Label them that way.

`pumpLiveSignals` walks every catalog spot in small batches so the whole set
finishes without hundreds of parallel requests.

## Where spots must not go

Keep points out of the exclusion boxes in the generator:

- Paracel, Spratly, Scarborough, Senkaku, Dokdo, southern Kurils, the Korea NLL
- Similan, Surin, Tarutao, Koh Chang marine park, Tubbataha, Komodo, Raja Ampat, Phi Phi

Do not add ocean spots for countries with no coast, or for a channel that is only a
shared border (Iraq's coast, Jordan's coast at Aqaba). Inland countries get a map
label only.

## Interaction

Asia view: country names, a small dot on every shelf point, and one named marker
per country. A country view draws every spot in that country. A province view
numbers its spots and shows the card. Clicking zooms in short steps. Pulse only
spots that already have a live reading.

## Deploy

The Vercel project is the static site, and its Root Directory must be `frontend/`, so `backend/`, `AI/` and the root
`tools/` are never uploaded and the CLI does not treat the project as Python. `frontend/.vercelignore` keeps `tools/`,
`tests/` and the Playwright files out of the upload.
