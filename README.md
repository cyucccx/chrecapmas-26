# Line Bot Project

A @LINE bot for tracking friend meetups, now with a web dashboard.

## Project Structure

- `bot/`: The NodeJS backend for the LINE Bot.
- `web/`: The React frontend dashboard.

## Getting Started

### Prerequisites

- Node.js installed.
- Firebase project credentials.

### 1. Line Bot (Backend)

The bot handles LINE webhook events.

1.  Navigate to the `bot` directory:
    ```bash
    cd bot
    ```
2.  Install dependencies (if first time):
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
    *Using `nodemon` for hot reloading.*

### 2. Web Interface (Frontend)

The dashboard allows viewing Firestore data.

1.  Navigate to the `web` directory:
    ```bash
    cd web
    ```
2.  Install dependencies (if first time):
    ```bash
    npm install
    ```
3.  Configuration:
    - Ensure you have a `.env` file in `web/` with your Firebase keys.
4.  Start the development server:
    ```bash
    npm run dev
    ```
    - The app will be available at `http://localhost:5173` (or the port shown in terminal).

## 2026 Christmas recap

The recap uses 2026 records, with activity and companion photo cards, an animated photo wall, and a shared-memory album. The Christmas tartan and stitch texture are generated locally with CSS; no external asset license is needed. Missing photos use name cards. Message counts and face photos are omitted because the dataset does not provide them.

Annual rankings are generated with the existing backend Firebase Admin configuration:

```bash
npm --prefix bot run sync:rankings -- 2026
npm --prefix bot run sync:rankings -- 2026 --write
```

The first command is read-only. The second merges aggregate rankings into each existing participant profile under `annualRankings.2026`. Re-run after meetup updates. Population: registered profiles with at least one recorded meetup in that year; activity rankings use the same population, including zero counts for that activity. Ties share the highest matching rank. Top percentage is `ceil(rank / population * 100)`. The companion page explicitly labels its ranking as the current user's total meetup ranking, not a pair ranking. Rankings reflect recorded data only.

The frontend reads only its existing profile and authorized meetups. Until rankings are generated, it shows the activity/companion count as a percentage of the user's own yearly meetups. Existing profile read permissions are required; no broader meetup access is added.

### Recap identity and local photo access

The fixed recap host is `admin` (override its display label with `VITE_RECAP_ADMIN_NAME`). The other person comes from the signed-in account's `participantProfiles` name mapping, falling back to Firebase Auth `displayName`. Personal annual records are matched against those names; the most frequent companion is used only for its separate statistic, never as the fixed host on summary/detail cards.

The Storage bucket CORS configuration permits image GET/HEAD requests from `http://localhost:5173` and `http://127.0.0.1:5173`. Production origins must be configured separately. This does not change Storage access rules or make private files public. An image URL returning HTTP 200 without `Access-Control-Allow-Origin` can still fail in the browser/canvas.

Run photo loading and recap identity regression checks with:

```bash
node --test web/tests/*.test.js
```

### Combined annual result

The photo wall and two-person memory page are merged into one canvas, shared with PNG downloads. It includes personal meetup count, top activity, top co-participant, distinct meeting days divided by all calendar days in the year, and personal meetup count divided by the host's recorded annual meetup total. A group meetup is one meetup in that denominator; percentages across friends can overlap.

`web/src/data/annualTotals.json` contains the read-only verified total snapshot (2026: 353 meetup records, as of 2026-10-21). The canvas labels the snapshot date. This fallback is not live; refresh it after new records. Backend-generated `annualRankings.<year>.totals.allMeetups` takes precedence when present. No profile write was performed for this change.

### Annual superlatives on P4

P4 emphasizes the annual metrics, followed by up to four superlative photos. Random examples are explicitly labeled as pending selection. Manual selections can later be supplied in the signed-in participant profile at `annualHighlights.2026` as an array of `{ title, photoId, caption }`. `photoId` matches a photo's existing ID, storagePath, or URL from that participant's authorized records. A matching selection replaces the random example and removes its pending label. No profile write or selection editor is included in this change.

P4 now uses three horizontal superlative rows, with name circles and names at the top, annual metrics below, and a personal Christmas wish between metrics and photos. Set `christmasWishes.2026` to a string in each participant profile to override the default wish. The existing `annualHighlights.2026` selection array supplies up to three photos and labels. Missing message-count data is not rendered.
