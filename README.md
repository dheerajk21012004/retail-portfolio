# Trading Dashboard

Dheeraj Kodwani's application site for Business Planner Associate roles: a figures first, interactive dashboard.
Rolling key figures, a career Gantt chart, a sales driver tree (Sales = Traffic × Conversion × UPT × AUR),
a "draw your own forecast" game on real data, a 99 week trading calendar, a buying simulator, and outfits as UPT.

Live: https://dheerajk21012004.github.io/retail-portfolio/

## The case study

`scripts/case.py` rebuilds `src/case.json` from the UCI Online Retail II dataset
(a UK online gift retailer, December 2009 to December 2011, CC BY 4.0). The plan only uses data up to the end of
August 2011 and is then marked against what sold.

1. Download the dataset from https://archive.ics.uci.edu/dataset/502/online+retail+ii and load both sheets into one
   pandas DataFrame saved as a pickle.
2. `python scripts/case.py path/to/retail.pkl`
3. `npm run og` redraws the link preview from the new numbers (needs Chrome or Edge).

## Editing

- Copy lives in `index.html`. Career facts for the timeline (`roles`) and the driver tree example (`levers`) live in `src/main.js`; every case study number comes from `src/case.json`.
- The six photos come from `looks.json` and `public/looks/` (the photo pipeline is unchanged: `npm run photos`).
- Push to `main` and GitHub Actions deploys in a minute or two.

The earlier 3D atelier version of this site is in the git history.
