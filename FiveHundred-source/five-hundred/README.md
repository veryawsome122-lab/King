# Five Hundred

A desktop life-and-business simulator. You start with $500 and an old computer.
You begin on a quiet desktop. Search the in-game web (simple words only, no AI) and decide what to do.
Time runs on its own, with pause and speed controls on the taskbar.

**Play:** open `dist/FiveHundred.html` in Chrome, Edge, Firefox or Safari. It works offline
(web fonts are optional). The game autosaves in your browser. Use Start menu → Save, load, new game → Export save for a backup.

## Build and test
    python3 build.py            # src/ -> dist/
    node tests/exploits.js      # money-loop and save checks
    node tests/clock.js         # the flowing clock
    node tests/collect.js       # fleet, collections, residence checks
    node tests/bots.js          # scripted players: how fast does wealth grow?
    node tests/lategame.js      # start rich, check nothing explodes
    python3 tests/ui.py shots   # browser click-through (needs Playwright)

## Layout (files load in number order; engine files 1x-3x never touch the page)
| File | What to edit it for |
|---|---|
| 10-core | money ledger, taxes, loans, credit |
| 20 / 30 | marketplace items, jobs, shop / how they work |
| 21 / 31 | companies, coins, NFTs, auctions / market model |
| 22 / 32 | businesses, property, homes, cars, luxury / how they work |
| 23 / 34 | aircraft, yachts, collection sets, cards / how they work |
| 33-sys-meta | unlocks, goals, mail, the daily clock, living costs |
| 40-43 | desktop and windows, websites, apps, artwork |
| 44-ui-search | the search index and the advertisements |
| wallpaper.svg | the desktop background (original artwork) |

## Adding content
- **Searchable page:** add it to `SITES`, give it a `SITE.<id>` page, then one row in `INDEX` (its search words).
- **Advertisement:** one row in `ADS`, pointing at a page that exists.
- **Item to flip:** one row in `ITEM_ROWS`.
- **Job:** one row in `GIGS` or `FREELANCE`.
- **Business:** one row in `BIZ_ROWS`. You give cost, weekly return and margin; the rest is calculated.
- **Car, aircraft, yacht, stock, collectible:** one row in its table.
- **Goal:** one row in `GOALS`. **App:** one entry in `APPS` plus a `V.<id>` view.

New fields added to the save need a default in `newGame()`. If old saves must keep working,
also fill the default in `readSave()`.
