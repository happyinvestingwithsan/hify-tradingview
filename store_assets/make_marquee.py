import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1400, 560
canvas = Image.new('RGB', (W, H), color=(8, 12, 20))

# 1. Background Gradient
base_draw = ImageDraw.Draw(canvas)
for y in range(H):
    factor = y / H
    r = int(9 + factor * 7)    # 9 to 16
    g = int(13 + factor * 9)   # 13 to 22
    b = int(22 + factor * 14)  # 22 to 36
    base_draw.line([(0, y), (W, y)], fill=(r, g, b))

# Ambient Radial Glow on the Right Side
glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
glow_draw = ImageDraw.Draw(glow)
glow_draw.ellipse([800, 50, 1350, 500], fill=(212, 175, 55, 34))
glow_draw.ellipse([1000, 150, 1450, 550], fill=(16, 185, 129, 30))
glow_draw.ellipse([100, 80, 500, 480], fill=(37, 99, 235, 20))
glow = glow.filter(ImageFilter.GaussianBlur(80))
canvas.paste(glow, (0, 0), glow)

# Subtle Financial Grid Pattern
grid = Image.new('RGBA', (W, H), (0, 0, 0, 0))
grid_draw = ImageDraw.Draw(grid)
for x in range(0, W, 50):
    grid_draw.line([(x, 0), (x, H)], fill=(255, 255, 255, 7), width=1)
for y in range(0, H, 50):
    grid_draw.line([(0, y), (W, y)], fill=(255, 255, 255, 7), width=1)
canvas.paste(grid, (0, 0), grid)

# Load Fonts
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"

font_badge = ImageFont.truetype(FONT_BOLD, 13)
font_title_brand = ImageFont.truetype(FONT_BOLD, 54)
font_subtitle = ImageFont.truetype(FONT_BOLD, 22)
font_bullet = ImageFont.truetype(FONT_BOLD, 16)
font_cta = ImageFont.truetype(FONT_BOLD, 14)

font_card_title = ImageFont.truetype(FONT_BOLD, 13)
font_card_ui = ImageFont.truetype(FONT_BOLD, 13)
font_card_stock = ImageFont.truetype(FONT_BOLD, 15)
font_card_meta = ImageFont.truetype(FONT_REG, 12)
font_card_pill = ImageFont.truetype(FONT_BOLD, 12)

draw = ImageDraw.Draw(canvas)

# Helper function to draw a clean vector checkmark
def draw_check(d, x, y, col=(34, 197, 94), size=14):
    d.line([(x, y + size * 0.5), (x + size * 0.35, y + size * 0.85)], fill=col, width=2)
    d.line([(x + size * 0.35, y + size * 0.85), (x + size * 0.95, y + size * 0.15)], fill=col, width=2)

# Helper function to draw a clean glowing diamond/star bullet
def draw_diamond(d, cx, cy, col, r=5):
    d.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=col)

# -------------------------------------------------------------
# LEFT COLUMN: Branding & Core Value Proposition
# -------------------------------------------------------------
lx = 85

# Category Pill Badge
badge_text = "INDIAN EQUITIES RESEARCH SUITE"
badge_w = 320
badge_h = 32
draw.rounded_rectangle([lx, 60, lx + badge_w, 60 + badge_h], radius=16, fill=(24, 33, 47), outline=(51, 65, 85), width=1)
# Green pulse dot inside badge
draw.ellipse([lx + 14, 71, lx + 24, 81], fill=(34, 197, 94))
draw.text((lx + 34, 68), badge_text, fill=(148, 163, 184), font=font_badge)

# Main Title: HIFY NEXUS PRO
draw.text((lx, 110), "HIFY", fill=(255, 255, 255), font=font_title_brand)
hify_w = draw.textlength("HIFY ", font=font_title_brand)
draw.text((lx + hify_w, 110), "NEXUS", fill=(250, 204, 21), font=font_title_brand)
nexus_w = draw.textlength("NEXUS ", font=font_title_brand)
draw.text((lx + hify_w + nexus_w, 110), "PRO", fill=(245, 158, 11), font=font_title_brand)

# Subtitle
draw.text((lx, 188), "TradingView Watchlists & Screener Financial Visualizer", fill=(203, 213, 225), font=font_subtitle)

# Feature Bullets
bullets = [
    ((250, 204, 21), "4 Curated Watchlists: F40, E40, S200 (422 Stocks), OS200"),
    ((56, 189, 248), "Interactive Market Cap Slicer: 1-Click Large, Mid & Small Cap"),
    ((34, 197, 94), "Zero-Flicker Chart Switcher (Alt + W): Preserves All Drawings"),
    ((244, 114, 182), "Screener.in Enhancer: Auto-Consolidation & Ratio Color Badges")
]

by = 245
for icon_col, text in bullets:
    draw_diamond(draw, lx + 8, by + 10, icon_col, r=6)
    draw.text((lx + 28, by + 1), text, fill=(226, 232, 240), font=font_bullet)
    by += 42

# Bottom Trust Badges
cta_y = 435
# Emerald Pill
draw.rounded_rectangle([lx, cta_y, lx + 225, cta_y + 38], radius=19, fill=(5, 150, 105), outline=(16, 185, 129), width=1)
draw_check(draw, lx + 18, cta_y + 11, col=(255, 255, 255), size=14)
draw.text((lx + 38, cta_y + 9), "30-Day Free Pass Ready", fill=(255, 255, 255), font=font_cta)

# Google SSO Pill
draw.rounded_rectangle([lx + 240, cta_y, lx + 475, cta_y + 38], radius=19, fill=(30, 41, 59), outline=(71, 85, 105), width=1)
draw_check(draw, lx + 258, cta_y + 11, col=(74, 222, 128), size=14)
draw.text((lx + 278, cta_y + 9), "Google SSO Instant Sync", fill=(203, 213, 225), font=font_cta)


# -------------------------------------------------------------
# RIGHT COLUMN: Floating High-Tech UI Showcase Cards
# -------------------------------------------------------------
card_x = 760
card_y = 55
card_w = 555
card_h = 445

# Card Outer Glow / Shadow
card_layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
cl_draw = ImageDraw.Draw(card_layer)
cl_draw.rounded_rectangle([card_x, card_y, card_x + card_w, card_y + card_h], radius=20, fill=(15, 23, 42, 245), outline=(51, 65, 85, 230), width=2)
canvas.paste(card_layer, (0, 0), card_layer)

# Card Header Bar (TradingView Terminal Look)
draw.rounded_rectangle([card_x, card_y, card_x + card_w, card_y + 44], radius=20, fill=(24, 33, 47))
draw.rectangle([card_x, card_y + 24, card_x + card_w, card_y + 44], fill=(24, 33, 47))
draw.line([(card_x, card_y + 44), (card_x + card_w, card_y + 44)], fill=(51, 65, 85), width=1)

# Mac-style Window dots
draw.ellipse([card_x + 18, card_y + 16, card_x + 28, card_y + 26], fill=(239, 68, 68))
draw.ellipse([card_x + 34, card_y + 16, card_x + 44, card_y + 26], fill=(234, 179, 8))
draw.ellipse([card_x + 50, card_y + 16, card_x + 60, card_y + 26], fill=(34, 197, 94))

draw.text((card_x + 75, card_y + 14), "TradingView  |  HIFY Watchlist Drawer", fill=(148, 163, 184), font=font_card_title)

# Paste the Gold HIFY Brand Icon in the corner of the card
icon_path = r'tools\tradingview\store_assets\store_icon_128x128.png'
if os.path.exists(icon_path):
    brand_icon = Image.open(icon_path).convert('RGBA').resize((30, 30), Image.Resampling.LANCZOS)
    canvas.paste(brand_icon, (card_x + card_w - 42, card_y + 7), brand_icon)

# Card Subheader: Watchlist Selector & Market Cap Slicer
ui_y = card_y + 56
# Dropdown selector
draw.rounded_rectangle([card_x + 20, ui_y, card_x + 220, ui_y + 32], radius=8, fill=(30, 41, 59), outline=(71, 85, 105), width=1)
draw.text((card_x + 30, ui_y + 7), "Watchlist: Flagship 40 (F40)", fill=(255, 255, 255), font=font_card_ui)
# Arrow down indicator
draw.polygon([(card_x + 205, ui_y + 13), (card_x + 213, ui_y + 13), (card_x + 209, ui_y + 19)], fill=(148, 163, 184))

# Cap Slicer Pills
pills = [("All", True), ("Large (40)", False), ("Mid", False), ("Small", False)]
px = card_x + 235
for p_label, is_active in pills:
    pw = 65 if "Large" not in p_label else 85
    fill_col = (14, 165, 233) if is_active else (30, 41, 59)
    txt_col = (255, 255, 255) if is_active else (148, 163, 184)
    draw.rounded_rectangle([px, ui_y, px + pw, ui_y + 32], radius=6, fill=fill_col)
    draw.text((px + 12, ui_y + 7), p_label, fill=txt_col, font=font_card_pill)
    px += pw + 8

# Stock Rows inside TradingView Drawer Mockup
stocks = [
    ("NSE:RELIANCE", "Reliance Industries", "Large", "+2.45%", True),
    ("NSE:TCS", "Tata Consultancy Services", "Large", "+1.82%", True),
    ("NSE:HDFCBANK", "HDFC Bank Ltd", "Large", "+1.15%", True),
    ("NSE:DIXON", "Dixon Technologies", "Mid", "+4.20%", True),
]

sy = card_y + 104
for ticker, name, cap, change, is_pos in stocks:
    if ticker == "NSE:RELIANCE":
        draw.rounded_rectangle([card_x + 15, sy, card_x + card_w - 15, sy + 44], radius=8, fill=(30, 41, 59))
        draw.rounded_rectangle([card_x + 15, sy + 6, card_x + 19, sy + 38], radius=2, fill=(14, 165, 233))
    
    draw.text((card_x + 30, sy + 6), ticker, fill=(255, 255, 255), font=font_card_stock)
    draw.text((card_x + 30, sy + 25), name, fill=(100, 116, 139), font=font_card_meta)
    
    # Cap tag
    draw.rounded_rectangle([card_x + 260, sy + 12, card_x + 320, sy + 32], radius=4, fill=(51, 65, 85))
    draw.text((card_x + 270, sy + 14), cap, fill=(203, 213, 225), font=font_card_pill)
    
    # Change Pill
    draw.rounded_rectangle([card_x + 360, sy + 11, card_x + 430, sy + 33], radius=6, fill=(22, 101, 52))
    draw.text((card_x + 372, sy + 14), change, fill=(74, 222, 128), font=font_card_pill)

    # Mini Chart Sparkline
    spark_x = card_x + 455
    spark_pts = [(spark_x, sy + 28), (spark_x + 15, sy + 24), (spark_x + 30, sy + 29), (spark_x + 45, sy + 16), (spark_x + 60, sy + 14)]
    draw.line(spark_pts, fill=(34, 197, 94), width=2)

    sy += 48

# -------------------------------------------------------------
# FLOATING SCREENER MINI-BADGE CARD
# -------------------------------------------------------------
sc_x = card_x + 45
sc_y = card_y + 305
sc_w = 465
sc_h = 120

screener_layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
sc_draw = ImageDraw.Draw(screener_layer)
sc_draw.rounded_rectangle([sc_x, sc_y, sc_x + sc_w, sc_y + sc_h], radius=14, fill=(10, 14, 23, 250), outline=(16, 185, 129, 200), width=2)
canvas.paste(screener_layer, (0, 0), screener_layer)

draw.text((sc_x + 16, sc_y + 12), "Screener.in Financial Enhancer Active", fill=(16, 185, 129), font=font_card_title)
# Auto consolidated status tag
draw.rounded_rectangle([sc_x + sc_w - 145, sc_y + 10, sc_x + sc_w - 15, sc_y + 28], radius=4, fill=(30, 41, 59))
draw_check(draw, sc_x + sc_w - 138, sc_y + 14, col=(34, 197, 94), size=10)
draw.text((sc_x + sc_w - 124, sc_y + 13), "Auto-Consolidated", fill=(148, 163, 184), font=font_card_pill)

# Ratio Badges
r_badges = [
    ("Stock P/E: 24.5", (22, 101, 52), (74, 222, 128)),
    ("ROCE: 28.4%", (22, 101, 52), (74, 222, 128)),
    ("Debt/Eq: 0.08", (22, 101, 52), (74, 222, 128)),
    ("ATH: -3.2%", (133, 77, 14), (250, 204, 21))
]
rx = sc_x + 16
ry = sc_y + 38
for b_txt, bg_c, tx_c in r_badges:
    bw = int(draw.textlength(b_txt, font=font_card_pill)) + 18
    draw.rounded_rectangle([rx, ry, rx + bw, ry + 26], radius=5, fill=bg_c)
    draw.text((rx + 9, ry + 5), b_txt, fill=tx_c, font=font_card_pill)
    rx += bw + 8

# Action button inside Screener card
draw.rounded_rectangle([sc_x + 16, sc_y + 74, sc_x + sc_w - 16, sc_y + 106], radius=6, fill=(14, 165, 233))
btn_txt = "Open in TradingView Chart  >>"
btn_w = draw.textlength(btn_txt, font=font_card_title)
draw.text((sc_x + (sc_w - btn_w) / 2, sc_y + 81), btn_txt, fill=(255, 255, 255), font=font_card_title)

# -------------------------------------------------------------
# SAVE AS BOTH 24-BIT PNG (NO ALPHA) AND HIGH-QUALITY JPEG
# -------------------------------------------------------------
png_path = r'tools\tradingview\store_assets\marquee_promo_1400x560.png'
jpg_path = r'tools\tradingview\store_assets\marquee_promo_1400x560.jpg'

# 1. 24-bit RGB PNG (Strictly no alpha)
canvas.save(png_path, 'PNG', optimize=True)
# 2. JPEG
canvas.save(jpg_path, 'JPEG', quality=95)

print(f"Generated Marquee Banner: {png_path} ({os.path.getsize(png_path)} bytes)")
print(f"Generated Marquee Banner: {jpg_path} ({os.path.getsize(jpg_path)} bytes)")
