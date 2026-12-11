# AI: the landing estimate model

A model fitted on Department of Fisheries landing files. It answers one question: **in this province, in this month,
which aquatic animals are usually landed, about how many tonnes, and at about what price per kilogram?**

## Layout

```text
AI/
  README.md      this file
  notebooks/     01_explore.ipynb, 02_train.ipynb (Google Colab or Jupyter), 03_evaluation_colab.ipynb
                 (error figures on held-out years; asks for a zip of landing/ and data/)
  train.py       train and measure from the command line
  Data/          landing_2562..2566 (.csv / .xlsx), on your machine only, ignored by git
backend/landing/ data.py (reader), features.py, model.py (fit, measure, load, answer);
                 model.json is written here by training and is ignored by git
```

The model code lives in `backend/` because the deployment draft builds only that folder, and training and serving must
use the same feature code.

## Data

Columns: year (Buddhist era), month, fishery type, gear, province, species name, tonnes, value in thousand baht.
**Source page and licence are UNVERIFIED.** Until the owner confirms both, do not commit the files, `model.json`, or any
figure derived from them, and clear notebook outputs before saving. Uploading the files to Google Colab sends them to
Google: that is the owner's decision.

Name handling: spaces are trimmed and collapsed. `ปลาเลยผิวน้ำ` and `ปลาเลยหน้าดิน` (from 2563) are joined back into
`ปลาเลย`, the single category of 2562.

## Train

From the repository root, with the Python that has `backend/requirements.txt`:

```powershell
python -X utf8 AI/train.py --data AI/Data --out backend/landing/model.json
```

It prints the rows per year, the served method and, for the model and both baselines, the error on the test year. In
Colab: clone the repository, put the files in `AI/Data/`, then run `notebooks/02_train.ipynb`.

## Ask

```powershell
python -X utf8 AI/ask.py ชลบุรี 12
```

It takes exactly a province name as written in the files and a month number from 1 to 12. Anything else, including a
question that is not about fish landings, gets `"error": "invalid input"` with a reason (`province_missing`,
`unknown_province`, `month_not_1_to_12`, `expected_a_province_and_a_month`) and exit code 2. The input is checked, not
understood. Typed questions go to the API route `/v1/landings/ask` (`backend/landing/question.py`, a word list, no
language model; see `backend/API_CONTRACT.md` 13.1). `backend/landing/ask.py` holds the same check for a future HTTP route.

## How it works

- Target: `log(1 + tonnes)` per province, species and month, summed over gear. A month with no record counts as 0.
- Every year from the first one in the files up to the test year must be present; a missing year stops training
  and is named.
- Only province and species pairs with records in at least 24 months get an estimate.
- Ridge regression on: the pair's mean, the pair's mean for that month, province, species, and the month as seasonal
  curves. The penalty is chosen on the last training year.
- Test: fit on 2019 to 2022, measure on 2023, compare with "same month of 2022" and "mean of that month".
  All three are scored on the same months; a month one of them cannot answer is left out for all. **The model is served only if its mean absolute error is lower than both;** otherwise the better baseline is served
  and the answer says `"method": "baseline"`.
- After the test, the served method is refitted on all years.

## What it cannot say

- Not where to fish: there are no positions.
- Not what a small boat will catch: commercial fisheries only, no trip or effort data.
- Not a forecast of this year: the data ends in 2023, so an answer means "typical for this month".
- Not a promise of catch, a price offer, or safety advice.

## Evaluation history

2023 was measured once with an earlier feature set (without the pair's mean for the month), which under-estimated large
landings. The added feature was chosen by comparing both sets on 2022, then 2023 was measured again. Treat the 2023
result as slightly optimistic for that reason.
