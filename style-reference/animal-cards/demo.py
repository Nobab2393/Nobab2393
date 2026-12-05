"""স্টাইল-প্রুফ: kit.py দিয়ে পাঁচটা নতুন মাসকট, রেফারেন্সের ঠিক লেআউটে।

    python3 demo.py      →  style-kit/demo-cards.png

সব মাসকট একই কাঠামোয়: মাথা (উপরে) → গলা/কলার → ডিম্বাকৃতি শরীর → পা।
মাথা শরীরের উপরে ২০ px ঢুকে থাকে, কলার জোড়া ঢেকে দেয় — তাই কোনো ফাঁক নেই।
"""

import os

import kit as K
from kit import (BLACK, BROWN, CREAM, GOLD, GREEN, INK, ORANGE, RED, WHITE, Pen)

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "demo-cards.png")

CX = 124.0
HEAD_Y, HEAD_R = 152, 62
BODY_CY, BODY_RX, BODY_RY = 326, 62, 112
COLLAR_Y = 228
FOOT_Y = 428

FOX = (240, 138, 44)
FOX_L = (250, 176, 96)
FROG = (98, 178, 96)
FROG_L = (132, 200, 118)
SQUIR = (150, 102, 62)
CROW = (40, 38, 42)
CROW_L = (62, 58, 64)
FISH = (244, 140, 54)


def _neck(p, col, w=54):
    """মাথা আর শরীরের মাঝের গলা — ফাঁক ঢেকে দেয়।"""
    p.rect(CX - w / 2, HEAD_Y + HEAD_R * 0.55, CX + w / 2, COLLAR_Y + 12, col, lw=0)


def _body(p, col, belly=None, bw=0.62, bh=0.58):
    p.ell(CX, BODY_CY, BODY_RX, BODY_RY, col)
    if belly:
        p.ell(CX, BODY_CY + BODY_RY * 0.16, BODY_RX * bw, BODY_RY * bh, belly, lw=0)


def _feet(p, col, dx=34, rx=25, ry=15):
    for sx in (-1, 1):
        p.ell(CX + sx * dx, FOOT_Y, rx, ry, col)


def _arms(p, col, dx=None):
    dx = dx if dx is not None else BODY_RX + 4
    for sx in (-1, 1):
        p.ell(CX + sx * dx, BODY_CY - 18, 20, 40, col)


# ------------------------------------------------------------------ ১ · শিয়াল
def fox(p: Pen):
    for sx in (-1, 1):                                                # কান
        p.poly([(CX + sx * 26, 118), (CX + sx * 62, 60), (CX + sx * 74, 132)], FOX)
        p.poly([(CX + sx * 40, 112), (CX + sx * 60, 78), (CX + sx * 64, 120)], (70, 46, 38), lw=0)
    _neck(p, FOX)
    _body(p, FOX, CREAM)
    p.ell(CX, HEAD_Y, HEAD_R, HEAD_R * 0.98, FOX)                     # মাথা
    p.ell(CX - 26, 182, 30, 26, CREAM, lw=0)                          # মুখের দুই গাল
    p.ell(CX + 26, 182, 30, 26, CREAM, lw=0)
    p.ell(CX, 196, 30, 22, CREAM, lw=0)
    p.eye(100, 150, 15)
    p.eye(148, 150, 15)
    p.brow(100, 126, 28, tilt=1.0)
    p.brow(148, 126, 28, tilt=1.0)
    p.poly([(CX, 190), (CX - 11, 174), (CX + 11, 174)], INK, lw=0)    # নাক
    p.arc(CX, 200, 22, 15, 20, 160, lw=4.5)                           # হাসি
    p.line([(CX, 192), (CX, 198)], lw=4)                              # নাক-মুখের দাগ
    p.collar(CX, COLLAR_Y, 112, 24, RED, WHITE, 5)
    _feet(p, FOX)


# ------------------------------------------------------------------ ২ · ব্যাঙ
def frog(p: Pen):
    _body(p, FROG, CREAM, bw=0.66, bh=0.60)
    p.ell(CX, 236, 78, 62, FROG)                                      # মাথা (শরীরে মেশা)
    for sx in (-1, 1):                                                # চোখের গম্বুজ
        p.ell(CX + sx * 40, 200, 31, 31, FROG)
        p.eye(CX + sx * 40, 200, 18)
    p.arc(CX, 254, 56, 34, 18, 162, lw=6)                             # হাসি
    p.ell(CX - 44, 216, 7, 7, CREAM, lw=2)
    p.ell(CX + 44, 216, 7, 7, CREAM, lw=2)
    p.collar(CX, 300, 132, 22, RED, WHITE, 6)
    for sx in (-1, 1):                                                # পা
        p.ell(CX + sx * 50, 430, 30, 14, FROG)


# ------------------------------------------------------------------ ৩ · কাক
def crow(p: Pen):
    _neck(p, CROW, w=56)
    _body(p, CROW, None)
    p.ell(CX + 34, BODY_CY + 4, 30, 66, CROW_L, lw=0)                 # ডানা
    p.ell(CX, HEAD_Y + 4, HEAD_R * 0.92, HEAD_R * 0.92, CROW)         # মাথা
    p.eye(102, 146, 17)
    p.eye(146, 146, 17)
    p.poly([(CX, 158), (CX - 18, 200), (CX + 18, 200)], GOLD)         # ঠোঁট
    p.line([(CX, 168), (CX, 196)], col=(206, 138, 30), lw=3)          # ঠোঁটের ফাঁক
    p.collar(CX, COLLAR_Y - 6, 88, 24, GREEN, (232, 96, 74), 4)       # মাফলার
    for sx in (-1, 1):                                                # পা
        p.line([(CX + sx * 20, FOOT_Y - 24), (CX + sx * 20, FOOT_Y + 12)], lw=5)
        p.line([(CX + sx * 20, FOOT_Y + 12), (CX + sx * 34, FOOT_Y + 12)], lw=5)


# ------------------------------------------------------------------ ৪ · কাঠবিড়ালি
def squirrel(p: Pen):
    outer = (K.qbez((CX + 28, 432), (CX + 128, 330), (CX + 60, 186)) +
             K.qbez((CX + 60, 186), (CX + 84, 268), (CX + 34, 392))[1:])
    p.poly(outer, SQUIR)                                              # লেজ (ফুলে ওঠা)
    inn = (K.qbez((CX + 46, 412), (CX + 108, 330), (CX + 66, 208)) +
           K.qbez((CX + 66, 208), (CX + 78, 280), (CX + 50, 384))[1:])
    p.poly(inn, (186, 132, 90), lw=0)                                 # ভেতরের হালকা
    _neck(p, SQUIR, w=50)
    _body(p, SQUIR, CREAM)
    p.ell(CX, HEAD_Y, HEAD_R * 0.94, HEAD_R * 0.88, SQUIR)            # মাথা
    for sx in (-1, 1):                                                # কান
        p.ell(CX + sx * 40, 108, 17, 20, SQUIR)
    p.eye(102, 148, 15)
    p.eye(146, 148, 15)
    p.ell(CX, 180, 9, 7, INK, lw=0)                                   # নাক
    p.arc(CX, 186, 15, 11, 25, 155, lw=4)
    p.collar(CX, COLLAR_Y + 2, 92, 22, GOLD, WHITE, 4)
    for sx in (-1, 1):                                                # হাত
        p.ell(CX + sx * 46, 330, 17, 24, SQUIR)


# ------------------------------------------------------------------ ৫ · মাছ
def fish(p: Pen):
    p.poly([(196, 300), (242, 236), (242, 364)], GOLD)                # লেজ
    p.poly([(120, 236), (152, 206), (166, 250)], (222, 122, 34))      # পাখনা
    p.ell(126, 300, 88, 68, FISH)                                     # শরীর
    p.ell(96, 322, 46, 34, (252, 186, 122), lw=0)                     # পেটের হালকা
    p.eye(84, 272, 18, iris=0.46)
    p.arc(74, 316, 16, 12, 30, 150, lw=4.5)                           # মুখ
    for i, x in enumerate((126, 158, 188)):                           # আঁশ
        p.ell(x, 330 - i * 8, 7, 7, (250, 190, 122), lw=2)
    p.ell(126, 252, 8, 8, (252, 196, 130), lw=2)                       # ফুলকা


ITEMS = [
    {"name": "Shial", "tag": "Clever trickster", "art": fox, "pastel": 0},
    {"name": "Byang", "tag": "Jumpy green friend", "art": frog, "pastel": 1},
    {"name": "Kak", "tag": "Loud morning caller", "art": crow, "pastel": 2},
    {"name": "Kathbiral", "tag": "Quick little climber", "art": squirrel, "pastel": 3},
    {"name": "Machh", "tag": "Quiet river swimmer", "art": fish, "pastel": 4},
]

if __name__ == "__main__":
    print(K.sheet(ITEMS, OUT, k=1.0))
