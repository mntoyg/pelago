# DOF 2024 and FSI — Evidence and Data-Readiness Note

**Status:** Partial/blocked evidence note. This is not a catch-prediction or FSI accuracy report. No DOF file was downloaded or inspected for this note, no external source was opened, and no model was trained.

**Source pin:** Pelago `3b4341ff4b05d9fa61de76ed0b5c46179e8ea8b2`.

## What is verified in this checkout

**READ:** The Chonburi area configuration identifies FSI v1.0.0 and weights of SST 0.20, front 0.20, chlorophyll 0.25, depth 0.15, moon 0.10, and season 0.10 (`backend/config/areas/th-chonburi-coast.json`). The implementation is a deterministic weighted score adjusted by input freshness; invalid, missing, or expired inputs are not scored as zero, and a cell without usable SST receives no FSI (`backend/fsi/model.py`). The source marks moon and season as placeholders, not learned evidence (`backend/fsi/model.py`).

**READ:** `backend/docs/fsi-backtest-report.md` and `backend/docs/fsi-front-and-stability.md` describe satellite-input coverage/stability analyses. They are not DOF landing validation and do not supply trip-level catch labels.

**UNKNOWN:** This checkout contains no independently inspected DOF 2024 source file, table extract, or license/reuse determination. Consequently the DOF publisher metadata, exact resource title, table number, unit, coverage, grain, values, extraction method, and provenance have not been verified for this report.

## Earlier comparison figures — reported, not source-verified

An earlier, untracked draft reported a DOF Chonburi monthly landing series for 2024, a total of 64,005 tonnes, 12 monthly pairs, and Spearman values of -0.1818 for monthly mean FSI and -0.3636 for monthly mean top-20% FSI. The purported source was described as a Department of Fisheries publication with a province-classified monthly landing table. That source description and the underlying monthly values are **REPORTED only** here; the publication/table was not checked in this checkout.

The arithmetic was independently recomputed from the earlier draft's transcribed 12-value table in a separate review and matched the reported total and rounded correlations. This verifies arithmetic conditional on those transcribed values; it does not verify that the values match the DOF publication, that the table was transcribed correctly, or that the FSI monthly aggregates were generated from the stated source data. The untracked draft/raw inputs are not available as reproducible artifacts on this branch. Do not use these figures as validated DOF evidence or as an accuracy result.

## What the comparison can and cannot support

**INFERENCE (conditional on the reported metadata being confirmed):** Province-by-month descriptive comparison would be the finest aggregate level plausibly supported by a province/month landing series. It cannot validate a 0.05-degree cell/day hotspot. Province landing location is not necessarily fishing location; the series as described has no trip-level fishing cell, effort, recommendation exposure, or verified outcome linkage.

Even if the 12 reported pairs are confirmed, one year and 12 seasonally dependent points, sampled FSI snapshots, no effort denominator, and no temporal/spatial holdout cannot establish catch-prediction accuracy, recommendation hit rate, or causal impact. A negative descriptive rank correlation also does not establish that the system is inaccurate.

## Requirements before a reproducible descriptive comparison

1. Owner-approved access to the official source and documented source URL/version, publication date, table, units, geography, time grain, and extraction procedure.
2. License/reuse terms reviewed before redistribution of source data or derived tables.
3. A preserved, authorized input artifact or checksum-backed extraction record and a reproducible transcription/validation step; no raw source dumps in the public repository.
4. FSI snapshot provenance for each matched month: code/config version, source observations and timestamps, grid coverage, missingness, and exact aggregation rule.
5. A predeclared analysis that labels the result descriptive, reports all 12 denominators and exclusions, and avoids claims about cell/day accuracy or prediction.

**Current readiness:** repository source is sufficient to describe deterministic FSI v1. DOF source metadata and values are not independently verified in this checkout, so the 2024 comparison is **PARTIAL/BLOCKED**. No accuracy or catch-prediction claim is supported.
