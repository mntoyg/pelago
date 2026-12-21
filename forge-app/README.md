# Pelago Sea Check

A Jira issue panel that checks the wave and wind forecast for the day and the place of a trip, and shows it next to the work item
that plans the trip. Built for Codegeist 2026 on Atlassian Forge. Category: Apps for Specialized Industries (small-scale fishing and
coastal operators).

**Prototype.** The result is a forecast warning, not a safety decision. It never says a trip is safe: when the forecast shows no
warning, the panel says that the sea state of the area is not known and that this is not a clearance. Check official marine warnings
before any trip.

## What it does

1. Open a Jira work item that plans a trip and press the **Pelago Sea Check** button in the toolbar under the title (next to **Create**). The panel opens below the work item's details and reads the work item's summary and its due date.
2. Choose a sea point: one of 15 preset points off the Thai coast (Chonburi, Rayong, Chanthaburi, Prachuap Khiri Khan, Chumphon,
   Surat Thani, Nakhon Si Thammarat, Songkhla, Pattani, Ranong, Phang Nga, Phuket, Krabi, Trang, Satun) or any latitude and longitude.
   The day is the due date when the forecast covers it (today and the next six days); otherwise the panel starts on today and says so. Choose another day with the calendar.
3. **Check the sea** asks Open-Meteo for the highest wave and the highest wind of that day at that point and shows one of:
   - **Do not plan to go (forecast warning)**: wave of 1.5 m or more, or wind of 30 km/h or more;
   - **Caution (forecast warning)**: wave of 1.0 m or more, or wind of 20 km/h or more;
   - **No forecast warning, sea state unknown**: below both limits. This is never shown as "safe" or "normal";
   - **No usable forecast**: the service did not answer, the day is outside the forecast (about 7 days ahead) or the forecast has a gap.
     A gap is never treated as 0.
4. **Post the result to this issue** adds the numbers, the result, the prototype note and the data source as a comment on the work item.

The limits are the ones of the Pelago Asia web prototype this app comes from. They are prototype values, not a safety standard.

## How it meets the technology requirement

- A Forge app with a manifest and a `jira:issuePanel` module (UI Kit, `render: native`) and a `function` module for the resolver.
- It integrates **Jira**: it reads the work item (`GET /rest/api/3/issue/{key}`: summary and due date) and writes a comment
  (`POST /rest/api/3/issue/{key}/comment`), both through `api.asUser().requestJira`, so Jira's own permissions decide what the person can read or write.
- External calls go through Forge's `fetch` to two declared hosts only: `marine-api.open-meteo.com` and `api.open-meteo.com`.
- The comment is built in the resolver from a fresh check; the panel only says which point and day to check.
- Permissions requested: `read:jira-work`, `write:jira-work`.

## Install and try (for the judges)

1. Open the installation link of the submission, choose a Jira site where you are an administrator, and install the app on Jira.
2. Open any work item and press the **Pelago Sea Check** button in the toolbar under the title. The day starts on today (or on the due date if it is within the next 7 days).
3. Choose a place, press **Check the sea**, then **Post the result to this issue**.

No configuration, account, key or setting is needed. The app stores nothing.

## Privacy policy

Pelago Sea Check (team Pelago) is a prototype built for Codegeist 2026. This is everything it does with data:

- **What it reads.** The summary and the due date of the Jira work item where the panel is open, through Jira's REST API and with the permissions of the
  person using the panel (scope `read:jira-work`).
- **What it writes.** Only when the person presses **Post the result to this issue**: one comment on that work item, written as that person (scope `write:jira-work`).
  The comment holds the place, the day, the wave and wind numbers, the result and the notes shown in the panel.
- **What it sends out.** The latitude, longitude and day of the check are sent to Open-Meteo (open-meteo.com) to get the wave and wind forecast. Nothing about the
  person, the work item, the Jira site or its text is sent.
- **What it stores.** Nothing. The app has no database, uses no Forge storage and writes no logs of its own. Forge itself handles each request as described in Atlassian's
  terms for Forge apps.
- **Sharing.** The app does not share data with anyone other than Open-Meteo, as above. It has no analytics and no advertising.
- **Contact.** Use the support contact shown on the app's installation page.

It is a prototype and its result is a forecast warning, not a safety decision.

## Data and credits

Weather data: [Open-Meteo.com](https://open-meteo.com), licence CC BY 4.0, free API for non-commercial use. The preset points are the
first sample sea point of each Thai coast in the Pelago Asia map data; they are points in coastal water, not harbours.

## Tests

The rules and the sea check have tests that need no network and no Forge:

```
node tests/check-sea-rules.mjs
node tests/check-sea-check.mjs
```

`tests/check-sea-rules.mjs` also compares the rules with the web page's own rule table (`../frontend/src/services/sea-verdict.js`),
so it is meant to be run from this repository. Forge commands: `forge lint`, `forge deploy`, `forge install`.
