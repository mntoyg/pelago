# C10 Pilot Data Contract — Planning Draft

**Status:** Owner-review planning draft only. This is not an implementation or authorization to enroll participants, collect, process, or share user data, change a schema/API, or train a model.

**Source pin:** Pelago `3b4341ff4b05d9fa61de76ed0b5c46179e8ea8b2`.

## Scope and current status

**READ:** `PRD.md` lists catch logging and any claim that FSI predicts catches as non-goals because catch logs do not exist (`PRD.md`, Non-goals). `ARCHITECTURE.md` puts C10 in Phase 2 and describes learned FSI v2 as requiring about 300 verified trips (`ARCHITECTURE.md`, A4). `backend/db/schema.sql` says current tables do not store personal data and that trip logs are a later phase.

**PROPOSED:** If separately approved, a small, opt-in pilot may evaluate the existing deterministic FSI v1 and recommendation exposure/outcomes. Keep the C10 catch log a current-release non-goal. Do not use pilot data to train a model or make an accuracy claim in this pilot.

## Conceptual records (not a schema)

The fields below are a minimum design proposal. They are not present in the current API or database.

| Record | Proposed minimum | Purpose |
| --- | --- | --- |
| Consent | Random pilot-scoped participant key, notice version, stated purpose, granted/withdrawn time | Demonstrate opt-in and withdrawal without putting identity in analysis rows. Keep any identity mapping separately with narrower access. |
| Recommendation exposure | Exposure/run ID, participant key, model/config version, generated/served/seen/selected/followed states and timestamps; coarse area/date; input source, observation time, and freshness as of generation | Distinguish a computed suggestion from one delivered, viewed, or followed; preserve provenance. Missing events must not be interpreted as a user decision. |
| Trip | Trip ID, optional exposure ID, planned/started/completed/cancelled state, local start date and coarse time bucket, planned and actual 0.05-degree cell IDs, boat class | Link outcomes to a suggestion or mark the trip self-selected. Do not store raw coordinates or tracks by default. |
| Outcome | `reported`, `explicit_zero`, `not_reported`, `disputed`, or `withdrawn`; controlled species code; positive landed weight in kg for catch rows; optional count | Preserve the distinction between an explicit zero catch and missing reporting. Unknown species may be recorded as an explicit code. |
| Effort and fuel | Active fishing effort in integer minutes; trip fuel in litres; null plus reason when missing | Provide denominators for exploratory effort/fuel summaries; missing values are never zero. |
| Verification | `unverified`, `verified`, `rejected`, or `disputed`; checklist version, method, verifier role, checked time, source/reference token, correction history | Record who checked what and when. Self-report alone remains unverified. |

**PROPOSED:** Store append-only state transitions or an equivalent auditable history. A material correction returns the affected outcome to unverified until a reviewer checks it again. Do not retain photos/documents by default.

## Privacy defaults for owner and privacy/legal review

These are proposals, not compliance conclusions or approved operational promises.

- **Consent and purpose:** explicit opt-in for FSI evaluation only. The notice should enumerate event/exposure states, coarse area/time, trip, species/weight, effort/fuel, access roles, retention, aggregate reporting, and withdrawal/deletion route. Declining must not affect ordinary service.
- **Precision:** proposed default is the existing 0.05-degree cell ID (approximately 5 km class) with local date and hour bucket. No raw latitude/longitude, GPS tracks, photos, or uploaded documents by default. Coarser area/day is an alternative with weaker attribution; finer precision requires a separate need and privacy review.
- **Access and pseudonym:** use a random pilot-only key. Keep identity mapping separate, restricted, and audited; a plain hash of contact details is not an adequate substitute. Give analysts pseudonymous rows and verifiers only the fields needed for review.
- **Withdrawal:** stop future pilot logging after withdrawal; resolve the participant key through the restricted mapping and delete or irreversibly sever linked row-level records under an owner-approved deletion process. Retain aggregates only if separately consented and assessed as non-identifying.
- **Retention:** proposed planning target is review at 12 months and a maximum 18 months from enrollment to cover two predeclared seasonal windows. If two windows cannot be evaluated within that limit, report the gate unmet instead of extending retention automatically. Backup expiry and restore replay are infrastructure/legal decisions and are not established here.

**UNKNOWN:** Approved consent text, lawful basis, controller/processor roles, withdrawal channel, season dates, backup topology, deletion deadlines, verifier authority/evidence source, and public-reporting rules require owner and privacy/legal decisions. No legal compliance is claimed.

## Metric definitions and interpretation

**READ:** `backend/backtest/checks.py` defines hit rate as hits divided by good-scored trips. A good trip has catch strictly above that fisher's median within the same season and a scored cell/date; a hit is a trip in a top-20% FSI cell. It excludes fisher-season groups with fewer than three trips and trips whose cells were unscored. This code currently uses synthetic input, not participant outcomes.

**PROPOSED:** For an approved pilot, publish each funnel stage as `count reaching next state / count eligible at previous state` (served/generated, seen/served, selected/seen, followed/selected), including failed and missing transitions. Report the hit-rate numerator and denominator using the existing definition and all exclusion counts. Do not substitute all trips as its denominator.

**PROPOSED:** A fuel comparison may use aggregate litres per landed kg for followed-suggestion trips against the same participant and season's self-selected trips, with valid positive landed weight and fuel in both groups. This is observational and confounded by distance, weather, vessel, gear, species and self-selection; it does not establish causal fuel savings. Zero denominator, missing fuel, and explicit-zero-catch trips must be reported separately.

**READ:** `ARCHITECTURE.md` A9 sets project gates: Trial under 100 verified trips has accuracy/fuel metrics “not measured”; Beta is 100+ with hit rate at least 70%; Confirmed is 300+ trips across two seasons with hit rate at least 83% and fuel saving at least 18%. These are project targets, not statistical power guarantees.

**PROPOSED:** Before any evaluation, freeze deterministic FSI v1 as baseline, define label verification, predeclare a temporal and spatial holdout, report denominators/missingness and cluster-aware uncertainty, and suppress small strata. A public claim requires separate owner approval and a passed, leakage-safe held-out evaluation; project trip-count gates alone are insufficient.

## Approval boundary

This document proposes a design for review only. It does not add or authorize a C10 endpoint, table, collection, processing, sharing, training, or public claim. Until separate approval, C10 remains a release non-goal.
