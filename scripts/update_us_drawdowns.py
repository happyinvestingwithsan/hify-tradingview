from pathlib import Path
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

def update_us_drawdowns():
    excel_path = Path(__file__).resolve().parent / ".." / "docs" / "HIFY_Fundamental_Strategy_Filters.xlsx"
    wb = openpyxl.load_workbook(excel_path)
    ws = wb["1_Must_Have_Conditions"]

    cell_font = Font(name="Segoe UI", size=9, color="1E293B")
    resp_fill = PatternFill(start_color="EEF2FF", end_color="EEF2FF", fill_type="solid")
    thin_border = Border(
        left=Side(style="thin", color="CBD5E1"),
        right=Side(style="thin", color="CBD5E1"),
        top=Side(style="thin", color="CBD5E1"),
        bottom=Side(style="thin", color="CBD5E1")
    )

    # Row 6: M-02a (India Large & US Mega / Large Cap)
    ws.cell(row=6, column=3, value=(
        "Will not buy at top. Strictly buy on deep drawdowns:\n"
        "• India Large: Fall 20% to 30%\n"
        "• US Mega (>$200B): Fall 20% to 30%\n"
        "• US Large ($10B-$200B): Fall 30% to 40%"
    ))
    ws.cell(row=6, column=5, value="TV Scanner ('price_52_week_high', 'close')\nMega Cap (>$200B) & Large Cap ($10B-$200B)")
    ws.cell(row=6, column=6, value=(
        "Drawdown Target (🟢 Green):\n"
        "• India Large: Fall >= 20.0% (20%–30%)\n"
        "• US Mega (>$200B): Fall >= 20.0% (20%–30%)\n"
        "• US Large ($10B-$200B): Fall >= 30.0% (30%–40%)"
    ))
    ws.cell(row=6, column=7, value=(
        "Approaching Target (🟡 Amber):\n"
        "• India Large: 15.0% – 19.9%\n"
        "• US Mega: 15.0% – 19.9%\n"
        "• US Large: 20.0% – 29.9%"
    ))
    ws.cell(row=6, column=8, value=(
        "Shallow / Near Top (🔴 Red):\n"
        "• India Large: < 15.0%\n"
        "• US Mega: < 15.0%\n"
        "• US Large: < 20.0%"
    ))
    resp_m2a = (
        "CONFIRMED & UPDATED PER SAN'S MASTER SETTING:\n"
        "• US Mega Cap (>$200B): Starts at 20.0% (Fall 20%–30%). Green >= 20%, Amber 15%–19.9%, Red < 15%.\n"
        "• US Large Cap ($10B–$200B): Starts at 30.0% (Fall 30%–40%). Green >= 30%, Amber 20%–29.9%, Red < 20%.\n"
        "Safer entry gate for more volatile US equities."
    )
    c = ws.cell(row=6, column=12, value=resp_m2a)
    c.font = cell_font; c.fill = resp_fill; c.border = thin_border
    c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

    # Row 7: M-02b (Mid Cap)
    ws.cell(row=7, column=3, value=(
        "Will not buy at top. Mid cap drawdown rule:\n"
        "• India Mid Cap: Fall 34% to 50%\n"
        "• US Mid Cap ($2B-$10B): Fall 40% to 50%"
    ))
    ws.cell(row=7, column=5, value="TV Scanner ('price_52_week_high', 'close')\nUS Mid Cap ($2B - $10B)")
    ws.cell(row=7, column=6, value=(
        "Drawdown Target (🟢 Green):\n"
        "• India Mid Cap: Fall >= 34.0% (34%–50%)\n"
        "• US Mid Cap: Fall >= 40.0% (40%–50%)"
    ))
    ws.cell(row=7, column=7, value=(
        "Approaching Target (🟡 Amber):\n"
        "• India Mid Cap: 25.0% – 33.9%\n"
        "• US Mid Cap: 30.0% – 39.9%"
    ))
    ws.cell(row=7, column=8, value=(
        "Shallow / Near Top (🔴 Red):\n"
        "• India Mid Cap: < 25.0%\n"
        "• US Mid Cap: < 30.0%"
    ))
    resp_m2b = (
        "CONFIRMED & UPDATED PER SAN'S MASTER SETTING:\n"
        "• US Mid Cap ($2B–$10B): Starts at 40.0% (Fall 40%–50%). Green >= 40%, Amber 30%–39.9%, Red < 30%.\n"
        "• India Mid Cap: Starts at 34.0% (Fall 34%–50%)."
    )
    c = ws.cell(row=7, column=12, value=resp_m2b)
    c.font = cell_font; c.fill = resp_fill; c.border = thin_border
    c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

    # Row 8: M-02c (Small Cap - EXACT SAME IN INDIA & US)
    ws.cell(row=8, column=3, value=(
        "Will not buy at top. Small cap drawdown rule (SAME FOR INDIA & US):\n"
        "• Small Cap Falls: 50% to 70% from 52W High"
    ))
    ws.cell(row=8, column=5, value="TV Scanner ('price_52_week_high', 'close')\nUS Small Cap (< $2B)")
    ws.cell(row=8, column=6, value=(
        "Drawdown Target (🟢 Green):\n"
        "• India & US Small Cap (SAME):\n"
        "  Fall >= 50.0% (50%–70% deep dip)"
    ))
    ws.cell(row=8, column=7, value=(
        "Approaching Target (🟡 Amber):\n"
        "• India & US Small Cap (SAME):\n"
        "  35.0% – 49.9%"
    ))
    ws.cell(row=8, column=8, value=(
        "Shallow / Near Top (🔴 Red):\n"
        "• India & US Small Cap (SAME):\n"
        "  < 35.0%"
    ))
    resp_m2c = (
        "CONFIRMED & UPDATED PER SAN'S MASTER SETTING:\n"
        "• Small Cap (India & US KEPT EXACTLY SAME):\n"
        "  Starts at 50.0% (Fall 50%–70%). Green >= 50%, Amber 35%–49.9%, Red < 35%."
    )
    c = ws.cell(row=8, column=12, value=resp_m2c)
    c.font = cell_font; c.fill = resp_fill; c.border = thin_border
    c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

    wb.save(excel_path)
    print("Successfully updated rows 6, 7, 8 in 1_Must_Have_Conditions with exact SaN specifications!")

if __name__ == "__main__":
    update_us_drawdowns()
