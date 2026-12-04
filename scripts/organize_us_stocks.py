import os
import re
import json
import time
import urllib.request
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

ROOT_DIR = Path(__file__).resolve().parent.parent

print("Starting US Stock Organizer Pipeline...", flush=True)

# 1. Parse US_STOCKS_MAP from config.js
config_path = ROOT_DIR / 'extension' / 'config.js'
us_map = {}
with open(config_path, 'r', encoding='utf-8') as f:
    cfg = f.read()

m = re.search(r'const US_STOCKS_MAP = ({[\s\S]*?});', cfg)
if m:
    for line in m.group(1).split('\n'):
        line = line.strip()
        if line.startswith("'") and ':' in line:
            parts = line.split(':')
            ticker = parts[0].strip("' ")
            exch = parts[1].strip("', ")
            us_map[ticker] = exch

print(f"Loaded {len(us_map)} tickers from config.js US_STOCKS_MAP.", flush=True)

# 2. Parse US_200_Stock_Watchlist_3.xlsx
us200_path = r'd:\AI Projects\priorities-of-my-life-mytrades\US_200_Stock_Watchlist_3.xlsx'
wb200 = openpyxl.load_workbook(us200_path, data_only=True)

us200_dict = {}
for sname in wb200.sheetnames:
    if sname == 'Notes':
        continue
    sheet = wb200[sname]
    for r in range(2, sheet.max_row + 1):
        sec = sheet.cell(r, 1).value
        sub = sheet.cell(r, 2).value
        mcap = sheet.cell(r, 3).value
        cap_type = sheet.cell(r, 4).value
        name = sheet.cell(r, 5).value
        ticker_val = sheet.cell(r, 6).value
        rationale = sheet.cell(r, 7).value
        if ticker_val:
            ticker = str(ticker_val).strip().upper()
            try:
                mcap_num = float(mcap) if mcap is not None else None
            except:
                mcap_num = None
            us200_dict[ticker] = {
                'ticker': ticker,
                'name': str(name).strip() if name else ticker,
                'sector': str(sec).strip() if sec else sname,
                'sub_sector': str(sub).strip() if sub else '',
                'mcap': mcap_num,
                'cap_type': str(cap_type).strip() if cap_type else 'Large',
                'rationale': str(rationale).strip() if rationale else '',
                'in_us200': True,
                'in_vijaya': False
            }

print(f"Loaded {len(us200_dict)} tickers from US_200_Stock_Watchlist_3.", flush=True)

# 3. Parse US Stocks_Vijaya.xlsx
vijaya_path = r'd:\AI Projects\priorities-of-my-life-mytrades\US Stocks_Vijaya.xlsx'
wb_v = openpyxl.load_workbook(vijaya_path, data_only=True)
sv = wb_v['Sheet1']

vijaya_dict = {}
for r in range(2, sv.max_row + 1):
    sec = sv.cell(r, 1).value
    sub = sv.cell(r, 2).value
    comp = sv.cell(r, 3).value
    if not comp:
        continue
    tokens = str(comp).split(',')
    for t in tokens:
        t = t.strip()
        if not t:
            continue
        sub_tokens = []
        if 'BRK.A/BRK.B' in t:
            sub_tokens = ['BRK.A', 'BRK.B']
        elif 'GOOGL/GOOG' in t:
            sub_tokens = ['GOOGL', 'GOOG']
        elif 'ARIS/SJW' in t:
            sub_tokens = ['ARIS', 'SJW']
        elif 'BF.B' in t:
            sub_tokens = ['BF.B']
        else:
            sub_tokens = [t.split()[0].replace('/', '').strip()]
        
        for st in sub_tokens:
            st = st.upper().strip()
            if not st:
                continue
            vijaya_dict[st] = {
                'ticker': st,
                'sector': str(sec).strip() if sec else '',
                'sub_sector': str(sub).strip() if sub else ''
            }

print(f"Loaded {len(vijaya_dict)} unique tickers from Vijaya list.", flush=True)

# 4. Standardize Sector Names
SECTOR_MAP = {
    'Info Tech': 'Information Technology',
    'Technology': 'Information Technology',
    'Tech': 'Information Technology',
    'Financials': 'Financials',
    'Health Care': 'Health Care',
    'Healthcare': 'Health Care',
    'Consumer Disc': 'Consumer Discretionary',
    'Consumer Discretionary': 'Consumer Discretionary',
    'Consumer Staples': 'Consumer Staples',
    'Industrials': 'Industrials',
    'Comm Services': 'Communication Services',
    'Communication Services': 'Communication Services',
    'Energy': 'Energy',
    'Materials': 'Materials',
    'Utilities': 'Utilities',
    'Real Estate': 'Real Estate'
}

all_tickers = sorted(set(list(us200_dict.keys()) + list(vijaya_dict.keys())))
print(f"Total Combined Unique US Tickers: {len(all_tickers)}", flush=True)

# 5. Metadata Resolution (Threaded fast fetch)
api_cache_file = ROOT_DIR / 'data' / 'us_stock_details_cache.json'
api_cache = {}
if os.path.exists(api_cache_file):
    try:
        with open(api_cache_file, 'r', encoding='utf-8') as f:
            api_cache = json.load(f)
    except:
        api_cache = {}

def fetch_single_ticker(ticker):
    if ticker in api_cache:
        return ticker, api_cache[ticker]
    try:
        url = f"https://symbol-search.tradingview.com/symbol_search/v3/?text={urllib.parse.quote(ticker)}&hl=0&lang=en"
        req = urllib.request.Request(url, headers={'Origin': 'https://www.tradingview.com', 'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=3) as res:
            data = json.loads(res.read().decode())
            syms = data.get('symbols', [])
            exact = next((s for s in syms if s.get('symbol', '').replace('<em>','').replace('</em>','').upper() == ticker and s.get('exchange') in ['NYSE','NASDAQ','AMEX','BATS']), None)
            if not exact and syms:
                exact = syms[0]
            if exact:
                exch = exact.get('exchange', 'NYSE')
                desc = exact.get('description', '')
                info = {'exchange': exch, 'company_name': desc}
                return ticker, info
    except:
        pass
    
    fallback_info = {'exchange': us_map.get(ticker, 'NYSE'), 'company_name': ticker}
    return ticker, fallback_info

tickers_to_fetch = [t for t in all_tickers if t not in api_cache and (t not in us_map or t not in us200_dict)]
print(f"Fetching live details for {len(tickers_to_fetch)} symbols with 10 threads...", flush=True)

if tickers_to_fetch:
    with ThreadPoolExecutor(max_workers=10) as executor:
        for t, info in executor.map(fetch_single_ticker, tickers_to_fetch):
            api_cache[t] = info

# Persist cache
os.makedirs(os.path.dirname(api_cache_file), exist_ok=True)
with open(api_cache_file, 'w', encoding='utf-8') as f:
    json.dump(api_cache, f, indent=2)

print("Metadata cache updated.", flush=True)

# 6. Build Master Records
merged_list = []
for t in all_tickers:
    in_u = t in us200_dict
    in_v = t in vijaya_dict
    
    if in_u and in_v:
        source_label = 'Both (High Conviction Core)'
    elif in_u:
        source_label = 'US 200 Watchlist'
    else:
        source_label = 'Vijaya Selection'
    
    u_info = us200_dict.get(t, {})
    v_info = vijaya_dict.get(t, {})
    cached = api_cache.get(t, {})
    
    # Resolve exchange
    exchange = us_map.get(t) or cached.get('exchange') or 'NYSE'
    if exchange not in ['NYSE', 'NASDAQ', 'AMEX', 'BATS']:
        exchange = 'NYSE'
    
    company_name = u_info.get('name') or cached.get('company_name') or t
    raw_sec = u_info.get('sector') or v_info.get('sector') or 'Other'
    sector = SECTOR_MAP.get(raw_sec, raw_sec)
    sub_sector = u_info.get('sub_sector') or v_info.get('sub_sector') or ''
    mcap = u_info.get('mcap')
    cap_type = u_info.get('cap_type') or ('Mega' if mcap and mcap >= 200 else ('Large' if mcap and mcap >= 10 else ('Mid' if mcap and mcap >= 2 else 'Large')))
    rationale = u_info.get('rationale') or (f"High conviction selection from Vijaya list ({sub_sector})" if in_v else '')
    
    merged_list.append({
        'ticker': t,
        'tv_symbol': f"{exchange}:{t}",
        'exchange': exchange,
        'name': company_name,
        'sector': sector,
        'sub_sector': sub_sector,
        'mcap': mcap,
        'cap_type': cap_type,
        'source': source_label,
        'rationale': rationale,
        'in_both': in_u and in_v
    })

# Sort by Market Cap descending (putting None at the end), then by Ticker
merged_list.sort(key=lambda x: (-(x['mcap'] or 0), x['ticker']))

print(f"Successfully compiled {len(merged_list)} master records.", flush=True)

# 7. Generate Formatted Excel Workbook
out_wb = openpyxl.Workbook()
default_sheet = out_wb.active

# Styling Definitions
font_header = Font(name='Segoe UI', size=11, bold=True, color='FFFFFF')
font_body = Font(name='Segoe UI', size=10, color='1E222D')
font_bold = Font(name='Segoe UI', size=10, bold=True, color='1E222D')
font_link = Font(name='Segoe UI', size=10, underline='single', color='2962FF')

fill_header = PatternFill(start_color='1E222D', end_color='1E222D', fill_type='solid')
fill_subhdr = PatternFill(start_color='2A2E39', end_color='2A2E39', fill_type='solid')
fill_both = PatternFill(start_color='E8F5E9', end_color='E8F5E9', fill_type='solid')
fill_alt = PatternFill(start_color='F8F9FA', end_color='F8F9FA', fill_type='solid')
fill_mega = PatternFill(start_color='EDE7F6', end_color='EDE7F6', fill_type='solid')

thin_border = Border(
    left=Side(style='thin', color='E0E3EB'),
    right=Side(style='thin', color='E0E3EB'),
    top=Side(style='thin', color='E0E3EB'),
    bottom=Side(style='thin', color='E0E3EB')
)

headers = [
    'Ticker',
    'TradingView Symbol',
    'Company Name',
    'Sector',
    'Sub-Sector / Industry',
    'Market Cap ($B)',
    'Cap Tier',
    'List Source',
    'Rationale / Competitive Moat',
    'TradingView Chart',
    'Finviz Analysis'
]

def format_sheet(ws, title, data_rows):
    ws.views.sheetView[0].showGridLines = True
    
    ws.append(headers)
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(1, col_idx)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = Alignment(horizontal='center' if col_idx in [1, 2, 6, 7, 8, 10, 11] else 'left', vertical='center')
    ws.row_dimensions[1].height = 28
    
    for row_idx, item in enumerate(data_rows, start=2):
        ticker = item['ticker']
        tv_sym = item['tv_symbol']
        mcap_val = item['mcap'] if item['mcap'] is not None else '-'
        
        row_vals = [
            ticker,
            tv_sym,
            item['name'],
            item['sector'],
            item['sub_sector'],
            mcap_val,
            item['cap_type'],
            item['source'],
            item['rationale'],
            f'=HYPERLINK("https://www.tradingview.com/chart/?symbol={tv_sym}", "Open Chart ↗")',
            f'=HYPERLINK("https://finviz.com/quote.ashx?t={ticker}", "Finviz ↗")'
        ]
        ws.append(row_vals)
        ws.row_dimensions[row_idx].height = 20
        
        is_both = item.get('in_both', False)
        is_even = (row_idx % 2 == 0)
        
        for c in range(1, len(row_vals) + 1):
            cell = ws.cell(row_idx, c)
            cell.font = font_body
            cell.border = thin_border
            
            if c in [1, 2, 7, 8]:
                cell.alignment = Alignment(horizontal='center', vertical='center')
            elif c == 6:
                cell.alignment = Alignment(horizontal='right', vertical='center')
                if isinstance(mcap_val, (int, float)):
                    cell.number_format = '$#,##0.0'
            elif c in [10, 11]:
                cell.alignment = Alignment(horizontal='center', vertical='center')
                cell.font = font_link
            else:
                cell.alignment = Alignment(horizontal='left', vertical='center')
                
            if is_both and c == 8:
                cell.fill = fill_both
                cell.font = font_bold
            elif item['cap_type'] == 'Mega' and c == 7:
                cell.fill = fill_mega
                cell.font = font_bold
            elif is_even:
                cell.fill = fill_alt

    ws.column_dimensions['A'].width = 10
    ws.column_dimensions['B'].width = 18
    ws.column_dimensions['C'].width = 30
    ws.column_dimensions['D'].width = 24
    ws.column_dimensions['E'].width = 32
    ws.column_dimensions['F'].width = 16
    ws.column_dimensions['G'].width = 12
    ws.column_dimensions['H'].width = 26
    ws.column_dimensions['I'].width = 50
    ws.column_dimensions['J'].width = 14
    ws.column_dimensions['K'].width = 14
    ws.auto_filter.ref = ws.dimensions

# 1. Tab: All US Stocks (Master 579)
ws_all = out_wb.create_sheet(title='All 579 US Stocks')
format_sheet(ws_all, 'Master US Stock Universe (579 Tickers)', merged_list)

# 2. Tab: High Conviction Core (194 Overlap)
high_conv = [x for x in merged_list if x['in_both']]
ws_core = out_wb.create_sheet(title='High Conviction Core (194)')
format_sheet(ws_core, 'High Conviction Core - Overlap of Both Watchlists', high_conv)

# 3. Tab: Mega Caps (Top 57)
mega_caps = [x for x in merged_list if x['cap_type'] == 'Mega' or (x['mcap'] and x['mcap'] >= 200)]
ws_mega = out_wb.create_sheet(title='Mega Caps ($200B+)')
format_sheet(ws_mega, 'Mega Cap US Leaders ($200B+ Market Cap)', mega_caps)

# 4. Tab: Sector Summary Dashboard
ws_sum = out_wb.create_sheet(title='Sector Dashboard')
ws_sum.views.sheetView[0].showGridLines = True
ws_sum.append(['Sector', 'Total Stocks', 'High Conviction Core', 'Mega Caps', 'Total Market Cap ($B)', 'Avg Market Cap ($B)'])
for col_idx in range(1, 7):
    c = ws_sum.cell(1, col_idx)
    c.font = font_header
    c.fill = fill_header
    c.alignment = Alignment(horizontal='center' if col_idx > 1 else 'left', vertical='center')
ws_sum.row_dimensions[1].height = 28

sectors_list = sorted(list(set(x['sector'] for x in merged_list)))
row_cur = 2
grand_total_stocks = 0
grand_total_core = 0
grand_total_mega = 0
grand_total_mcap = 0.0

for sec in sectors_list:
    sec_stocks = [x for x in merged_list if x['sector'] == sec]
    s_cnt = len(sec_stocks)
    s_core = len([x for x in sec_stocks if x['in_both']])
    s_mega = len([x for x in sec_stocks if x['cap_type'] == 'Mega'])
    s_mcap = sum(x['mcap'] for x in sec_stocks if x['mcap'] is not None)
    s_avg = (s_mcap / len([x for x in sec_stocks if x['mcap'] is not None])) if any(x['mcap'] for x in sec_stocks) else 0.0
    
    grand_total_stocks += s_cnt
    grand_total_core += s_core
    grand_total_mega += s_mega
    grand_total_mcap += s_mcap
    
    ws_sum.append([sec, s_cnt, s_core, s_mega, s_mcap, s_avg])
    ws_sum.row_dimensions[row_cur].height = 22
    for c in range(1, 7):
        cell = ws_sum.cell(row_cur, c)
        cell.font = font_body
        cell.border = thin_border
        if c == 1:
            cell.alignment = Alignment(horizontal='left', vertical='center')
        elif c in [2, 3, 4]:
            cell.alignment = Alignment(horizontal='center', vertical='center')
        elif c in [5, 6]:
            cell.alignment = Alignment(horizontal='right', vertical='center')
            cell.number_format = '$#,##0.0'
    row_cur += 1

# Total row
ws_sum.append(['Total / Average', grand_total_stocks, grand_total_core, grand_total_mega, grand_total_mcap, grand_total_mcap / grand_total_stocks])
ws_sum.row_dimensions[row_cur].height = 24
for c in range(1, 7):
    cell = ws_sum.cell(row_cur, c)
    cell.fill = fill_subhdr
    cell.font = Font(name='Segoe UI', size=11, bold=True, color='FFFFFF')
    cell.border = thin_border
    if c == 1:
        cell.alignment = Alignment(horizontal='left', vertical='center')
    elif c in [2, 3, 4]:
        cell.alignment = Alignment(horizontal='center', vertical='center')
    elif c in [5, 6]:
        cell.alignment = Alignment(horizontal='right', vertical='center')
        cell.number_format = '$#,##0.0'

ws_sum.column_dimensions['A'].width = 28
ws_sum.column_dimensions['B'].width = 16
ws_sum.column_dimensions['C'].width = 22
ws_sum.column_dimensions['D'].width = 16
ws_sum.column_dimensions['E'].width = 24
ws_sum.column_dimensions['F'].width = 24

# 5. Sector-Specific Tabs
for sec in sectors_list:
    sec_stocks = [x for x in merged_list if x['sector'] == sec]
    tab_title = sec[:30]
    ws_sec = out_wb.create_sheet(title=tab_title)
    format_sheet(ws_sec, f"{sec} Stocks", sec_stocks)

# Remove default empty sheet
out_wb.remove(default_sheet)

# Save Master Excel in both locations
output_excel_path = r'd:\AI Projects\priorities-of-my-life-mytrades\US_Master_Stock_Universe.xlsx'
out_wb.save(output_excel_path)
print(f"Master Excel Saved: {output_excel_path}", flush=True)

dev1_excel_path = ROOT_DIR / 'data' / 'US_Master_Stock_Universe.xlsx'
out_wb.save(dev1_excel_path)
print(f"Dev1 Copy Saved: {dev1_excel_path}", flush=True)

# 8. Generate Ready-to-Use TradingView Watchlists (JSON & Presets)
watchlists_dir = ROOT_DIR / 'data' / 'watchlists'
os.makedirs(watchlists_dir, exist_ok=True)

watchlists_export = {
    "US - High Conviction Core (194)": [x['tv_symbol'] for x in high_conv],
    "US - Mega Caps Top 50": [x['tv_symbol'] for x in mega_caps[:50]],
    "US - Tech Champions (86)": [x['tv_symbol'] for x in merged_list if x['sector'] == 'Information Technology'],
    "US - Financials (54)": [x['tv_symbol'] for x in merged_list if x['sector'] == 'Financials'],
    "US - Health Care (69)": [x['tv_symbol'] for x in merged_list if x['sector'] == 'Health Care'],
    "US - Consumer Disc (65)": [x['tv_symbol'] for x in merged_list if x['sector'] == 'Consumer Discretionary'],
    "US - Industrials (65)": [x['tv_symbol'] for x in merged_list if x['sector'] == 'Industrials'],
    "US - Energy & Utilities (76)": [x['tv_symbol'] for x in merged_list if x['sector'] in ['Energy', 'Utilities']],
    "US - All Master (579)": [x['tv_symbol'] for x in merged_list]
}

export_json_path = os.path.join(watchlists_dir, 'us_watchlists_presets.json')
with open(export_json_path, 'w', encoding='utf-8') as f:
    json.dump(watchlists_export, f, indent=2)

print(f"Watchlists Presets Exported: {export_json_path}", flush=True)
print("Pipeline Completed Successfully!", flush=True)
