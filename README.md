# Title Extractor V3.0

Extract stock asset titles from **all major microstock markets** using Chrome's native Side Panel.

## Supported markets (23 domains)
Adobe Stock, Freepik, Magnific, Shutterstock, iStock, Getty Images, Dreamstime,
Depositphotos, 123RF, Bigstock, Pixabay, Unsplash, Pexels, Canva, Alamy, Pond5,
Vecteezy, Envato / Envato Elements, Storyblocks, Motion Array, Artgrid, Stocksy

## How it works
- One universal content script (`scripts/providers/universal.js`) runs on every
  supported domain. It first tries selectors written for that specific market,
  then a generic fallback (result images in links/figures, using their alt text,
  plus the page H1 on detail pages).
- Titles are cleaned (site suffixes like "- stock photo" removed), filtered
  (logos/icons/short UI text dropped) and de-duplicated.
- A MutationObserver re-extracts as you scroll and new results load.
- The side panel shows a live count and numbered list, with:
  Power on/off, Auto-Remove Duplicates, Copy all, Clear, Refresh, and
  scroll buttons (Home / Page Up / Page Down / End) for the underlying page.
- Titles are stored only locally in `chrome.storage.local`. Nothing is sent anywhere.

## Install (unpacked)
1. Unzip this package.
2. Open `chrome://extensions`, turn on **Developer mode**.
3. Click **Load unpacked** and select the `Title Extractor V3.0` folder.
4. Open a supported stock site, click the extension icon, then **Open Side Panel**,
   and turn **Power** on.

Standalone Mode opens the panel as a separate window (extraction off by default).

## Adding a new market
Add its domain to `host_permissions` and `content_scripts.matches` in
`manifest.json`, then add an entry for its hostname in the `PROVIDERS` map in
`scripts/providers/universal.js` with its result-image selectors.
The generic fallback usually works even before site-specific selectors are added.

## Source
Uploaded zip: Title Extractor V2.5 · Repository (owner-provided):
https://github.com/sarofake/Title-extractor
