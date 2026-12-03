# The Swatch Book

Dheeraj Kodwani's application site for retail planning roles. Six hanging cloths, each holding a working tool:
Monday morning (find the KPI behind a bad week), Draw Christmas (forecast on real data), Send the stock
(allocate a delivery and watch six weeks sell), Buy it right (buying simulator), 99 weeks (trading calendar
woven as cloth) and Build the outfit (UPT on my own photos). Then a stitched career timeline and contact.

Live: https://dheerajk21012004.github.io/retail-portfolio/

Vite, React, anime.js and motion. `npm run dev`, `npm test` (checks every sum the tools show), `npm run build`.
Push to `main` and GitHub Actions deploys.

## Data

`scripts/case.py path/to/retail.pkl` rebuilds `src/case.json` from UCI Online Retail II by Daqing Chen
(CC BY 4.0, https://archive.ics.uci.edu/dataset/502/online+retail+ii). Monday morning and Send the stock use
sample data and say so on the page.

## Credits and licences

- Cloth physics adapted from Kokonut UI (MIT): `src/vendor/kokonut`
- Counter and RubberSegment from React Bits (MIT + Commons Clause): `src/vendor/reactbits`
- PopStepper and AdaptiveSlider adapted from Watermelon UI (MIT): `src/vendor/watermelon`
- anime.js (MIT)

The earlier dashboard and 3D atelier versions are in the git history.
