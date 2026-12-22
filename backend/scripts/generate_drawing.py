"""One-off script: renders the synthetic customer drawing used by the Nordwind
RFQ demo (NWA-GB-114 Rev C). Run with: .venv/bin/python scripts/generate_drawing.py
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "static", "attachments", "nordwind-gearbox-drawing.png")

W, H = 1500, 1100
MARGIN = 40
FONT_DIR = "/usr/share/fonts/truetype"

mono = ImageFont.truetype(f"{FONT_DIR}/dejavu/DejaVuSansMono.ttf", 20)
mono_sm = ImageFont.truetype(f"{FONT_DIR}/dejavu/DejaVuSansMono.ttf", 16)
mono_bold = ImageFont.truetype(f"{FONT_DIR}/dejavu/DejaVuSansMono-Bold.ttf", 20)
label = ImageFont.truetype(f"{FONT_DIR}/liberation/LiberationSans-Regular.ttf", 18)
label_bold = ImageFont.truetype(f"{FONT_DIR}/liberation/LiberationSans-Bold.ttf", 20)
title_font = ImageFont.truetype(f"{FONT_DIR}/liberation/LiberationSans-Bold.ttf", 26)

img = Image.new("RGB", (W, H), "white")
d = ImageDraw.Draw(img)

# Outer border + inner frame (typical drawing sheet border)
d.rectangle([MARGIN, MARGIN, W - MARGIN, H - MARGIN], outline="black", width=3)
d.rectangle([MARGIN + 10, MARGIN + 10, W - MARGIN - 10, H - MARGIN - 10], outline="black", width=1)

# ---- Header band ----
header_y = MARGIN + 10
d.line([MARGIN + 10, header_y + 50, W - MARGIN - 10, header_y + 50], fill="black", width=2)
d.text((MARGIN + 30, header_y + 10), "NORDWIND AUTOMATION GMBH", font=title_font, fill="black")
d.text((W - MARGIN - 420, header_y + 14), "DRAWING NO: NWA-GB-114   REV: C", font=mono_bold, fill="black")

d.text((MARGIN + 30, header_y + 60), "GEARBOX OUTPUT INTERFACE — CONVEYOR DRIVE UNIT", font=label_bold, fill="black")
d.text((W - MARGIN - 420, header_y + 60), "SCALE: NTS      DATE: 2026-12-08", font=mono_sm, fill="black")

content_top = header_y + 110

# ---- FRONT VIEW: output flange (bolt circle) ----
fv_cx, fv_cy = 430, content_top + 300
housing_r = 190
bolt_circle_r = 100
bolt_hole_r = 10
shaft_r = 55
keyway_w, keyway_h = 22, 14

d.text((fv_cx - 110, content_top - 10), "FRONT VIEW — OUTPUT FLANGE", font=label_bold, fill="black")

# housing outline (square-ish flange plate, rounded)
d.ellipse([fv_cx - housing_r, fv_cy - housing_r, fv_cx + housing_r, fv_cy + housing_r], outline="black", width=3)
# shaft bore
d.ellipse([fv_cx - shaft_r, fv_cy - shaft_r, fv_cx + shaft_r, fv_cy + shaft_r], outline="black", width=2)
# keyway notch on bore (small rectangle at top of bore)
d.rectangle([fv_cx - keyway_w // 2, fv_cy - shaft_r - keyway_h, fv_cx + keyway_w // 2, fv_cy - shaft_r], outline="black", width=2)

# bolt circle (dashed) + 4 bolt holes at 45/135/225/315 deg
for t in range(0, 360, 10):
    a = math.radians(t)
    x1 = fv_cx + bolt_circle_r * math.cos(a)
    y1 = fv_cy + bolt_circle_r * math.sin(a)
    d.ellipse([x1 - 1, y1 - 1, x1 + 1, y1 + 1], fill="gray")

bolt_angles = [45, 135, 225, 315]
for t in bolt_angles:
    a = math.radians(t)
    bx = fv_cx + bolt_circle_r * math.cos(a)
    by = fv_cy + bolt_circle_r * math.sin(a)
    d.ellipse([bx - bolt_hole_r, by - bolt_hole_r, bx + bolt_hole_r, by + bolt_hole_r], outline="black", width=2)

# centerlines
d.line([fv_cx - housing_r - 20, fv_cy, fv_cx + housing_r + 20, fv_cy], fill="black", width=1)
d.line([fv_cx, fv_cy - housing_r - 20, fv_cx, fv_cy + housing_r + 20], fill="black", width=1)

# PCD dimension callout
d.text((fv_cx + 20, fv_cy + 130), "4x Ø10.5 ON Ø120 PCD", font=mono_sm, fill="black")
d.text((fv_cx + 20, fv_cy + 152), "(M10 CLEARANCE)", font=mono_sm, fill="black")
d.text((fv_cx - 110, fv_cy - 55), "Ø25 H7", font=mono_sm, fill="black")
d.text((fv_cx - 170, fv_cy - housing_r - 30), "8x4 KEYWAY\nDIN 6885", font=mono_sm, fill="black")

# ---- SIDE VIEW: shaft profile ----
sv_x0, sv_y0 = 820, content_top + 190
d.text((sv_x0, content_top - 10), "SIDE VIEW — SHAFT PROFILE", font=label_bold, fill="black")

flange_w, flange_h = 60, 220
shaft_len, shaft_h = 150, 90
keyway_len = 70

# flange block
d.rectangle([sv_x0, sv_y0, sv_x0 + flange_w, sv_y0 + flange_h], outline="black", width=3)
# shaft extending from flange
shaft_y0 = sv_y0 + (flange_h - shaft_h) // 2
d.rectangle([sv_x0 + flange_w, shaft_y0, sv_x0 + flange_w + shaft_len, shaft_y0 + shaft_h], outline="black", width=3)
# keyway (top of shaft, as a notch)
d.rectangle([sv_x0 + flange_w + 20, shaft_y0 - 12, sv_x0 + flange_w + 20 + keyway_len, shaft_y0], outline="black", width=2)
# chamfer at shaft end
d.line([sv_x0 + flange_w + shaft_len, shaft_y0, sv_x0 + flange_w + shaft_len + 15, shaft_y0 + 15], fill="black", width=2)
d.line([sv_x0 + flange_w + shaft_len, shaft_y0 + shaft_h, sv_x0 + flange_w + shaft_len + 15, shaft_y0 + shaft_h - 15], fill="black", width=2)

# centerline through shaft
d.line([sv_x0 - 30, shaft_y0 + shaft_h // 2, sv_x0 + flange_w + shaft_len + 40, shaft_y0 + shaft_h // 2], fill="black", width=1)

# dimensions
dim_y = sv_y0 + flange_h + 40
d.line([sv_x0 + flange_w, dim_y, sv_x0 + flange_w + shaft_len, dim_y], fill="black", width=1)
d.line([sv_x0 + flange_w, dim_y - 8, sv_x0 + flange_w, dim_y + 8], fill="black", width=1)
d.line([sv_x0 + flange_w + shaft_len, dim_y - 8, sv_x0 + flange_w + shaft_len, dim_y + 8], fill="black", width=1)
d.text((sv_x0 + flange_w + 40, dim_y + 12), "60 mm SHAFT EXTENSION", font=mono_sm, fill="black")

d.text((sv_x0 + flange_w + 10, shaft_y0 - 96), "Ø25 h7", font=mono_sm, fill="black")
d.text((sv_x0 + flange_w + 15, shaft_y0 - 74), "8x4 KEYWAY, DIN 6885", font=mono_sm, fill="black")
d.text((sv_x0 + flange_w + 15, shaft_y0 - 52), "LENGTH 70mm", font=mono_sm, fill="black")

# ---- Notes block ----
notes_y = content_top + 480
d.line([MARGIN + 30, notes_y, W - MARGIN - 30, notes_y], fill="black", width=1)
d.text((MARGIN + 30, notes_y + 15), "NOTES:", font=label_bold, fill="black")
notes = [
    "1. HOUSING MATERIAL: CAST IRON EN-GJL-250 OR BETTER.",
    "2. OUTPUT SHAFT TOLERANCE: h7. KEYWAY PER DIN 6885.",
    "3. MOUNTING FLANGE BOLT CIRCLE: Ø120mm, 4x Ø10.5mm CLEARANCE HOLES FOR M10.",
    "4. SURFACE FINISH ON ALL MATING FACES: Ra 3.2.",
    "5. ALL DIMENSIONS IN MILLIMETERS UNLESS OTHERWISE NOTED.",
    "6. HOUSING AND SHAFT MUST MEET IP65 RATING WHEN ASSEMBLED.",
]
for i, line in enumerate(notes):
    d.text((MARGIN + 30, notes_y + 45 + i * 26), line, font=mono_sm, fill="black")

# ---- Title block (bottom right) ----
tb_x0, tb_y0 = W - MARGIN - 420, H - MARGIN - 130
tb_x1, tb_y1 = W - MARGIN - 10, H - MARGIN - 10
d.rectangle([tb_x0, tb_y0, tb_x1, tb_y1], outline="black", width=2)
d.line([tb_x0, tb_y0 + 40, tb_x1, tb_y0 + 40], fill="black", width=1)
d.line([tb_x0, tb_y0 + 75, tb_x1, tb_y0 + 75], fill="black", width=1)
d.line([tb_x0 + 200, tb_y0 + 40, tb_x0 + 200, tb_y1], fill="black", width=1)
d.text((tb_x0 + 10, tb_y0 + 8), "DRAWN: R. VOSS", font=mono_sm, fill="black")
d.text((tb_x0 + 10, tb_y0 + 48), "CHECKED: L. HARTMANN", font=mono_sm, fill="black")
d.text((tb_x0 + 10, tb_y0 + 85), "UNITS: mm | PROJECTION: 1ST ANGLE", font=mono_sm, fill="black")
d.text((tb_x0 + 210, tb_y0 + 8), "REV C", font=mono_bold, fill="black")
d.text((tb_x0 + 210, tb_y0 + 48), "SHEET 1 OF 1", font=mono_sm, fill="black")

os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
img.save(OUT_PATH)
print(f"Saved drawing to {os.path.abspath(OUT_PATH)}")
