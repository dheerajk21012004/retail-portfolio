# Builds src/case.json, the numbers behind the case study, from the UCI Online Retail II dataset
# (a UK gift retailer, Dec 2009 to Dec 2011, CC BY 4.0). The forecast only sees data up to 31 Aug 2011,
# then gets marked against what really sold. Run: python scripts/case.py path/to/retail.pkl
import json, sys
import pandas as pd

df = pd.read_pickle(sys.argv[1])
df = df[df['StockCode'].str.match(r'^\d')]                      # products only, no postage or fees
gross = df[~df['Invoice'].str.startswith('C') & (df['Quantity'] > 0) & (df['Price'] > 0)].copy()
gross['Sales'] = gross['Quantity'] * gross['Price']
cancel = df[df['Invoice'].str.startswith('C')]
returns_rate = float(-(cancel['Quantity'] * cancel['Price']).sum() / gross['Sales'].sum())

gross['Week'] = gross['InvoiceDate'].dt.to_period('W-SUN').dt.start_time
weekly = gross.groupby('Week')['Sales'].sum()
iso = weekly.index.isocalendar()
weekly = pd.DataFrame({'sales': weekly.values, 'year': iso['year'].values, 'wk': iso['week'].values})
y10 = weekly[weekly.year == 2010].set_index('wk')['sales']
y11 = weekly[weekly.year == 2011].set_index('wk')['sales']

CUT = 35                                                         # plan written at the end of week 35 (late Aug 2011)
LAST = int(y11.index.max()) - 1                                  # the final week of the data is partial
growth = y11.loc[1:CUT].sum() / y10.loc[1:CUT].sum()
weeks = list(range(CUT + 1, LAST + 1))
plan = {w: float(y10.get(w, 0) * growth) for w in weeks}        # last year's shape, this year's level
flat = float(y11.loc[CUT - 7:CUT].mean())                        # the lazy plan: the last 8 weeks carried on
actual = {w: float(y11[w]) for w in weeks}
wape = lambda f: sum(abs(actual[w] - f[w]) for w in weeks) / sum(actual.values())

# Top line in the run up to Christmas
# Steady sellers only: bought on the most separate orders, so one giant order can't win
q4 = gross[(gross['InvoiceDate'] >= '2011-09-01')]
hero_code = q4.groupby('StockCode')['Invoice'].nunique().idxmax()
hero_name = gross.loc[gross['StockCode'] == hero_code, 'Description'].mode()[0].strip().title().replace("'S", "'s")
h = gross[gross['StockCode'] == hero_code]
hw = h.groupby('Week')['Quantity'].sum()
hiso = hw.index.isocalendar()
hw = pd.DataFrame({'u': hw.values, 'year': hiso['year'].values, 'wk': hiso['week'].values})
h10 = hw[hw.year == 2010].set_index('wk')['u']
h11 = hw[hw.year == 2011].set_index('wk')['u']
# a Christmas line sells little before September, so its own early weeks are too thin to scale by: use the business growth
hgrowth = growth
hweeks = list(range(40, 51))                                     # October to mid December
hero = {
    'name': hero_name,
    'price': round(float(h.loc[h['InvoiceDate'] >= '2011-01-01', 'Price'].median()), 2),
    'weeks': hweeks,
    'lastYear': [int(h10.get(w, 0)) for w in hweeks],
    'forecast': [round(float(h10.get(w, 0) * hgrowth)) for w in hweeks],
    'growth': round(float(hgrowth), 3),
}

# Concentration: how much of the money sits in the top fifth of the range
by_sku = gross[gross['InvoiceDate'].dt.year == 2011].groupby('StockCode')['Sales'].sum().sort_values(ascending=False)
top_fifth = float(by_sku.head(len(by_sku) // 5).sum() / by_sku.sum())

# Every trading week as a row: the calendar heatmap reads these
g = gross.copy()
iso2 = g['InvoiceDate'].dt.isocalendar()
g['yr'], g['wk'] = iso2['year'], iso2['week']
wt = g.groupby(['yr', 'wk']).agg(sales=('Sales', 'sum'), orders=('Invoice', 'nunique'), units=('Quantity', 'sum')).reset_index()
wt = wt[((wt.yr == 2010) | ((wt.yr == 2011) & (wt.wk <= LAST)))]
week_rows = [[int(r.yr), int(r.wk), round(float(r.sales)), int(r.orders), int(r.units)] for r in wt.itertuples()]

peak10 = int(y10.idxmax())
out = {
    'source': 'UCI Online Retail II, a UK online gift retailer, December 2009 to December 2011 (CC BY 4.0)',
    'rows': int(len(df)),
    'skus2011': int(len(by_sku)),
    'topFifthShare': round(top_fifth, 3),
    'returnsRate': round(returns_rate, 3),
    'ukShare': round(float(gross.loc[gross['Country'] == 'United Kingdom', 'Sales'].sum() / gross['Sales'].sum()), 3),
    'growthToCut': round(float(growth), 3),
    'peakWeek2010': peak10,
    'peakWeekStart2010': str(weekly[(weekly.year == 2010) & (weekly.wk == peak10)].index.size and gross[gross['InvoiceDate'].dt.isocalendar().week.eq(peak10) & gross['InvoiceDate'].dt.year.eq(2010)]['InvoiceDate'].min().date()),
    'weeks': weeks,
    'lastYear': [round(float(y10.get(w, 0))) for w in weeks],
    'plan': [round(plan[w]) for w in weeks],
    'flat': round(flat),
    'actual': [round(actual[w]) for w in weeks],
    'wapePlan': round(wape(plan), 3),
    'wapeFlat': round(wape({w: flat for w in weeks}), 3),
    'history2010': [round(float(y10.get(w, 0))) for w in range(1, 53)],
    'history2011': [round(float(y11.get(w, 0))) for w in range(1, LAST + 1)],
    'hero': hero,
    'cut': CUT,
    'weekTable': week_rows,
}
json.dump(out, open('src/case.json', 'w'), indent=1)
print(json.dumps({k: v for k, v in out.items() if not isinstance(v, list)}, indent=1))
