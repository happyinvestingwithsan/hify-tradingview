// ==UserScript==
// @name         TradingView Unlimited Watchlists (HIFY Nexus)
// @namespace    https://happy-investing.in/
// @version      3.0.0
// @description  Instant symbol switching + Arrow key navigation + Auto-Close Upgrade Popups + HIFY Indicator Suite Integration.
// @author       HIFY Nexus
// @match        https://*.tradingview.com/chart/*
// @match        https://tradingview.com/chart/*
// @match        https://in.tradingview.com/chart/*
// @grant        GM_setValue
// @grant        GM_getValue
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';
    const HIFY_PINE_SCRIPT = "//@version=6\nindicator(title=\"HIFY Indicator\", shorttitle=\"HIFY\", overlay=true)\n\n// ==========================================\n// STRATEGY MASTER TOGGLES (All FALSE by default)\n// ==========================================\nshowEnv        = input.bool(false, \"Envelope\", inline=\"Master\", group=\"ACTIVATE STRATEGIES\")\nshowSMA_Master = input.bool(false, \"SMA\",      inline=\"Master\", group=\"ACTIVATE STRATEGIES\")\nshow52WHL      = input.bool(false, \"52 WHL\",   inline=\"Master\", group=\"ACTIVATE STRATEGIES\")\nshow20Rally    = input.bool(false, \"20% Rally\",inline=\"Master\", group=\"ACTIVATE STRATEGIES\")\n\n// ==========================================\n// 1. ENVELOPE SETTINGS\n// ==========================================\nenvLen      = input.int(200, \"Length\", minval=1, group=\"1. Envelope Settings\")\nenvPercent  = input.float(14.0, \"Percent\", group=\"1. Envelope Settings\")\nenvSrc      = input.source(close, \"Source\", group=\"1. Envelope Settings\")\n\nenvBasis = ta.sma(envSrc, envLen)\nenvUpper = envBasis * (1 + (envPercent / 100))\nenvLower = envBasis * (1 - (envPercent / 100))\n\nplot(showEnv ? envBasis : na, \"Basis\", color=#FF6D00)\nu = plot(showEnv ? envUpper : na, \"Upper\", color=#2962FF)\nl = plot(showEnv ? envLower : na, \"Lower\", color=#2962FF)\nfill(u, l, color=showEnv ? color.rgb(33, 150, 243, 95) : na, title=\"Envelope Background\")\n\nvar int envState = 0 \nenvBuyTrigger  = ta.crossunder(close, envLower)\nenvSellTrigger = ta.crossover(close, envUpper)\n\nbool actualEnvBuy  = showEnv and envBuyTrigger and (envState == 0 or envState == 2)\nbool actualEnvSell = showEnv and envSellTrigger and envState == 1\n\nif actualEnvBuy\n    envState := 1\nif actualEnvSell\n    envState := 2\n\nplotshape(actualEnvBuy,  title=\"Env Buy\",  text=\"ENV BUY\",  style=shape.triangleup,   location=location.belowbar, color=color.green, size=size.small)\nplotshape(actualEnvSell, title=\"Env Sell\", text=\"ENV SELL\", style=shape.triangledown, location=location.abovebar, color=color.red,   size=size.small)\n\n// ==========================================\n// 2. SMA SETTINGS\n// ==========================================\nlen1   = input.int(20, \"SMA 1 Length\", minval=1, group=\"2. SMA Settings\")\nlen2   = input.int(50, \"SMA 2 Length\", minval=1, group=\"2. SMA Settings\")\nlen3   = input.int(200, \"SMA 3 Length\", minval=1, group=\"2. SMA Settings\")\nsmaSrc = input.source(close, \"SMA Source\", group=\"2. SMA Settings\")\n\nSMA20  = ta.sma(smaSrc, len1)\nSMA50  = ta.sma(smaSrc, len2)\nSMA200 = ta.sma(smaSrc, len3)\n\nplot(showSMA_Master ? SMA20  : na, \"SMA 1\", color=color.blue,  linewidth=2)\nplot(showSMA_Master ? SMA50  : na, \"SMA 2\", color=color.green, linewidth=2)\nplot(showSMA_Master ? SMA200 : na, \"SMA 3\", color=color.red,   linewidth=2)\n\nvar int smaState = 0\nsmaBuyCond  = close < SMA20 and SMA20 < SMA50 and SMA50 < SMA200\nsmaSellCond = close > SMA20 and SMA20 > SMA50 and SMA50 > SMA200\n\nbool triggerSmaBuy  = showSMA_Master and smaBuyCond and smaState != 1\nbool triggerSmaSell = showSMA_Master and smaSellCond and smaState != 2\n\nif triggerSmaBuy\n    smaState := 1\nif triggerSmaSell\n    smaState := 2\n\nplotshape(triggerSmaBuy,  title=\"SMA Buy\",  text=\"SMA BUY\",  style=shape.triangleup,   location=location.belowbar, color=color.green, size=size.small)\nplotshape(triggerSmaSell, title=\"SMA Sell\", text=\"SMA SELL\", style=shape.triangledown, location=location.abovebar, color=color.red,   size=size.small)\n\n// ==========================================\n// 3. 52 WHL SETTINGS\n// ==========================================\nhigh52  = ta.highest(high, 252)\nlow52   = ta.lowest(low, 252)\nbasis52 = math.avg(high52, low52)\n\nplot(show52WHL ? basis52 : na, '52W Basis', color=color.new(#FF6D00, 0))\nplot(show52WHL ? high52  : na, '52W High',  linewidth=2, color=color.new(#FF0000, 0))\nplot(show52WHL ? low52   : na, '52W Low',   linewidth=2, color=color.new(#008000, 0))\n\n// ==========================================\n// 4. 20% RALLY (V20) SETTINGS\n// ==========================================\nmovementThreshold = input.float(20.0, \"Rally %\", group=\"4. 20% Rally Settings\")\nshowLowestPrice   = input.bool(false, \"Show Buy Price\", group=\"4. 20% Rally Settings\")\nshowHighestPrice  = input.bool(false, \"Show Sell Price\", group=\"4. 20% Rally Settings\")\n\nisGreenCandle = close > open\nvar float lowestPrice = na, var float highestPrice = na\nvar int lowestPriceIndex = na, var int highestPriceIndex = na\nvar float lastMovementPercent = na\n\n// Only perform tracking and label creation if the strategy is enabled\nif show20Rally\n    if not isGreenCandle\n        if not na(highestPriceIndex) and not na(lowestPriceIndex) and lastMovementPercent >= movementThreshold\n            label.new(highestPriceIndex, high[1] + (high[1] * 0.02), text=str.tostring(lastMovementPercent, \"#.##\") + \"%\", style=label.style_label_down, color=color.black, textcolor=color.white)\n            if showHighestPrice\n                label.new(highestPriceIndex, highestPrice, text=\"Sell: \" + str.tostring(highestPrice, \"#.##\"), style=label.style_label_left, color=color.red, textcolor=color.white)\n            if showLowestPrice\n                label.new(lowestPriceIndex, lowestPrice, text=\"Buy: \" + str.tostring(lowestPrice, \"#.##\"), style=label.style_label_left, color=color.blue, textcolor=color.white)\n        // Reset tracking\n        lowestPrice := na, highestPrice := na, lowestPriceIndex := na, highestPriceIndex := na, lastMovementPercent := na\n\n    if isGreenCandle\n        lowestPrice := na(lowestPrice) ? low : math.min(lowestPrice, low)\n        highestPrice := na(highestPrice) ? high : math.max(highestPrice, high)\n        lowestPriceIndex := (low == lowestPrice) ? bar_index : lowestPriceIndex\n        highestPriceIndex := (high == highestPrice) ? bar_index : highestPriceIndex\n        if not na(lowestPrice) and not na(highestPrice)\n            lastMovementPercent := ((highestPrice - lowestPrice) / lowestPrice) * 100\nelse\n    // Force reset if the toggle is turned off to clear data\n    lowestPrice := na, highestPrice := na, lowestPriceIndex := na, highestPriceIndex := na, lastMovementPercent := na\n\nv20Valid = show20Rally and isGreenCandle and lastMovementPercent >= movementThreshold\nbgcolor(v20Valid ? color.new(color.green, 85) : na)\nplotshape(v20Valid, title=\"20% Movement\", location=location.abovebar, color=color.green, style=shape.triangledown)\n\n\n// =========================================================================\n// =========================================================================\n// FUNDAMENTALS DASHBOARD (The \"Kai\" Engine & \"Howard\" Interface)\n// =========================================================================\n// =========================================================================\n\n// =========================================================================\n// 1. INPUTS & SETTINGS\n// =========================================================================\ngrp_style = \"Table Styling\"\ntable_pos = input.string(\"Top Right\", \"Table Position\", options=[\"Top Right\", \"Bottom Right\", \"Top Left\", \"Bottom Left\"], group=grp_style)\nformat_type = input.string(\"Crores (Cr)\", \"Number Format\", options=[\"Auto (B/M)\", \"Crores (Cr)\"], tooltip=\"Choose 'Crores' if you want the exact formatting from your example for Indian markets.\", group=grp_style)\n\n// Colors matching the dark theme of the image\ncol_bg = #1e222d\ncol_text = color.white\ncol_green = #00E676\ncol_red = #FF5252\ncol_orange = #FF9800\ncol_border = color.new(color.gray, 70)\n\n// =========================================================================\n// 2. FETCH FUNDAMENTAL DATA\n// =========================================================================\n// We use \"FY\" for annual reports. ignore_invalid_symbol prevents errors on forex/crypto\nf_eps = request.financial(syminfo.tickerid, \"EARNINGS_PER_SHARE\", \"FY\", ignore_invalid_symbol=true)\nf_rev = request.financial(syminfo.tickerid, \"TOTAL_REVENUE\", \"FY\", ignore_invalid_symbol=true)\nf_net = request.financial(syminfo.tickerid, \"NET_INCOME\", \"FY\", ignore_invalid_symbol=true)\n\n// Current valuation metrics\nf_tso = request.financial(syminfo.tickerid, \"TOTAL_SHARES_OUTSTANDING\", \"FQ\", ignore_invalid_symbol=true)\nf_eps_ttm = request.financial(syminfo.tickerid, \"EARNINGS_PER_SHARE\", \"TTM\", ignore_invalid_symbol=true)\n\n// =========================================================================\n// 3. HISTORICAL DATA TRACKING (The \"Kai\" Engine)\n// =========================================================================\n// We need 6 slots to calculate YoY growth for the 5th year\nvar float[] eps_arr = array.new_float(6, na)\nvar float[] rev_arr = array.new_float(6, na)\nvar float[] net_arr = array.new_float(6, na)\nvar int[] time_arr  = array.new_int(6, na)\n\n// Every time a new annual revenue figure drops, we shift our history array\nnew_report = ta.change(f_rev) != 0\nif new_report or (bar_index == 0 and not na(f_rev))\n    array.unshift(eps_arr, f_eps)\n    array.pop(eps_arr)\n    \n    array.unshift(rev_arr, f_rev)\n    array.pop(rev_arr)\n    \n    array.unshift(net_arr, f_net)\n    array.pop(net_arr)\n    \n    // TradingView often timestamps the report at publication.\n    // We subtract approx 2 months to align the display closer to the Fiscal Year End (like Dec-23).\n    approx_fy_time = time - (60 * 24 * 60 * 60 * 1000)\n    array.unshift(time_arr, approx_fy_time)\n    array.pop(time_arr)\n\n// =========================================================================\n// 4. HELPER FUNCTIONS\n// =========================================================================\n// Calculate YoY Percentage\ncalc_yoy(curr, prev) =>\n    (not na(curr) and not na(prev) and prev != 0) ? ((curr - prev) / math.abs(prev)) * 100 : na\n\n// Format large numbers cleanly\nformat_num(val, fmt) =>\n    if na(val)\n        \"-\"\n    else if fmt == \"Crores (Cr)\"\n        str.tostring(val / 10000000, \"#,###.#\") // Divides by 10 million for Crores\n    else\n        // Auto standard formatting\n        if val >= 1000000000\n            str.tostring(val / 1000000000, \"#,###.#\") + \" B\"\n        else if val >= 1000000\n            str.tostring(val / 1000000, \"#,###.#\") + \" M\"\n        else\n            str.tostring(val, \"#,###.#\")\n\n// Determine position\nget_pos(pos_str) =>\n    pos_str == \"Top Right\" ? position.top_right :\n     pos_str == \"Bottom Right\" ? position.bottom_right :\n     pos_str == \"Top Left\" ? position.top_left : position.bottom_left\n\n// =========================================================================\n// 5. DRAWING THE TABLE (The \"Howard\" Interface)\n// =========================================================================\nvar table tb = table.new(get_pos(table_pos), 8, 6, bgcolor=col_bg, border_width=1, border_color=col_border, frame_color=col_border, frame_width=1)\n\nif barstate.islast\n    // Header Row\n    table.cell(tb, 0, 0, \"Date\", text_color=col_text, text_halign=text.align_left)\n    table.cell(tb, 1, 0, \"EPS\", text_color=col_text, text_halign=text.align_right)\n    table.cell(tb, 2, 0, \"YoY\", text_color=col_text, text_halign=text.align_right)\n    table.cell(tb, 3, 0, \"Sales\", text_color=col_text, text_halign=text.align_right)\n    table.cell(tb, 4, 0, \"YoY\", text_color=col_text, text_halign=text.align_right)\n    table.cell(tb, 5, 0, \"Net Profit\", text_color=col_text, text_halign=text.align_right)\n    table.cell(tb, 6, 0, \"YoY\", text_color=col_text, text_halign=text.align_right)\n    table.cell(tb, 7, 0, syminfo.description, text_color=col_green, text_halign=text.align_left) // Company Name\n\n    // Populate the 5 data rows\n    for i = 0 to 4\n        row = i + 1\n        \n        // Data extraction\n        c_eps = array.get(eps_arr, i)\n        p_eps = array.get(eps_arr, i + 1)\n        eps_yoy = calc_yoy(c_eps, p_eps)\n        \n        c_rev = array.get(rev_arr, i)\n        p_rev = array.get(rev_arr, i + 1)\n        rev_yoy = calc_yoy(c_rev, p_rev)\n        \n        c_net = array.get(net_arr, i)\n        p_net = array.get(net_arr, i + 1)\n        net_yoy = calc_yoy(c_net, p_net)\n        \n        c_time = array.get(time_arr, i)\n\n        // Text Formatting\n        date_str = not na(c_time) ? str.format(\"{0,date,MMM-yy}\", c_time) : \"-\"\n        \n        eps_str = not na(c_eps) ? str.tostring(c_eps, \"#.##\") : \"-\"\n        rev_str = format_num(c_rev, format_type)\n        net_str = format_num(c_net, format_type)\n\n        eps_yoy_str = not na(eps_yoy) ? (eps_yoy > 0 ? \"+\" : \"\") + str.tostring(eps_yoy, \"#\") + \"%\" : \"-\"\n        rev_yoy_str = not na(rev_yoy) ? (rev_yoy > 0 ? \"+\" : \"\") + str.tostring(rev_yoy, \"#\") + \"%\" : \"-\"\n        net_yoy_str = not na(net_yoy) ? (net_yoy > 0 ? \"+\" : \"\") + str.tostring(net_yoy, \"#\") + \"%\" : \"-\"\n\n        // Cell Population\n        table.cell(tb, 0, row, date_str, text_color=col_text, text_halign=text.align_left)\n        table.cell(tb, 1, row, eps_str, text_color=col_text, text_halign=text.align_right)\n        \n        table.cell(tb, 2, row, eps_yoy_str, text_color=na(eps_yoy) ? col_text : (eps_yoy > 0 ? col_green : col_red), text_halign=text.align_right)\n        \n        table.cell(tb, 3, row, rev_str, text_color=col_text, text_halign=text.align_right)\n        \n        table.cell(tb, 4, row, rev_yoy_str, text_color=na(rev_yoy) ? col_text : (rev_yoy > 0 ? col_green : col_red), text_halign=text.align_right)\n        \n        table.cell(tb, 5, row, net_str, text_color=col_text, text_halign=text.align_right)\n        \n        table.cell(tb, 6, row, net_yoy_str, text_color=na(net_yoy) ? col_text : (net_yoy > 0 ? col_green : col_red), text_halign=text.align_right)\n\n    // ==========================================\n    // Right-Column Metrics (Valuation & Info)\n    // ==========================================\n    mcap_val = close * f_tso\n    pe_val = close / f_eps_ttm\n\n    // MCap\n    mcap_display = \"MCap: \" + format_num(mcap_val, format_type) + (format_type == \"Crores (Cr)\" ? \" Cr\" : \"\")\n    table.cell(tb, 7, 1, mcap_display, text_color=col_text, text_halign=text.align_left)\n\n    // P/E and Status Dot\n    pe_color = na(pe_val) ? col_text : (pe_val < 0 ? col_red : (pe_val <= 50 ? col_green : col_orange))\n    pe_dot = na(pe_val) ? \"\" : (pe_val < 0 ? \"\ud83d\udd34\" : (pe_val <= 50 ? \"\ud83d\udfe2\" : \"\ud83d\udfe0\"))\n    pe_display = \"P/E: \" + (not na(pe_val) ? str.tostring(pe_val, \"#.#\") : \"-\") + \" --> \" + pe_dot\n    table.cell(tb, 7, 2, pe_display, text_color=pe_color, text_halign=text.align_left)\n\n    // P/E Legend\n    table.cell(tb, 7, 3, \"\ud83d\udd34 < 0, \ud83d\udfe2 0 - 50, \ud83d\udfe0 > 50\", text_color=col_text, text_halign=text.align_left)\n\n    // Industry & Sector\n    table.cell(tb, 7, 4, \"Industry: \" + syminfo.industry, text_color=col_text, text_halign=text.align_left)\n    table.cell(tb, 7, 5, \"Sector: \" + syminfo.sector, text_color=col_text, text_halign=text.align_left)\n";


    // =========================================================================
    // 1. CONFIGURED WATCHLISTS (Extracted from your master data)
    // =========================================================================
    const CODE_WATCHLISTS = {
        "Flagship 40 (F40)": [
            "NSE:BAJAJ-AUTO", "NSE:MARUTI", "NSE:AXISBANK", "NSE:HDFCBANK", "NSE:ICICIBANK",
            "NSE:KOTAKBANK", "NSE:SBIN", "NSE:LT", "NSE:RELIANCE", "NSE:TITAN",
            "NSE:HINDUNILVR", "NSE:ITC", "NSE:NESTLEIND", "NSE:PIDILITIND", "NSE:HCLTECH",
            "NSE:INFY", "NSE:TCS", "NSE:BAJAJFINSV", "NSE:BAJAJHLDNG", "NSE:BAJFINANCE",
            "NSE:HDFCAMC", "NSE:HDFCLIFE", "NSE:ASIANPAINT", "NSE:HAVELLS", "NSE:PAGEIND",
            "NSE:VOLTAS", "NSE:COLPAL", "NSE:DABUR", "NSE:MARICO", "NSE:PGHH",
            "NSE:ICICIGI", "NSE:NAM-INDIA", "NSE:ICICIPRULI", "NSE:BERGEPAINT", "NSE:ABBOTINDIA",
            "NSE:GLAXO", "NSE:BATAINDIA", "NSE:GILLETTE", "NSE:PFIZER", "NSE:SANOFI"
        ],
        "Emerging 40 (E40)": [
            "NSE:EICHERMOT", "NSE:HYUNDAI", "NSE:M&M", "NSE:VBL", "NSE:ULTRACEMCO",
            "NSE:DMART", "NSE:GODREJCP", "NSE:BSE", "NSE:JIOFIN", "NSE:ADANIPORTS",
            "NSE:CIPLA", "NSE:BOSCHLTD", "NSE:MRF", "NSE:UNITDSPR", "NSE:RADICO",
            "NSE:UBL", "NSE:BLUESTARCO", "NSE:DIXON", "NSE:BAJAJHFL", "NSE:MCX",
            "NSE:APOLLOHOSP", "NSE:FORTIS", "NSE:INDHOTEL", "NSE:ITCHOTELS", "NSE:JSWINFRA",
            "NSE:ACC", "NSE:AWL", "NSE:HONAUT", "NSE:KAJARIACER", "NSE:RELAXO",
            "NSE:CDSL", "NSE:ANGELONE", "NSE:CAMS", "NSE:MEDANTA", "NSE:QUESS",
            "NSE:TEAMLEASE", "NSE:ASTRAZEN", "NSE:ERIS", "NSE:LALPATHLAB", "NSE:TATAMOTORS"
        ],
        "S200 - Large Cap": [
            "NSE:TCS", "NSE:LICI", "NSE:HINDUNILVR", "NSE:INFY", "NSE:SUNPHARMA",
            "NSE:MARUTI", "NSE:ITC", "NSE:HCLTECH", "NSE:BEL", "NSE:HAL",
            "NSE:COALINDIA", "NSE:NESTLEIND", "NSE:DMART", "NSE:ASIANPAINT", "NSE:WIPRO",
            "NSE:EICHERMOT", "NSE:SBILIFE", "NSE:VBL", "NSE:DIVISLAB", "NSE:BSE",
            "NSE:SOLARINDS", "NSE:ICICIAMC", "NSE:POWERINDIA", "NSE:HYUNDAI", "NSE:PIDILITIND",
            "NSE:CUMMINSIND", "NSE:ABB", "NSE:POLYCAB", "NSE:TECHM", "NSE:CGPOWER",
            "NSE:SIEMENS", "NSE:BRITANNIA", "NSE:ENRIN", "NSE:GVT&D", "NSE:GROWW",
            "NSE:LTM", "NSE:HDFCAMC", "NSE:CIPLA", "NSE:DRREDDY", "NSE:BAJAJ-AUTO",
            "NSE:AXISBANK", "NSE:HDFCBANK", "NSE:ICICIBANK", "NSE:KOTAKBANK", "NSE:SBIN",
            "NSE:LT", "NSE:RELIANCE", "NSE:TITAN", "NSE:BAJAJFINSV", "NSE:BAJFINANCE",
            "NSE:HDFCLIFE", "NSE:ICICIGI", "NSE:TATAMOTORS", "NSE:TRENT", "NSE:NTPC",
            "NSE:ONGC", "NSE:POWERGRID", "NSE:ADANIENT"
        ],
        "S200 - Mid Cap": [
            "NSE:BOSCHLTD", "NSE:MARICO", "NSE:LUPIN", "NSE:LGEINDIA", "NSE:MAZDOCK",
            "NSE:HEROMOTOCO", "NSE:INDHOTEL", "NSE:UNITDSPR", "NSE:ICICIGI", "NSE:WAAREEENER",
            "NSE:MCX", "NSE:AUROPHARMA", "NSE:OFSS", "NSE:PERSISTENT", "NSE:DABUR",
            "NSE:NMDC", "NSE:HAVELLS", "NSE:NATIONALUM", "NSE:SUZLON", "NSE:DIXON",
            "NSE:TATAELXSI", "NSE:JSWENERGY", "NSE:PREMIERENE", "NSE:COCHINSHIP", "NSE:MAXHEALTH",
            "NSE:COLPAL", "NSE:OIL", "NSE:BHARATFORG", "NSE:MPHASIS", "NSE:COROMANDEL",
            "NSE:KPITTECH", "NSE:TORNTPOWER", "NSE:COFORGE", "NSE:HUDCO", "NSE:TATAPOWER",
            "NSE:ASHOKLEY", "NSE:ALKEM", "NSE:BDL", "NSE:MUTHOOTFIN", "NSE:POLICYBZR",
            "NSE:PAGEIND", "NSE:SUPREMEIND", "NSE:PETRONET", "NSE:GLENMARK", "NSE:KAYNES",
            "NSE:BIOCON", "NSE:PRESTIGE", "NSE:FORTIS", "NSE:VOLTAS", "NSE:UBL",
            "NSE:HINDZINC", "NSE:TORNTPHARM", "NSE:JIOFIN", "NSE:BLUESTARCO", "NSE:FEDERALBNK",
            "NSE:ESCORTS", "NSE:APOLLOHOSP", "NSE:APOLLOTYRE", "NSE:IPCALAB", "NSE:BATAINDIA",
            "NSE:RADICO", "NSE:DEEPAKNTR", "NSE:ASTRAL", "NSE:GODREJPROP", "NSE:OBEROIRLTY",
            "NSE:PHOENIXLTD", "NSE:MOTILALOFS", "NSE:ABCAPITAL", "NSE:IDFCFIRSTB", "NSE:AUBANK",
            "NSE:MANAPPURAM", "NSE:CHOLAFIN", "NSE:SHRIRAMFIN", "NSE:LICHSGFIN", "NSE:CANFINHOME",
            "NSE:POONAWALLA", "NSE:CREDITACC", "NSE:PNBHOUSING", "NSE:BANDHANBNK", "NSE:BANKBARODA",
            "NSE:PNB", "NSE:CANBK", "NSE:UNIONBANK"
        ]
    };

    const STORAGE_KEY = "hify_tv_watchlists_v1";
    const ACTIVE_KEY = "hify_tv_active_watchlist_v1";

    let switchDebounceTimer = null;
    let watchlists = {};
    let activeName = "";

    function getStoredWatchlists() {
        let stored = null;
        try {
            stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
        } catch (e) {
            console.error("[HIFY TV] Error reading storage:", e);
        }

        if (!stored || Object.keys(stored).length === 0) {
            saveWatchlists(CODE_WATCHLISTS);
            return JSON.parse(JSON.stringify(CODE_WATCHLISTS));
        }

        let modified = false;
        for (const [name, list] of Object.entries(CODE_WATCHLISTS)) {
            if (!stored[name]) {
                stored[name] = list;
                modified = true;
            }
        }
        if (modified) saveWatchlists(stored);
        return stored;
    }

    function saveWatchlists(data) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            console.error("[HIFY TV] Error saving storage:", e);
        }
    }

    function getActiveWatchlistName(lists) {
        let active = localStorage.getItem(ACTIVE_KEY);
        if (!active || !lists[active]) {
            active = Object.keys(lists)[0] || "Flagship 40 (F40)";
        }
        return active;
    }

    function setActiveWatchlistName(name) {
        localStorage.setItem(ACTIVE_KEY, name);
    }

    // =========================================================================
    // 2. ULTRA-FAST INSTANT SWITCHING (ZERO FLICKER, NO PAGE RELOAD)
    // =========================================================================
    function setNativeInputValue(element, value) {
        const prototype = Object.getPrototypeOf(element);
        const prototypeValueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
        if (prototypeValueSetter) {
            prototypeValueSetter.call(element, value);
        } else {
            element.value = value;
        }
    }

    function switchSymbolInstant(rawSymbol) {
        const symbol = rawSymbol.trim();
        if (!symbol) return;

        updateActiveSymbolHighlight(symbol);

        // Hide search popup visually so there is ZERO screen flicker
        document.body.classList.add('hify-switching');

        const searchBtn = document.querySelector('#header-toolbar-symbol-search') ||
                          document.querySelector('[data-name="header-toolbar-symbol-search"]') ||
                          document.querySelector('[data-name="legend-series-item"]') ||
                          document.querySelector('[class*="symbolSearch-"]') ||
                          document.querySelector('button[aria-label*="Symbol"]');

        if (!searchBtn) {
            document.body.classList.remove('hify-switching');
            return;
        }

        searchBtn.click();

        // High frequency check every 10ms for instant input response
        let attempts = 0;
        const maxAttempts = 35; // 350ms timeout
        const timer = setInterval(() => {
            attempts++;
            const searchInput = document.querySelector('input[data-role="search"]') ||
                                document.querySelector('input[class*="search-"]') ||
                                document.querySelector('input[placeholder*="Search"]') ||
                                document.querySelector('div[data-name="symbol-search-dialog"] input');

            if (searchInput) {
                clearInterval(timer);

                // Set value via React setter
                setNativeInputValue(searchInput, symbol);
                searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                searchInput.dispatchEvent(new Event('change', { bubbles: true }));

                setTimeout(() => {
                    // Fire Enter key
                    searchInput.dispatchEvent(new KeyboardEvent('keydown', {
                        key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true
                    }));
                    searchInput.dispatchEvent(new KeyboardEvent('keyup', {
                        key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true
                    }));

                    // Extra safety: Click the first item if still open
                    setTimeout(() => {
                        const firstItem = document.querySelector('[data-role="list-item"]') ||
                                          document.querySelector('[class*="item-"][class*="withEllipsis"]');
                        if (firstItem && document.querySelector('input[data-role="search"]')) {
                            firstItem.click();
                        }
                        // Restore visibility smoothly
                        setTimeout(() => {
                            document.body.classList.remove('hify-switching');
                        }, 30);
                    }, 25);
                }, 25);
            } else if (attempts >= maxAttempts) {
                clearInterval(timer);
                document.body.classList.remove('hify-switching');
            }
        }, 10);
    }

    function updateActiveSymbolHighlight(activeSymbol) {
        const cleanActive = activeSymbol.replace(/^[A-Z0-9]+:/, '').toUpperCase();
        document.querySelectorAll('.hify-stock-item').forEach(el => {
            const itemSymbol = el.getAttribute('data-symbol') || '';
            const cleanItem = itemSymbol.replace(/^[A-Z0-9]+:/, '').toUpperCase();
            if (cleanItem === cleanActive) {
                el.classList.add('active');
            } else {
                el.classList.remove('active');
            }
        });
    }

    // =========================================================================
    // 3. ARROW KEY NAVIGATION (Up / Down for Stocks, Left / Right for Lists)
    // =========================================================================
    function navigateStock(direction) {
        const visibleItems = Array.from(document.querySelectorAll('.hify-stock-item'));
        if (visibleItems.length === 0) return;

        let curIdx = visibleItems.findIndex(el => el.classList.contains('active'));
        let nextIdx = curIdx + direction;

        if (curIdx === -1) {
            nextIdx = direction > 0 ? 0 : visibleItems.length - 1;
        } else {
            if (nextIdx < 0) nextIdx = visibleItems.length - 1;
            if (nextIdx >= visibleItems.length) nextIdx = 0;
        }

        const nextEl = visibleItems[nextIdx];
        const nextSymbol = nextEl.getAttribute('data-symbol');

        // Instant visual feedback
        visibleItems.forEach(el => el.classList.remove('active'));
        nextEl.classList.add('active');
        nextEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

        // Debounce actual chart switch so fast arrow tapping doesn't stutter
        clearTimeout(switchDebounceTimer);
        switchDebounceTimer = setTimeout(() => {
            switchSymbolInstant(nextSymbol);
        }, 90);
    }

    function cycleWatchlist(dir) {
        const names = Object.keys(watchlists);
        let idx = names.indexOf(activeName);
        if (idx === -1) idx = 0;
        let nextIdx = (idx + dir + names.length) % names.length;
        activeName = names[nextIdx];
        setActiveWatchlistName(activeName);
        renderSelect();
        renderStockList();
    }

    // =========================================================================
    // 4. UI INJECTION & STYLING
    // =========================================================================
    function injectUI() {
        if (document.getElementById('hify-tv-panel')) return;

        const style = document.createElement('style');
        style.id = 'hify-tv-styles';
        style.textContent = `
            
            /* AUTO-BLOCK & DISMISS TRADINGVIEW UPGRADE MODALS & BANNERS (CONDITIONAL ON TOGGLE) */
            body.hify-autoclose-active div[data-dialog-name="gopro"],
            body.hify-autoclose-active div[data-name="gopro-dialog"],
            body.hify-autoclose-active div[data-name="go-pro-dialog"],
            body.hify-autoclose-active div[data-dialog-name="upgrade"],
            body.hify-autoclose-active div[data-name="upgrade-dialog"],
            body.hify-autoclose-active [class*="toast-"][class*="gopro"],
            body.hify-autoclose-active div[class*="bottom-toast-wrapper"] [class*="gopro"],
            body.hify-autoclose-active div[class*="banner-"][class*="upgrade"] {
                display: none !important;
                opacity: 0 !important;
                pointer-events: none !important;
                visibility: hidden !important;
            }

            /* Toggle Switch Styling */
            .hify-header-controls {
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .hify-autoclose-control {
                display: flex;
                align-items: center;
                gap: 5px;
                background: #171b26;
                padding: 3px 6px;
                border-radius: 12px;
                border: 1px solid #2a2e39;
            }
            .hify-toggle-text {
                font-size: 10px;
                color: #848e9c;
                font-weight: 500;
            }
            .hify-switch {
                position: relative;
                display: inline-block;
                width: 28px;
                height: 16px;
                margin: 0;
            }
            .hify-switch input {
                opacity: 0;
                width: 0;
                height: 0;
            }
            .hify-slider {
                position: absolute;
                cursor: pointer;
                top: 0; left: 0; right: 0; bottom: 0;
                background-color: #363c4e;
                transition: .2s ease;
                border-radius: 16px;
            }
            .hify-slider:before {
                position: absolute;
                content: "";
                height: 12px;
                width: 12px;
                left: 2px;
                bottom: 2px;
                background-color: #d1d4dc;
                transition: .2s ease;
                border-radius: 50%;
            }
            .hify-switch input:checked + .hify-slider {
                background-color: #26a69a;
            }
            .hify-switch input:checked + .hify-slider:before {
                transform: translateX(12px);
                background-color: #ffffff;
            }
            .hify-control-btn {
                background: #2a2e39;
                border: 1px solid #363c4e;
                color: #848e9c;
                border-radius: 4px;
                width: 22px;
                height: 22px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                font-size: 11px;
                transition: background 0.1s, color 0.1s;
            }
            .hify-control-btn:hover {
                background: #363c4e;
                color: #f0f3fa;
            }
            .hify-control-btn.minimize {
                font-size: 13px;
                font-weight: bold;
                line-height: 1;
            }


            /* ELIMINATE FLICKER: Completely hide search modal during instant switch */
            body.hify-switching [data-name="symbol-search-dialog"],
            body.hify-switching div[data-dialog-name="symbol-search"],
            body.hify-switching div[class*="dialog-"][role="dialog"],
            body.hify-switching div[class*="overlapManager"] div[class*="dialog-"] {
                opacity: 0 !important;
                visibility: hidden !important;
                pointer-events: none !important;
                transition: none !important;
            }

            #hify-tv-panel {
                position: fixed;
                top: 50px;
                right: 48px;
                width: 330px;
                max-height: calc(100vh - 75px);
                background: #131722;
                border: 1px solid #2a2e39;
                border-radius: 8px;
                box-shadow: 0 8px 30px rgba(0,0,0,0.7);
                z-index: 99999;
                display: flex;
                flex-direction: column;
                color: #d1d4dc;
                font-family: -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, Ubuntu, sans-serif;
                font-size: 12px;
                user-select: none;
            }
            #hify-tv-panel.collapsed {
                display: none;
            }
            #hify-tv-toggle-btn {
                position: fixed;
                top: 52px;
                right: 6px;
                width: 36px;
                height: 36px;
                background: #2962ff;
                border: none;
                border-radius: 6px;
                color: #ffffff;
                cursor: pointer;
                z-index: 100000;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: bold;
                font-size: 16px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.5);
                transition: background 0.15s, transform 0.15s;
            }
            #hify-tv-toggle-btn:hover {
                background: #1e53e5;
                transform: scale(1.05);
            }
            .hify-header {
                padding: 10px 12px;
                border-bottom: 1px solid #2a2e39;
                display: flex;
                align-items: center;
                justify-content: space-between;
                background: #1e222d;
                border-top-left-radius: 8px;
                border-top-right-radius: 8px;
            }
            .hify-title {
                font-weight: 700;
                font-size: 13px;
                color: #2962ff;
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .hify-header-actions {
                display: flex;
                gap: 5px;
            }
            .hify-icon-btn {
                background: #2a2e39;
                border: 1px solid #363c4e;
                color: #848e9c;
                border-radius: 4px;
                padding: 2px 7px;
                cursor: pointer;
                font-size: 11px;
            }
            .hify-icon-btn:hover {
                background: #363c4e;
                color: #f0f3fa;
            }
            .hify-select-row {
                padding: 8px 12px;
                display: flex;
                gap: 6px;
                background: #171b26;
                border-bottom: 1px solid #2a2e39;
            }
            .hify-select {
                flex: 1;
                background: #1e222d;
                border: 1px solid #363c4e;
                border-radius: 4px;
                color: #f0f3fa;
                padding: 5px 8px;
                font-size: 12px;
                cursor: pointer;
                outline: none;
            }
            .hify-search-row {
                padding: 8px 12px;
                border-bottom: 1px solid #2a2e39;
                display: flex;
                gap: 6px;
            }
            .hify-search-input {
                flex: 1;
                background: #1e222d;
                border: 1px solid #363c4e;
                border-radius: 4px;
                padding: 5px 8px;
                color: #f0f3fa;
                font-size: 12px;
                outline: none;
            }
            .hify-search-input:focus {
                border-color: #2962ff;
            }
            .hify-stock-list {
                flex: 1;
                overflow-y: auto;
                max-height: 380px;
                padding: 4px 0;
            }
            .hify-stock-item {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 7px 12px;
                cursor: pointer;
                border-left: 3px solid transparent;
                transition: background 0.08s;
            }
            .hify-stock-item:hover {
                background: #1e222d;
                border-left-color: #5d8aff;
            }
            .hify-stock-item.active {
                background: #1f283d !important;
                border-left-color: #2962ff !important;
                color: #5d8aff !important;
                font-weight: 700;
            }
            .hify-stock-name {
                font-size: 12px;
                letter-spacing: 0.3px;
            }
            .hify-stock-actions {
                display: none;
            }
            .hify-stock-item:hover .hify-stock-actions {
                display: flex;
                gap: 4px;
            }
            .hify-delete-stock {
                color: #f23645;
                background: none;
                border: none;
                cursor: pointer;
                font-size: 13px;
                padding: 0 4px;
            }
            .hify-delete-stock:hover {
                color: #ff6b77;
            }
            .hify-footer {
                padding: 8px 12px;
                background: #171b26;
                border-top: 1px solid #2a2e39;
                display: flex;
                flex-direction: column;
                gap: 6px;
                border-bottom-left-radius: 8px;
                border-bottom-right-radius: 8px;
            }
            .hify-add-row {
                display: flex;
                gap: 6px;
            }
            .hify-add-input {
                flex: 1;
                background: #1e222d;
                border: 1px solid #363c4e;
                border-radius: 4px;
                padding: 5px 8px;
                color: #f0f3fa;
                font-size: 11px;
                outline: none;
            }
            .hify-add-btn {
                background: #2962ff;
                color: #fff;
                border: none;
                border-radius: 4px;
                padding: 4px 10px;
                cursor: pointer;
                font-weight: 600;
                font-size: 11px;
            }
            .hify-add-btn:hover {
                background: #1e53e5;
            }
            .hify-hint-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                background: #1e222d;
                padding: 4px 8px;
                border-radius: 4px;
                color: #848e9c;
                font-size: 10px;
            }
            .hify-hint-bar kbd {
                background: #2a2e39;
                border: 1px solid #363c4e;
                border-radius: 3px;
                padding: 1px 4px;
                color: #f0f3fa;
                font-size: 9px;
            }
            
            /* HIFY Indicator Suite Card */
            .hify-indicator-section {
                padding: 8px 12px;
                background: #171b26;
                border-bottom: 1px solid #2a2e39;
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .hify-indicator-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
            }
            .hify-ind-title {
                font-size: 11px;
                font-weight: 600;
                color: #2962ff;
                display: flex;
                align-items: center;
                gap: 4px;
            }
            .hify-ind-actions {
                display: flex;
                gap: 5px;
            }
            .hify-action-btn {
                background: #202738;
                border: 1px solid #2962ff;
                color: #5d8aff;
                border-radius: 4px;
                padding: 3px 8px;
                cursor: pointer;
                font-size: 10px;
                font-weight: 600;
                transition: all 0.15s ease;
            }
            .hify-action-btn:hover {
                background: #2962ff;
                color: #ffffff;
            }
            .hify-action-btn.copy-btn {
                border-color: #363c4e;
                color: #848e9c;
                background: #1e222d;
            }
            .hify-action-btn.copy-btn:hover {
                background: #2a2e39;
                color: #f0f3fa;
            }
            .hify-tag-row {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
            }
            .hify-tag {
                background: #1e222d;
                border: 1px solid #2a2e39;
                color: #787b86;
                font-size: 9px;
                padding: 2px 5px;
                border-radius: 3px;
            }
            .hify-toast {
                position: fixed;
                bottom: 24px;
                right: 24px;
                background: #1e222d;
                border: 1px solid #26a69a;
                color: #f0f3fa;
                padding: 10px 16px;
                border-radius: 6px;
                font-size: 12px;
                box-shadow: 0 6px 20px rgba(0,0,0,0.6);
                z-index: 1000000;
                display: flex;
                align-items: center;
                gap: 8px;
                animation: hifyFadeIn 0.2s ease;
            }

            /* Custom Scrollbar */
            .hify-stock-list::-webkit-scrollbar {
                width: 5px;
            }
            .hify-stock-list::-webkit-scrollbar-thumb {
                background: #2a2e39;
                border-radius: 3px;
            }
        `;
        document.head.appendChild(style);

        // Toggle Button
        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'hify-tv-toggle-btn';
        toggleBtn.title = 'Toggle HIFY Watchlists (Alt+W)';
        toggleBtn.innerHTML = '📋';
        document.body.appendChild(toggleBtn);

        // Main Panel
        const panel = document.createElement('div');
        panel.id = 'hify-tv-panel';
        panel.innerHTML = `
            <div class="hify-header">
                <div class="hify-title">
                    <span>⚡</span> HIFY Watchlists
                </div>
                <div class="hify-header-controls">
                    <div class="hify-autoclose-control" title="Toggle Auto-Close Upgrade Popups">
                        <span class="hify-toggle-text">🛡️ Popups</span>
                        <label class="hify-switch">
                            <input type="checkbox" id="hify-autoclose-switch" checked>
                            <span class="hify-slider"></span>
                        </label>
                    </div>
                    <button class="hify-control-btn minimize" id="hify-btn-minimize" title="Minimize (Show Full TradingView)">−</button>
                    <button class="hify-control-btn" id="hify-btn-close" title="Close Panel">✕</button>
                </div>
            </div>
            <div class="hify-select-row">
                <select class="hify-select" id="hify-wl-select"></select>
                <button class="hify-icon-btn" id="hify-btn-add-wl" title="Create New Watchlist">+ New</button>
                <button class="hify-icon-btn" id="hify-btn-del-wl" title="Delete Current Watchlist">🗑️</button>
                <button class="hify-icon-btn" id="hify-btn-reset-wl" title="Reload Master 4 Watchlists">↺</button>
            </div>
            
            <div class="hify-indicator-section">
                <div class="hify-indicator-header">
                    <span class="hify-ind-title">📊 HIFY Indicator Suite</span>
                    <div class="hify-ind-actions">
                        <button class="hify-action-btn" id="hify-btn-inject-pine" title="Open Pine Editor and load indicator">⚡ Load to Chart</button>
                        <button class="hify-action-btn copy-btn" id="hify-btn-copy-pine" title="Copy full Pine Script code">📋 Copy Code</button>
                    </div>
                </div>
                <div class="hify-tag-row">
                    <span class="hify-tag">Envelope</span>
                    <span class="hify-tag">SMA 20/50/200</span>
                    <span class="hify-tag">52W HL</span>
                    <span class="hify-tag">20% Rally (V20)</span>
                    <span class="hify-tag" style="color:#26a69a;border-color:#10382b;">Kai Fundamentals</span>
                </div>
            </div>

            <div class="hify-search-row">
                <input type="text" class="hify-search-input" id="hify-filter-input" placeholder="🔍 Quick search stock..." />
            </div>
            <div class="hify-stock-list" id="hify-stock-list"></div>
            <div class="hify-footer">
                <div class="hify-add-row">
                    <input type="text" class="hify-add-input" id="hify-add-input" placeholder="Add stock (e.g. TCS, INFY)" />
                    <button class="hify-add-btn" id="hify-add-btn">Add</button>
                </div>
                <div class="hify-hint-bar">
                    <span><kbd>↑</kbd> <kbd>↓</kbd> Browse stocks</span>
                    <span><kbd>→</kbd> <kbd>←</kbd> Switch list</span>
                    <span id="hify-count-label">0 stocks</span>
                </div>
            </div>
        `;
        document.body.appendChild(panel);

        watchlists = getStoredWatchlists();
        activeName = getActiveWatchlistName(watchlists);

        function renderSelect() {
            const select = document.getElementById('hify-wl-select');
            select.innerHTML = '';
            for (const name of Object.keys(watchlists)) {
                const opt = document.createElement('option');
                opt.value = name;
                opt.textContent = `${name} (${(watchlists[name] || []).length})`;
                if (name === activeName) opt.selected = true;
                select.appendChild(opt);
            }
        }

        function renderStockList(filterQuery = '') {
            const container = document.getElementById('hify-stock-list');
            container.innerHTML = '';
            const list = watchlists[activeName] || [];
            const q = filterQuery.trim().toUpperCase();

            let matchedCount = 0;
            list.forEach((sym) => {
                if (q && !sym.toUpperCase().includes(q)) return;
                matchedCount++;

                const row = document.createElement('div');
                row.className = 'hify-stock-item';
                row.setAttribute('data-symbol', sym);

                const nameSpan = document.createElement('span');
                nameSpan.className = 'hify-stock-name';
                nameSpan.textContent = sym;

                const actions = document.createElement('div');
                actions.className = 'hify-stock-actions';
                const delBtn = document.createElement('button');
                delBtn.className = 'hify-delete-stock';
                delBtn.title = 'Remove from watchlist';
                delBtn.innerHTML = '×';
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    watchlists[activeName] = watchlists[activeName].filter(s => s !== sym);
                    saveWatchlists(watchlists);
                    renderSelect();
                    renderStockList(document.getElementById('hify-filter-input').value);
                });
                actions.appendChild(delBtn);

                row.appendChild(nameSpan);
                row.appendChild(actions);

                row.addEventListener('click', () => {
                    document.querySelectorAll('.hify-stock-item').forEach(el => el.classList.remove('active'));
                    row.classList.add('active');
                    switchSymbolInstant(sym);
                });

                container.appendChild(row);
            });

            document.getElementById('hify-count-label').textContent = `${matchedCount} stocks`;
        }

        window.renderSelect = renderSelect;
        window.renderStockList = renderStockList;

        // Toggle visibility
        toggleBtn.addEventListener('click', () => {
            panel.classList.toggle('collapsed');
        });

        // Minimize button -> Hides panel to show full TradingView chart
        document.getElementById('hify-btn-minimize').addEventListener('click', () => {
            panel.classList.add('collapsed');
        });

        document.getElementById('hify-btn-close').addEventListener('click', () => {
            panel.classList.add('collapsed');
        });

        document.getElementById('hify-wl-select').addEventListener('change', (e) => {
            activeName = e.target.value;
            setActiveWatchlistName(activeName);
            document.getElementById('hify-filter-input').value = '';
            renderStockList();
        });

        document.getElementById('hify-filter-input').addEventListener('input', (e) => {
            renderStockList(e.target.value);
        });

        
        function showHifyToast(msg, duration = 4000) {
            const oldToast = document.getElementById('hify-toast-box');
            if (oldToast) oldToast.remove();

            const toast = document.createElement('div');
            toast.id = 'hify-toast-box';
            toast.className = 'hify-toast';
            toast.innerHTML = msg;
            document.body.appendChild(toast);

            setTimeout(() => {
                toast.remove();
            }, duration);
        }

        // Copy Pine Code button
        document.getElementById('hify-btn-copy-pine').addEventListener('click', () => {
            navigator.clipboard.writeText(HIFY_PINE_SCRIPT).then(() => {
                showHifyToast('✅ <b>HIFY Indicator copied!</b> Paste in Pine Editor (Ctrl+V) & click "Add to chart".');
            }).catch(() => {
                showHifyToast('⚠️ Clipboard access blocked. Please copy from tradingview/hify_indicator.pine');
            });
        });

        // 1-Click Load into Chart
        document.getElementById('hify-btn-inject-pine').addEventListener('click', () => {
            navigator.clipboard.writeText(HIFY_PINE_SCRIPT);

            // Find Pine Editor tab at bottom
            const pineTab = document.querySelector('button[data-name="pine-dialog"]') ||
                            document.querySelector('button[data-name="pine-editor"]') ||
                            Array.from(document.querySelectorAll('button, div[role="tab"]')).find(el => el.textContent?.trim() === 'Pine Editor');

            if (pineTab) {
                pineTab.click();
            }

            showHifyToast('⚡ <b>Pine Editor Opened!</b> Press <b>Ctrl+A</b>, <b>Ctrl+V</b>, and click <b>"Add to chart"</b>.<br><small style="color:#848e9c;">(Indicator code is already copied to your clipboard)</small>', 6000);
        });

        // Add Stock
        function handleAddStock() {
            const input = document.getElementById('hify-add-input');
            const val = input.value.trim();
            if (!val) return;

            const tokens = val.split(/[,;\s]+/).map(t => t.trim()).filter(Boolean);
            if (!watchlists[activeName]) watchlists[activeName] = [];

            tokens.forEach(rawTicker => {
                let ticker = rawTicker.toUpperCase();
                if (!ticker.includes(':')) ticker = 'NSE:' + ticker;
                if (!watchlists[activeName].includes(ticker)) {
                    watchlists[activeName].push(ticker);
                }
            });

            saveWatchlists(watchlists);
            input.value = '';
            renderSelect();
            renderStockList(document.getElementById('hify-filter-input').value);
        }

        document.getElementById('hify-add-btn').addEventListener('click', handleAddStock);
        document.getElementById('hify-add-input').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleAddStock();
        });

        // Add New Watchlist
        document.getElementById('hify-btn-add-wl').addEventListener('click', () => {
            const name = prompt("Enter new Watchlist name:");
            if (name && name.trim()) {
                const trimmed = name.trim();
                if (!watchlists[trimmed]) {
                    watchlists[trimmed] = [];
                    activeName = trimmed;
                    setActiveWatchlistName(activeName);
                    saveWatchlists(watchlists);
                    renderSelect();
                    renderStockList();
                } else {
                    alert("A watchlist with this name already exists.");
                }
            }
        });

        // Delete Watchlist
        document.getElementById('hify-btn-del-wl').addEventListener('click', () => {
            const keys = Object.keys(watchlists);
            if (keys.length <= 1) {
                alert("Cannot delete the only remaining watchlist.");
                return;
            }
            if (confirm(`Are you sure you want to delete "${activeName}"?`)) {
                delete watchlists[activeName];
                activeName = Object.keys(watchlists)[0];
                setActiveWatchlistName(activeName);
                saveWatchlists(watchlists);
                renderSelect();
                renderStockList();
            }
        });

        // Reset to Master 4 Watchlists
        document.getElementById('hify-btn-reset-wl').addEventListener('click', () => {
            if (confirm("Reset to the 4 master watchlists (F40, E40, S200 Large, S200 Mid)?")) {
                watchlists = JSON.parse(JSON.stringify(CODE_WATCHLISTS));
                activeName = Object.keys(watchlists)[0];
                setActiveWatchlistName(activeName);
                saveWatchlists(watchlists);
                renderSelect();
                renderStockList();
            }
        });

        // =====================================================================
        // GLOBAL KEYBOARD SHORTCUTS: ARROW KEYS & ALT+W
        // =====================================================================
        window.addEventListener('keydown', (e) => {
            // Alt+W to toggle panel
            if (e.altKey && (e.key === 'w' || e.key === 'W')) {
                panel.classList.toggle('collapsed');
                return;
            }

            // Only process arrow navigation if panel is visible
            if (panel.classList.contains('collapsed')) return;

            const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
            const activeId = document.activeElement ? document.activeElement.id : '';

            // Don't intercept typing inside the add input
            if (activeId === 'hify-add-input') return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                navigateStock(1);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                navigateStock(-1);
            } else if (e.key === 'ArrowRight' && activeTag !== 'input') {
                e.preventDefault();
                cycleWatchlist(1);
            } else if (e.key === 'ArrowLeft' && activeTag !== 'input') {
                e.preventDefault();
                cycleWatchlist(-1);
            }
        });

        renderSelect();
        renderStockList();
        initAutoCloseToggleUI();
        console.log("[HIFY TV] Instant Watchlists Sidebar loaded successfully.");
    }


    // =========================================================================
    // 5. AUTO-DISMISS TRADINGVIEW UPGRADE & PROMO POPUPS
    // Automatically detects and closes upsell dialogs and promo banners silently.
    // =========================================================================
    let isAutoCloseEnabled = localStorage.getItem('hify_tv_autoclose_enabled') !== 'false';

    function initAutoCloseToggleUI() {
        const switchEl = document.getElementById('hify-autoclose-switch');
        if (!switchEl) return;
        
        switchEl.checked = isAutoCloseEnabled;
        if (isAutoCloseEnabled) {
            document.body.classList.add('hify-autoclose-active');
        } else {
            document.body.classList.remove('hify-autoclose-active');
        }

        switchEl.addEventListener('change', (e) => {
            isAutoCloseEnabled = e.target.checked;
            localStorage.setItem('hify_tv_autoclose_enabled', isAutoCloseEnabled ? 'true' : 'false');
            if (isAutoCloseEnabled) {
                document.body.classList.add('hify-autoclose-active');
                if (window.triggerPopupSweep) window.triggerPopupSweep();
            } else {
                document.body.classList.remove('hify-autoclose-active');
            }
            console.log('[HIFY TV] Auto-Close Popups:', isAutoCloseEnabled ? 'ENABLED' : 'DISABLED');
        });
    }

    function startAutoDismissPopups() {
        const UPGRADE_KEYWORDS = [
            'upgrade to', 'go pro', 'start 30-day', 'special offer',
            '30-day free trial', 'get pro', 'black friday', 'save up to',
            'unlock more indicators', 'upgrade now', 'plans starting at',
            'explore essential', 'try for 30 days', 'try free for 30 days',
            'start free trial'
        ];

        function checkAndClose(node) {
            if (!isAutoCloseEnabled) return;
            if (!node || node.nodeType !== Node.ELEMENT_NODE) return;

            const isDialog = node.matches?.('[role="dialog"], [data-dialog-name], [class*="dialog-"], [class*="toast-"], [class*="banner-"]') ||
                             node.querySelector?.('[role="dialog"], [data-dialog-name]');

            const target = isDialog ? (node.matches?.('[role="dialog"], [data-dialog-name]') ? node : node.querySelector('[role="dialog"], [data-dialog-name]')) : null;
            if (!target) return;

            const attrText = ((target.getAttribute('data-name') || '') + ' ' +
                             (target.getAttribute('data-dialog-name') || '') + ' ' +
                             (target.className || '')).toLowerCase();

            const isSafeDialog = /properties|settings|legend|symbol-search|alert|indicator|script|hify/i.test(attrText);
            if (isSafeDialog) return;

            const isUpgradeAttr = /gopro|upgrade|trial|pricing|promo|special-offer/i.test(attrText);
            const textContent = (target.textContent || '').toLowerCase();
            const hasUpgradeText = UPGRADE_KEYWORDS.some(kw => textContent.includes(kw));

            if (isUpgradeAttr || hasUpgradeText) {
                const closeBtn = target.querySelector('button[data-name="close"]') ||
                                 target.querySelector('button[aria-label*="close" i]') ||
                                 target.querySelector('[class*="closeButton-"]') ||
                                 target.querySelector('button[data-role="button"]:has(svg)');

                if (closeBtn) {
                    closeBtn.click();
                    console.log('[HIFY TV] Auto-closed upgrade popup via close button.');
                } else {
                    target.remove();
                    document.querySelectorAll('[class*="backdrop-"], [class*="overlay-"]').forEach(b => {
                        if (b.parentElement === document.body || b.closest('#overlap-manager-root')) {
                            b.remove();
                        }
                    });
                    console.log('[HIFY TV] Auto-removed upgrade modal from DOM.');
                }
            }
        }

        window.triggerPopupSweep = () => {
            document.querySelectorAll('[role="dialog"], [class*="toast-"]').forEach(checkAndClose);
        };

        // Initial check
        window.triggerPopupSweep();

        // Runtime observer
        const observer = new MutationObserver((mutations) => {
            if (!isAutoCloseEnabled) return;
            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    checkAndClose(node);
                }
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });
        console.log('[HIFY TV] Upgrade Popup Auto-Closer running (State: ' + (isAutoCloseEnabled ? 'ON' : 'OFF') + ').');
    }

    if (document.readyState === "complete" || document.readyState === "interactive") {
        setTimeout(() => { injectUI(); startAutoDismissPopups(); }, 1000);
    } else {
        window.addEventListener("DOMContentLoaded", () => setTimeout(() => { injectUI(); startAutoDismissPopups(); }, 1000));
    }
})();
