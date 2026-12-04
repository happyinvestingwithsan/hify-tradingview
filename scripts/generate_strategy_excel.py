from pathlib import Path
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

def build_workbook():
    wb = openpyxl.Workbook()

    # Sheets setup
    ws_master = wb.active
    ws_master.title = "Master_Strategy_Dashboard"
    ws_must = wb.create_sheet("1_Must_Have_Conditions")
    ws_good = wb.create_sheet("2_Good_To_Have_Conditions")
    ws_watch = wb.create_sheet("3_Watchouts_Red_Flags")

    # Font definitions
    title_font = Font(name="Segoe UI", size=14, bold=True, color="1E293B")
    subtitle_font = Font(name="Segoe UI", size=10, italic=True, color="64748B")
    header_font = Font(name="Segoe UI", size=10, bold=True, color="FFFFFF")
    feedback_header_font = Font(name="Segoe UI", size=10, bold=True, color="FFFFFF")
    cell_font = Font(name="Segoe UI", size=9, color="1E293B")
    bold_cell_font = Font(name="Segoe UI", size=9, bold=True, color="1E293B")
    green_font = Font(name="Segoe UI", size=9, bold=True, color="166534")
    amber_font = Font(name="Segoe UI", size=9, bold=True, color="854D0E")
    red_font = Font(name="Segoe UI", size=9, bold=True, color="991B1B")

    # Fill definitions
    navy_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    feedback_fill = PatternFill(start_color="0F766E", end_color="0F766E", fill_type="solid") # Deep Teal
    question_fill = PatternFill(start_color="0369A1", end_color="0369A1", fill_type="solid") # Deep Sky Blue
    green_tint = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid") # Soft green
    amber_tint = PatternFill(start_color="FEF9C3", end_color="FEF9C3", fill_type="solid") # Soft yellow
    red_tint = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")   # Soft red
    light_gray = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")
    editable_feedback_fill = PatternFill(start_color="F0FDFA", end_color="F0FDFA", fill_type="solid") # Mint white for editing
    editable_question_fill = PatternFill(start_color="F0F9FF", end_color="F0F9FF", fill_type="solid") # Ice blue for editing

    # Borders
    thin_border_side = Side(style="thin", color="CBD5E1")
    grid_border = Border(left=thin_border_side, right=thin_border_side, top=thin_border_side, bottom=thin_border_side)
    thick_bottom = Side(style="medium", color="0F172A")
    header_border = Border(left=thin_border_side, right=thin_border_side, top=thin_border_side, bottom=thick_bottom)

    # Headers
    headers = [
        "Rule ID",
        "Indicator / Parameter Name",
        "Strategy Requirement & Logic",
        "India Data Source",
        "US Data Source",
        "🟢 Green Signal (Buyable / Optimal)",
        "🟡 Amber Signal (Caution / Boundary)",
        "🔴 Red Signal (Strict No-Buy / Red Flag)",
        "Extension Location (TV Extension)",
        "SaN's Feedback",
        "SaN's Question"
    ]

    must_have_data = [
        [
            "M-01",
            "Price vs 200 DMA",
            "Do not buy above 200 DMA. Price must be at or below 200 DMA.",
            "TradingView Scanner API ('close', 'SMA200')",
            "TradingView Scanner API ('close', 'SMA200')",
            "Price <= 200 DMA\n(Discount zone: 0% to -25% below 200 DMA)",
            "0% < Price <= +2% above 200 DMA\n(Retesting/testing breakout line)",
            "Price > +2% above 200 DMA\n(Strictly DO NOT BUY - Overextended)",
            "Drawer Tab 1: '< 200 DMA' filter chip\nDrawer Tab 2: Key Levels Card\nWatchlist: Dist 200D Pill",
            "",
            ""
        ],
        [
            "M-02a",
            "Large Cap Fall from High",
            "Will not buy at top. Large cap stocks must fall 20% to 30% from high.",
            "TV Scanner ('price_52_week_high', 'close') + Nifty 100 universe",
            "TV Scanner ('price_52_week_high', 'close') + Mega/Large Cap (Mcap > $10B)",
            "Drawdown >= 20.0%\n(Fall between 20% and 30% or deeper)",
            "Drawdown 15.0% to 19.9%\n(Approaching accumulation zone)",
            "Drawdown < 15.0%\n(Too near top, shallow correction)",
            "Drawer Tab 1: 'Dip > 20%' filter chip\nDrawer Tab 2: 52W High % Dip Card\nWatchlist: Dip % Pill",
            "",
            ""
        ],
        [
            "M-02b",
            "Mid Cap Fall from High",
            "Will not buy at top. Mid cap stocks must fall 34% to 50% from high.",
            "TV Scanner ('price_52_week_high', 'close') + Nifty Midcap 150 universe",
            "TV Scanner ('price_52_week_high', 'close') + Mid Cap (Mcap $2B - $10B)",
            "Drawdown >= 34.0%\n(Fall between 34% and 50% or deeper)",
            "Drawdown 25.0% to 33.9%\n(Approaching target dip zone)",
            "Drawdown < 25.0%\n(Too near top for Mid Caps)",
            "Drawer Tab 1: 'Cap-wise Dip' toggle\nDrawer Tab 2: 52W High % Dip Card\nWatchlist: Dip % Pill",
            "",
            ""
        ],
        [
            "M-02c",
            "Small Cap Fall from High",
            "Will not buy at top. Small cap stocks must fall 60% to 70% from high.",
            "TV Scanner ('price_52_week_high', 'close') + Nifty Smallcap 250 universe",
            "TV Scanner ('price_52_week_high', 'close') + Small Cap (Mcap < $2B)",
            "Drawdown >= 60.0%\n(Fall between 60% and 70% or deeper)",
            "Drawdown 45.0% to 59.9%\n(Approaching target deep value dip)",
            "Drawdown < 45.0%\n(Not fallen enough for Small Caps)",
            "Drawer Tab 1: 'Cap-wise Dip' toggle\nDrawer Tab 2: 52W High % Dip Card\nWatchlist: Dip % Pill",
            "",
            ""
        ],
        [
            "M-03a",
            "Absolute P/E Ceiling",
            "PE must be less than 70 (PE < 70). Never buy ultra-high multiple momentum stocks.",
            "TV Scanner ('price_earnings_ttm')",
            "TV Scanner ('price_earnings_ttm')",
            "PE > 0 and PE < 50 (India)\nPE > 0 and PE < 35 (US)",
            "50 <= PE < 70 (India)\n35 <= PE < 70 (US)",
            "PE >= 70 OR Loss-making (PE <= 0)",
            "Drawer Tab 1: 'Value P/E' filter chip\nDrawer Tab 2: Valuation Multiples Card\nWatchlist: PE badge",
            "",
            ""
        ],
        [
            "M-03b",
            "P/E vs 5-Yr Median P/E",
            "PE must be below 5-Year Median PE (PE < 5Yr Median PE).",
            "Screener.in historical median PE / HIFY Portal API",
            "TV Financials 5Y Median / SEC Edgar / HIFY US Service",
            "Current PE < 5-Yr Median PE\n(Undervalued relative to company's history)",
            "Current PE within 0% to +10% of 5-Yr Median PE",
            "Current PE > 1.15x 5-Yr Median PE\n(Trading at expensive historical premium)",
            "Drawer Tab 1: 'PE < 5Y Med' filter chip\nDrawer Tab 2: Valuation Multiples Card\nTooltip: Historical Median comparison",
            "",
            ""
        ],
        [
            "M-04",
            "Net Debt to Equity",
            "Net Debt to Equity < 0.25. Low leverage or net cash balance sheet.",
            "TV Scanner ('debt_to_equity_fq', 'net_debt_fq') / Screener Balance Sheet",
            "TV Scanner ('debt_to_equity_fq', 'net_debt_fq', 'free_cash_flow_ttm')",
            "Net D/E <= 0.10 OR Net Cash company (Net Debt <= 0)",
            "0.10 < Net D/E <= 0.25\n(Acceptable moderate leverage)",
            "Net D/E > 0.25\n(Rejected - excessive financial debt)",
            "Drawer Tab 1: 'D/E < 0.25' filter chip\nDrawer Tab 2: Financial Health & Solvency\nWatchlist: Debt pill",
            "",
            ""
        ],
        [
            "M-05",
            "Capital Return: ROCE / ROE",
            "ROCE > 15% for non-financial companies AND ROE > 15% for Banks / NBFCs.",
            "TV Scanner / Screener ('ROCE', 'ROE', Industry Classification)",
            "TV Scanner ('return_on_invested_capital_fq', 'return_on_equity_fq')",
            "ROCE >= 20% (Companies) OR ROE >= 18% (Banks/NBFCs)\n(Superb capital efficiency)",
            "15.0% <= ROCE < 20.0% OR 15.0% <= ROE < 18.0%\n(Meets minimum threshold)",
            "ROCE < 15.0% OR ROE < 15.0%\n(Rejected - wealth destructive capital return)",
            "Drawer Tab 1: 'ROCE > 15%' filter chip\nDrawer Tab 2: Profitability & Quality Card\nWatchlist: Quality pill",
            "",
            ""
        ],
        [
            "M-06",
            "TTM Net Profit Scale",
            "TTM Net Profit > ₹250 Crore per annum (Scale & business longevity filter).",
            "TV Scanner ('net_income_ttm' in ₹) / Screener PAT",
            "TV Scanner ('net_income_ttm' scaled: Mega $1B, Large $500M, Mid $100M, Small $30M)",
            "PAT >= ₹500 Cr (India) / PAT >= $100M (US)\n(High cash generator)",
            "₹250 Cr <= PAT < ₹500 Cr (India) / $30M <= PAT < $100M (US)\n(Meets minimum scale)",
            "PAT < ₹250 Cr (India) / PAT < $30M (US) OR Loss\n(Rejected - small scale or negative earnings)",
            "Drawer Tab 1: 'PAT > ₹250Cr' filter chip\nDrawer Tab 2: Financial Health & Solvency\nWatchlist: PAT indicator",
            "",
            ""
        ],
        [
            "M-07",
            "Public Shareholding",
            "Public Shareholding < 30%. High promoter and institutional conviction.",
            "Screener.in / BSE Shareholding API ('public_holding')",
            "SEC 13F float: Public Float = 100% - (Institutional % + Insider %)",
            "Public Shareholding < 20.0%\n(Exceptional promoter/institutional backing)",
            "20.0% <= Public Shareholding <= 30.0%\n(Healthy float distribution)",
            "Public Shareholding > 30.0%\n(High retail float, prone to distribution / operator runs)",
            "Drawer Tab 1: 'Public < 30%' filter chip\nDrawer Tab 2: Ownership & Moat Card\nWatchlist: Float pill",
            "",
            ""
        ],
        [
            "M-08",
            "Promoter Pledged Percentage",
            "Pledged percentage < 5%. Zero or minimal margin loan encumbrance.",
            "Screener.in ('pledged_percentage')",
            "Form 4 Insider Pledging Disclosures / Margin debt check",
            "Pledged Percentage = 0.0%\n(Completely unencumbered promoters)",
            "0.0% < Pledged Percentage <= 5.0%\n(Low, monitor quarterly)",
            "Pledged Percentage > 5.0%\n(Rejected - high promoter debt & margin call risk)",
            "Drawer Tab 1: 'Pledge < 5%' filter chip\nDrawer Tab 2: Ownership & Moat Card\nWatchlist: Pledge warning",
            "",
            ""
        ],
        [
            "M-09",
            "Sales All-Time High",
            "TTM Sales >= 90% of highest Sales in the last 10 years (No structural revenue decay).",
            "Screener 10-Yr P&L table / TV historical revenue series",
            "TV historical financials / SEC Edgar 10-Yr revenue",
            "TTM Sales >= 98.0% of 10-Yr Peak Sales\n(At or breaking fresh all-time highs)",
            "90.0% <= TTM Sales < 98.0% of 10-Yr Peak\n(Near peak consolidation)",
            "TTM Sales < 90.0% of 10-Yr Peak Sales\n(Rejected - structural business decay)",
            "Drawer Tab 1: 'Sales Peak' filter chip\nDrawer Tab 2: Growth & Scale Card\nWatchlist: ATH Sales badge",
            "",
            ""
        ],
        [
            "M-10",
            "Profit All-Time High OR Asset Growth",
            "TTM Net Profit >= 90% of highest Net Profit in last 10 yr OR satisfy Asset Growth Criteria.",
            "Screener 10-Yr P&L & Balance Sheet / TV historical net income",
            "TV historical net income / SEC Edgar 10-Yr statements",
            "TTM PAT >= 90.0% of 10-Yr Peak PAT OR Tangible Asset Growth Criteria met",
            "80.0% <= TTM PAT < 90.0% of Peak with expanding/stable margins",
            "TTM PAT < 80.0% of 10-Yr Peak AND Asset Growth Criteria failed",
            "Drawer Tab 1: 'PAT Peak / Capex' filter chip\nDrawer Tab 2: Growth & Scale Card\nWatchlist: Peak PAT badge",
            "",
            ""
        ],
        [
            "M-11",
            "Operating Profit Margin (OPM) Trend",
            "OPM should be stable or increasing, not decreasing (Pricing power and moat).",
            "TV Scanner ('operating_margin_ttm', 'operating_margin_fq') / Screener OPM",
            "TV Scanner ('operating_margin_ttm', 'operating_margin_fq')",
            "Latest OPM >= 3-Yr Avg OPM\n(Expanding operating margins / pricing power)",
            "Latest OPM within 0% to -1.5% of 3-Yr Avg\n(Stable margins)",
            "Latest OPM dropped > 1.5% below 3-Yr Avg\n(Margin erosion, cost inflation, losing moat)",
            "Drawer Tab 1: 'OPM Stable/Up' filter chip\nDrawer Tab 2: Profitability & Quality Card\nWatchlist: Margin trend pill",
            "",
            ""
        ]
    ]

    good_to_have_data = [
        [
            "G-01",
            "Deeper Discount Below 200 DMA",
            "More the stock is down from 200 DMA, better the asymmetric opportunity.",
            "TV Scanner ('close', 'SMA200')",
            "TV Scanner ('close', 'SMA200')",
            "Price is -15% to -35% below 200 DMA\n(Deep value asymmetric payoff)",
            "Price is -5% to -15% below 200 DMA\n(Moderate discount)",
            "Price is 0% to -5% below 200 DMA OR > -40% (Extreme breakdown)",
            "Drawer Tab 1: 'Deep Discount' sort/filter\nDrawer Tab 2: Key Technical Levels Card",
            "",
            ""
        ],
        [
            "G-02",
            "P/E < 10-Yr Median P/E",
            "PE < 10Yr median PE (Cyclical multi-year bargain opportunity).",
            "Screener.in historical median PE / HIFY Portal API",
            "TV Financials 10Y Median / SEC Edgar / HIFY US Service",
            "Current PE < 10-Yr Median PE\n(Generational valuation discount)",
            "Current PE within +5% of 10-Yr Median PE",
            "Current PE > 10-Yr Median PE",
            "Drawer Tab 1: 'PE < 10Y Med' filter chip\nDrawer Tab 2: Valuation Multiples Card",
            "",
            ""
        ],
        [
            "G-03",
            "Market Cap to Sales Below Median",
            "Market Cap / Sales (P/S ratio) below 5-Yr / 10-Yr median.",
            "TV Scanner ('price_to_sales_ttm') / Screener P/S",
            "TV Scanner ('price_to_sales_ttm')",
            "Current P/S < 5-Yr Median P/S\n(Top-line undervaluation)",
            "Current P/S within +/- 5% of Median P/S",
            "Current P/S > Median P/S",
            "Drawer Tab 1: 'P/S < Med' filter chip\nDrawer Tab 2: Valuation Multiples Card",
            "",
            ""
        ],
        [
            "G-04",
            "EV / EBITDA Below Median",
            "EV / EBITDA below 5-Yr / 10-Yr median (Capital-structure neutral valuation).",
            "TV Scanner ('enterprise_value_ebitda_ttm')",
            "TV Scanner ('enterprise_value_ebitda_ttm')",
            "Current EV/EBITDA < 5-Yr Median EV/EBITDA",
            "Current EV/EBITDA within +10% of Median",
            "Current EV/EBITDA > Median EV/EBITDA",
            "Drawer Tab 1: 'EV/EBITDA < Med' filter chip\nDrawer Tab 2: Valuation Multiples Card",
            "",
            ""
        ],
        [
            "G-05",
            "1-Yr Price CAGR < 1-Yr Profit Growth",
            "1-Year Stock Price Return < 1-Year Compounded Profit Growth (Valuation coiling).",
            "TV Scanner ('Perf.Y', 'net_income_yoy_growth_ttm')",
            "TV Scanner ('Perf.Y', 'net_income_yoy_growth_ttm')",
            "1-Yr Stock Price % < (1-Yr PAT Growth % - 5.0%)\n(Earnings ran ahead of price)",
            "1-Yr Stock Price % ≈ 1-Yr PAT Growth % (+/- 5%)",
            "1-Yr Stock Price % >> 1-Yr PAT Growth %\n(Price ran ahead of earnings)",
            "Drawer Tab 1: 'Price Lag' filter chip\nDrawer Tab 2: Growth & Scale Card",
            "",
            ""
        ],
        [
            "G-06",
            "3-Yr Price CAGR < 3-Yr Profit Growth",
            "3-Year Stock Price CAGR < 3-Year Compounded Profit Growth (Multi-year PE compression).",
            "TV Scanner ('Perf.3Y') + 3Y Compounded PAT from Screener",
            "TV Scanner ('Perf.3Y') + 3Y Compounded PAT from TV/SEC",
            "3-Yr Price CAGR < (3-Yr PAT CAGR - 3.0%)\n(Persistent multi-year PE re-rating upside)",
            "3-Yr Price CAGR ≈ 3-Yr PAT CAGR (+/- 3%)",
            "3-Yr Price CAGR > 3-Yr PAT CAGR",
            "Drawer Tab 1: '3Y Coiled Spring' filter\nDrawer Tab 2: Growth & Scale Card",
            "",
            ""
        ],
        [
            "G-07a",
            "Asset Growth Criteria: TFA Trend",
            "Fixed assets in increasing trend: Tangible Fixed Assets (TFA) >= 90% of highest TFA in last 10 yrs.",
            "Screener Balance Sheet (Fixed Assets - Intangibles)",
            "TV Balance Sheet (Gross/Net PPE - Intangibles)",
            "TFA >= 90.0% of 10-Yr Peak TFA AND increasing YoY\n(Fresh production capacity coming online)",
            "TFA between 80.0% and 89.9% of 10-Yr Peak TFA",
            "TFA < 80.0% of 10-Yr Peak TFA\n(Stagnant asset base / depreciating capacity)",
            "Drawer Tab 1: 'Capex Expansion' filter\nDrawer Tab 2: Growth & Scale Card",
            "",
            ""
        ],
        [
            "G-07b",
            "TFA Formula Definition",
            "TFA = Fixed Assets - Intangible Assets (Eliminates goodwill / phantom asset distortion).",
            "Screener Balance Sheet items: Fixed Assets, Capital WIP, Intangibles",
            "TV Balance Sheet: Property, Plant & Equipment minus Goodwill & Intangibles",
            "Tangible Asset ratio > 70% of total non-current assets",
            "Tangible Asset ratio 50% to 70%",
            "Tangible Assets < 50% (Heavy goodwill / write-off risk)",
            "Drawer Tab 2: Balance Sheet Breakdown Tooltip",
            "",
            ""
        ],
        [
            "G-08",
            "Price to Book Value Opportunity",
            "Book value multiple: Price to Book (P/B) < 0.4 (Deep asset discount / liquidation buffer).",
            "TV Scanner ('price_book_fq') / Screener P/B",
            "TV Scanner ('price_book_fq')",
            "P/B < 0.40 AND ROCE > 10% AND Net D/E < 0.25\n(Genuine deep-asset bargain)",
            "0.40 <= P/B <= 1.00\n(Moderate book discount)",
            "P/B > 1.00 OR (P/B < 0.40 with negative FCF & losses = Value Trap)",
            "Drawer Tab 1: 'P/B < 0.4' filter chip\nDrawer Tab 2: Valuation Multiples Card",
            "",
            ""
        ]
    ]

    watchout_data = [
        [
            "W-01",
            "Interest Burden / Excessive Borrowing",
            "More interest reducing profit. High borrowing eating into operational profits.",
            "Screener P&L ('Interest', 'Operating Profit') / TV 'interest_coverage_fq'",
            "TV Scanner ('interest_coverage_fq', 'total_debt_fq', 'ebit_interest_expense')",
            "Interest < 10% of EBIT OR Interest Coverage > 8.0x\n(Negligible interest drain)",
            "10% <= Interest <= 25% of EBIT OR Coverage 3.5x to 8.0x\n(Moderate borrowing, manageable)",
            "Interest > 30% of EBIT OR Coverage < 3.0x\n(RED FLAG: High borrowing burden, solvency vulnerability)",
            "Drawer Tab 2: Watchouts Alert Banner\nWatchlist: Warning indicator badge",
            "",
            ""
        ],
        [
            "W-02",
            "Exceptional / Abnormal Income Distortion",
            "Exceptional income - Abnormal profit or loss propping up or depressing reported PAT.",
            "Screener P&L ('Exceptional items', 'Other Income', 'Profit before tax')",
            "TV Financials ('non_operating_income', 'unusual_items_ttm', 'pretax_income')",
            "Other/Exceptional Income < 10% of PBT\n(Pure core operational earnings)",
            "Other Income between 10% and 20% of PBT\n(Moderate, review notes)",
            "|Exceptional Items| > 15% of PBT OR Other Income > 25% of PBT\n(RED FLAG: One-off gains masking core operational weakness)",
            "Drawer Tab 2: Watchouts Alert Banner\nTooltip: Operational vs Other Income split",
            "",
            ""
        ],
        [
            "W-03",
            "Tax Payment Manipulation",
            "Effective tax rate anomalies. Company showing paper profits but paying negligible cash tax.",
            "Screener P&L ('Tax %', 'Cash Flow from Operations - Tax Paid')",
            "TV Financials ('effective_tax_rate_ttm', 'cash_taxes_paid')",
            "Effective Tax Rate 22% to 28% (India standard ~25%)\n(Honest corporate tax compliance)",
            "Effective Tax Rate 15% to 22% (MAT or verified SEZ export unit)",
            "Effective Tax Rate < 15% consistently OR swings wildly into negative\n(RED FLAG: Aggressive accounting, audit/tax dispute risk)",
            "Drawer Tab 2: Watchouts Alert Banner\nTooltip: Effective Tax % vs 25% Benchmark",
            "",
            ""
        ],
        [
            "W-04",
            "Book Value Trap vs True Opportunity",
            "Low P/B is only an opportunity if assets are real, earning positive returns, and not being diluted.",
            "Screener Balance Sheet ('Tangible Net Worth', 'CWIP write-offs', 'Dilution')",
            "TV Financials ('tangible_book_value_fq', 'free_cash_flow_ttm')",
            "P/B < 0.40 WITH Positive FCF, ROCE > 10%, and Debt/Equity < 0.25\n(True liquidation value opportunity)",
            "0.40 <= P/B <= 0.80 with positive profits",
            "P/B < 0.40 BUT Negative FCF, loss-making, or heavy debt\n(RED FLAG: Value Trap / Dying business asset)",
            "Drawer Tab 2: Watchouts Alert Banner\nWatchlist: Value Trap vs True Value tag",
            "",
            ""
        ]
    ]

    def render_sheet(ws, title, subtitle, data_rows):
        # Title block
        ws.cell(row=1, column=1, value=title).font = title_font
        ws.cell(row=2, column=1, value=subtitle).font = subtitle_font
        ws.row_dimensions[1].height = 24
        ws.row_dimensions[2].height = 18

        # Blank row 3
        ws.row_dimensions[3].height = 10

        # Header row 4
        ws.row_dimensions[4].height = 28
        for col_idx, header in enumerate(headers, 1):
            cell = ws.cell(row=4, column=col_idx, value=header)
            cell.font = header_font
            cell.border = header_border
            cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

            if header == "SaN's Feedback":
                cell.fill = feedback_fill
                cell.font = feedback_header_font
            elif header == "SaN's Question":
                cell.fill = question_fill
                cell.font = feedback_header_font
            else:
                cell.fill = navy_fill

        # Data rows
        current_row = 5
        for row_data in data_rows:
            ws.row_dimensions[current_row].height = 56
            for col_idx, val in enumerate(row_data, 1):
                cell = ws.cell(row=current_row, column=col_idx, value=val)
                cell.font = cell_font
                cell.border = grid_border
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

                # Column specific styling
                if col_idx == 1: # Rule ID
                    cell.alignment = Alignment(horizontal="center", vertical="center")
                    cell.font = bold_cell_font
                    cell.fill = light_gray
                elif col_idx == 2: # Indicator Name
                    cell.font = bold_cell_font
                elif col_idx == 6: # Green
                    cell.fill = green_tint
                    cell.font = green_font
                elif col_idx == 7: # Amber
                    cell.fill = amber_tint
                    cell.font = amber_font
                elif col_idx == 8: # Red
                    cell.fill = red_tint
                    cell.font = red_font
                elif col_idx == 10: # SaN's Feedback
                    cell.fill = editable_feedback_fill
                    cell.font = cell_font
                elif col_idx == 11: # SaN's Question
                    cell.fill = editable_question_fill
                    cell.font = cell_font

            current_row += 1

        # Freeze panes below header
        ws.freeze_panes = "C5"

        # Adjust column widths
        col_widths = {
            1: 10,  # Rule ID
            2: 26,  # Indicator Name
            3: 38,  # Strategy Requirement
            4: 28,  # India Source
            5: 28,  # US Source
            6: 34,  # Green
            7: 32,  # Amber
            8: 34,  # Red
            9: 30,  # Extension Location
            10: 36, # SaN's Feedback
            11: 36  # SaN's Question
        }
        for col_idx, width in col_widths.items():
            col_letter = get_column_letter(col_idx)
            ws.column_dimensions[col_letter].width = width

    # Populate Sheet 1, 2, 3
    render_sheet(
        ws_must,
        "HIFY Nexus Pro — Must-Have Fundamental Conditions",
        "Mandatory screening filters. A stock must satisfy all must-have rules to qualify for buying.",
        must_have_data
    )

    render_sheet(
        ws_good,
        "HIFY Nexus Pro — Good-to-Have Fundamental Conditions",
        "Secondary edge criteria. Boosts conviction score, asymmetric upside, and margin of safety.",
        good_to_have_data
    )

    render_sheet(
        ws_watch,
        "HIFY Nexus Pro — Watchout Conditions & Red Flags",
        "Negative screening & manipulation traps. Any red flag triggers an amber/red warning banner.",
        watchout_data
    )

    # Master Dashboard / Overview Sheet
    ws_master.views.sheetView[0].showGridLines = True
    ws_master.row_dimensions[1].height = 30
    ws_master.row_dimensions[2].height = 20
    ws_master.cell(row=1, column=1, value="HIFY Nexus Pro — Fundamental Strategy Master Control").font = title_font
    ws_master.cell(row=2, column=1, value="TradingView Browser Extension (India NSE/BSE & US Markets) | Collaboration Master").font = subtitle_font

    summary_headers = ["Category", "Total Rules", "Purpose / Rule Trigger", "Extension UI Surface", "Interactive Tab Link"]
    ws_master.row_dimensions[4].height = 26
    for c_idx, h in enumerate(summary_headers, 1):
        cell = ws_master.cell(row=4, column=c_idx, value=h)
        cell.font = header_font
        cell.fill = navy_fill
        cell.border = header_border
        cell.alignment = Alignment(horizontal="center", vertical="center")

    summary_rows = [
        [
            "1. Must-Have Conditions",
            "11 Rules (13 sub-items)",
            "Strict entry gate. Zero-tolerance filters (200 DMA, Cap Fall, PE < 70 & Med, D/E < 0.25, ROCE > 15%, PAT > 250Cr, Public < 30%, Pledge < 5%, Sales ATH, PAT ATH, OPM stable).",
            "Drawer Tab 1: Slicer Chips\nDrawer Tab 2: Traffic Light Scorecard\nWatchlist: Pass/Fail Star Pill",
            "Go to sheet: '1_Must_Have_Conditions'"
        ],
        [
            "2. Good-to-Have Criteria",
            "8 Rules (9 sub-items)",
            "High conviction asymmetric boosters (Deep 200 DMA drop, 10Y Med PE, P/S < Med, EV/EBITDA < Med, 1Y/3Y Price < PAT CAGR, Tangible Asset Capex growth, P/B < 0.4).",
            "Drawer Tab 1: Secondary Filter Chips\nDrawer Tab 2: Edge Scorecard\nWatchlist: Value Booster Badges",
            "Go to sheet: '2_Good_To_Have_Conditions'"
        ],
        [
            "3. Watchout Red Flags",
            "4 Core Audits",
            "Accounting manipulation & debt traps (Interest burden > 30% EBIT, Exceptional income distortion > 15%, Cash tax rate manipulation < 15%, P/B Value Traps).",
            "Drawer Tab 2: Watchouts Alert Banner\nWatchlist: Red Flag Warning Badge\nTooltip: Deep Forensic Audit",
            "Go to sheet: '3_Watchouts_Red_Flags'"
        ]
    ]

    for r_idx, s_data in enumerate(summary_rows, 5):
        ws_master.row_dimensions[r_idx].height = 60
        for c_idx, val in enumerate(s_data, 1):
            cell = ws_master.cell(row=r_idx, column=c_idx, value=val)
            cell.font = bold_cell_font if c_idx == 1 else cell_font
            cell.border = grid_border
            cell.alignment = Alignment(horizontal="center" if c_idx in [1, 2, 5] else "left", vertical="center", wrap_text=True)
            if c_idx == 1:
                cell.fill = light_gray
            elif c_idx == 5:
                cell.font = Font(name="Segoe UI", size=9, bold=True, color="0369A1", underline="single")

    # How to use collaboration guide
    guide_row = 9
    ws_master.cell(row=guide_row, column=1, value="How to Use This Collaboration Workbook:").font = Font(name="Segoe UI", size=11, bold=True, color="0F172A")
    instructions = [
        "1. Open any of the 3 tabs below (1_Must_Have_Conditions, 2_Good_To_Have_Conditions, 3_Watchouts_Red_Flags).",
        "2. Review the Strategy Requirement, Data Sources (India vs US), and Green / Amber / Red thresholds.",
        "3. Type your comments, revisions, or alternate threshold values directly into column J ('SaN's Feedback').",
        "4. Type any questions, edge cases, or implementation doubts into column K ('SaN's Question').",
        "5. Save the Excel file. Antigravity will read your inputs and update the TradingView extension code accordingly!"
    ]
    for i, inst in enumerate(instructions):
        r = guide_row + 1 + i
        ws_master.row_dimensions[r].height = 20
        cell = ws_master.cell(row=r, column=1, value=inst)
        cell.font = Font(name="Segoe UI", size=9.5, color="334155")

    master_col_widths = {
        1: 28,
        2: 18,
        3: 50,
        4: 38,
        5: 32
    }
    for col_idx, width in master_col_widths.items():
        col_letter = get_column_letter(col_idx)
        ws_master.column_dimensions[col_letter].width = width

    # Save to workspace
    output_path = Path(__file__).resolve().parent / ".." / "docs" / "HIFY_Fundamental_Strategy_Filters.xlsx"
    wb.save(output_path)
    print(f"Successfully generated Excel workbook at: {output_path}")

if __name__ == "__main__":
    build_workbook()
