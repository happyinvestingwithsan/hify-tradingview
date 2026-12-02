import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

sc_dir = r'tools/tradingview/store_assets/Screenshots'

FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"

font_header_title = ImageFont.truetype(FONT_BOLD, 28)
font_header_sub = ImageFont.truetype(FONT_REG, 15)
font_footer = ImageFont.truetype(FONT_BOLD, 13)
font_window_title = ImageFont.truetype(FONT_BOLD, 12)

def create_presentation_screenshot(
    src_img_path,
    output_base_name,
    header_title,
    header_subtitle,
    footer_badges,
    accent_color=(14, 165, 233),
    window_url="in.tradingview.com/chart"
):
    W, H = 1280, 800
    canvas = Image.new('RGB', (W, H), color=(10, 14, 23))
    draw = ImageDraw.Draw(canvas)

    # 1. Subtle Background Gradient
    for y in range(H):
        factor = y / H
        r = int(10 + factor * 6)
        g = int(14 + factor * 8)
        b = int(23 + factor * 13)
        draw.line([(0, y), (W, y)], fill=(r, g, b))

    # Subtle ambient glow
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.ellipse([200, 20, 1080, 300], fill=(*accent_color, 24))
    glow = glow.filter(ImageFilter.GaussianBlur(60))
    canvas.paste(glow, (0, 0), glow)

    # 2. Header Section
    draw.text((40, 22), header_title, fill=(255, 255, 255), font=font_header_title)
    draw.text((40, 60), header_subtitle, fill=(148, 163, 184), font=font_header_sub)

    # Top right brand pill
    pill_text = "HIFY NEXUS PRO"
    pill_w = 145
    draw.rounded_rectangle([W - 40 - pill_w, 26, W - 40, 56], radius=15, fill=(24, 33, 47), outline=(51, 65, 85), width=1)
    draw.ellipse([W - 40 - pill_w + 14, 37, W - 40 - pill_w + 22, 45], fill=(34, 197, 94))
    draw.text((W - 40 - pill_w + 30, 34), pill_text, fill=(250, 204, 21), font=font_footer)

    # 3. Process the Source Image into a Mac/Modern Browser Window Mockup
    src_raw = Image.open(src_img_path).convert('RGB')
    src_w, src_h = src_raw.size

    win_w = 1200
    win_x = (W - win_w) // 2
    win_bar_h = 32
    
    scale = win_w / src_w
    target_img_h = int(src_h * scale)
    
    max_img_h = 615
    if target_img_h > max_img_h:
        scale = max_img_h / src_h
        target_img_h = max_img_h
        win_w = int(src_w * scale)
        win_x = (W - win_w) // 2

    img_scaled = src_raw.resize((win_w, target_img_h), Image.Resampling.LANCZOS)
    win_y = 95 + ((618 - (target_img_h + win_bar_h)) // 2)

    # Window Shadow
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh_draw = ImageDraw.Draw(shadow)
    sh_draw.rounded_rectangle(
        [win_x - 3, win_y - 3, win_x + win_w + 3, win_y + win_bar_h + target_img_h + 5],
        radius=14,
        fill=(0, 0, 0, 160)
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(16))
    canvas.paste(shadow, (0, 0), shadow)

    # Draw Window Frame
    draw.rounded_rectangle(
        [win_x, win_y, win_x + win_w, win_y + win_bar_h + target_img_h],
        radius=10,
        fill=(24, 33, 47),
        outline=(51, 65, 85),
        width=1
    )
    # Window Title Bar
    draw.rounded_rectangle([win_x, win_y, win_x + win_w, win_y + win_bar_h], radius=10, fill=(24, 33, 47))
    draw.rectangle([win_x, win_y + win_bar_h - 10, win_x + win_w, win_y + win_bar_h], fill=(24, 33, 47))
    draw.line([(win_x, win_y + win_bar_h), (win_x + win_w, win_y + win_bar_h)], fill=(40, 50, 68), width=1)

    # Window dots
    draw.ellipse([win_x + 14, win_y + 11, win_x + 24, win_y + 21], fill=(239, 68, 68))
    draw.ellipse([win_x + 28, win_y + 11, win_x + 38, win_y + 21], fill=(234, 179, 8))
    draw.ellipse([win_x + 42, win_y + 11, win_x + 52, win_y + 21], fill=(34, 197, 94))

    # Window URL / Title
    draw.text((win_x + 62, win_y + 8), window_url, fill=(100, 116, 139), font=font_window_title)

    # Paste the UI image inside the window
    canvas.paste(img_scaled, (win_x, win_y + win_bar_h))

    # 4. Footer Section: Feature Callout Badges
    footer_y = H - 42
    fx = 40
    for badge_text, b_col in footer_badges:
        bw = int(draw.textlength(badge_text, font=font_footer)) + 26
        draw.rounded_rectangle([fx, footer_y, fx + bw, footer_y + 28], radius=6, fill=(24, 33, 47), outline=(51, 65, 85), width=1)
        draw.ellipse([fx + 10, footer_y + 11, fx + 16, footer_y + 17], fill=b_col)
        draw.text((fx + 22, footer_y + 6), badge_text, fill=(226, 232, 240), font=font_footer)
        fx += bw + 12

    # Save as 24-bit PNG (Strictly NO Alpha) and JPEG
    out_png = os.path.join(sc_dir, f"{output_base_name}.png")
    out_jpg = os.path.join(sc_dir, f"{output_base_name}.jpg")

    canvas.save(out_png, 'PNG', optimize=True)
    canvas.save(out_jpg, 'JPEG', quality=95)

    print(f"Created: {output_base_name} (PNG & JPG 1280x800 RGB)")
    return out_png, out_jpg


screenshots_config = [
    {
        "src": os.path.join(sc_dir, 'HIFY Watchlist.png'),
        "name": "screenshot_1_tradingview_watchlists_1280x800",
        "title": "TradingView Unlimited Curated Watchlists & Market Cap Slicer",
        "subtitle": "Browse F40, E40, S200 (422 Stocks) • 0ms instant stock switching • Preserves 100% drawings & indicators",
        "badges": [
            ("Zero Screen Flicker", (34, 197, 94)),
            ("Alt + W Quick Toggle", (56, 189, 248)),
            ("Large / Mid / Small Cap Filter", (250, 204, 21)),
            ("Drawings & Layout Intact", (168, 85, 247))
        ],
        "accent": (14, 165, 233),
        "url": "in.tradingview.com/chart"
    },
    {
        "src": os.path.join(sc_dir, 'HIFY Screener.png'),
        "name": "screenshot_2_screener_financials_1280x800",
        "title": "Screener.in Financial Enhancer & Auto-Consolidation",
        "subtitle": "Color-coded financial metrics • Smart stale statement detection • 1-Click Open in TradingView",
        "badges": [
            ("Auto-Consolidated Switcher", (34, 197, 94)),
            ("Custom P/E, ROCE & Debt Thresholds", (250, 204, 21)),
            ("1-Click Open in TradingView", (56, 189, 248)),
            ("52w High & 200 SMA Highlighting", (244, 114, 182))
        ],
        "accent": (16, 185, 129),
        "url": "screener.in/company/RELIANCE/consolidated"
    },
    {
        "src": os.path.join(sc_dir, 'HIFY - Quaterly PNL.png'),
        "name": "screenshot_3_quarterly_pnl_1280x800",
        "title": "Quarterly P&L Visualizer & Multi-Year YoY Growth",
        "subtitle": "Instant visual growth flags for Sales, Operating Profit & EPS across quarters",
        "badges": [
            ("YoY Sales Growth Highlights", (34, 197, 94)),
            ("Operating Profit Tracking", (56, 189, 248)),
            ("Quarterly EPS Expansion", (250, 204, 21)),
            ("Zero Financial Clutter", (168, 85, 247))
        ],
        "accent": (234, 179, 8),
        "url": "screener.in/company/RELIANCE/#quarters"
    },
    {
        "src": os.path.join(sc_dir, 'HIFY Shareholding Patter.png'),
        "name": "screenshot_4_shareholding_pattern_1280x800",
        "title": "Interactive Shareholding Pattern & Institutional Trend",
        "subtitle": "Track FII, DII, and Promoter accumulation trends with clean quarterly breakdowns",
        "badges": [
            ("FII / DII Institutional Flow", (56, 189, 248)),
            ("Promoter Pledge Warning", (239, 68, 68)),
            ("Public Float Analysis", (34, 197, 94)),
            ("Quarter-over-Quarter Delta", (250, 204, 21))
        ],
        "accent": (168, 85, 247),
        "url": "screener.in/company/RELIANCE/#shareholding"
    },
    {
        "src": os.path.join(sc_dir, 'HIFY Nexus Analytics.png'),
        "name": "screenshot_5_nexus_analytics_1280x800",
        "title": "HIFY Nexus Pro Fundamental Analytics & Modal Charts",
        "subtitle": "Deep-dive interactive charts directly embedded inside your Screener research workflow",
        "badges": [
            ("Interactive Modal Visualizer", (34, 197, 94)),
            ("Multi-Metric Overlay", (56, 189, 248)),
            ("Seamless Portal Bridge", (250, 204, 21)),
            ("Google SSO Synchronized", (244, 114, 182))
        ],
        "accent": (236, 72, 153),
        "url": "screener.in/company/RELIANCE/analytics"
    }
]

for sc in screenshots_config:
    if os.path.exists(sc["src"]):
        create_presentation_screenshot(
            src_img_path=sc["src"],
            output_base_name=sc["name"],
            header_title=sc["title"],
            header_subtitle=sc["subtitle"],
            footer_badges=sc["badges"],
            accent_color=sc["accent"],
            window_url=sc["url"]
        )

print("All 5 screenshots processed successfully!")
