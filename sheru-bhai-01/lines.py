"""Sheru Bhai · «Monday Ka Franchise» — the story, in the order it is told.

Twenty lines, ten scenes. Every line is one voice clip; scenes last as long as the lines in them.
"""

TITLE = "शेरू भाई"
SUBTITLE = "MONDAY KA FRANCHISE"
SHOW = "SHERU BHAI"
END_CARD = "शेरू भाई"
END_CARD2 = "MONDAY KA FRANCHISE"
END_SUB = "NEXT: CHAND KA NIGHT LAMP"

CAST = {
    "sheru": dict(name="SHERU BHAI", colour=(255, 214, 120)),
    "mini": dict(name="MINI SHERU", colour=(150, 205, 255)),
    "lomdi": dict(name="LOMDI BHAI", colour=(255, 150, 120)),
    "announcer": dict(name="", colour=(235, 235, 235)),
}

VO = {"sheru": "sheru", "mini": "mini", "lomdi": "lomdi", "announcer": "sheru"}

SCENES = [
    dict(id="s01", setting="Mini's bedroom, Monday 6:00 AM", cam=("in", 1.06),
         lines=[("mini", "Papa! Aaj phir Monday?! Main school nahi jaaunga — mujhe Monday hi nahi chahiye!"),
                ("sheru", "Toh kya chahiye, beta?"),
                ("mini", "Sunday… hamesha ke liye Sunday!")]),
    dict(id="s02", setting="The marble living room", cam=("out", 1.05),
         lines=[("sheru", "Beta, duniya ki har cheez khareedi jaa sakti hai… Monday bhi.")]),
    dict(id="s03", setting="Lomdi Bhai's glass office", cam=("in", 1.07),
         lines=[("lomdi", "Sheru Bhai! Sunday ka franchise? Arabo, kharbo, tarbo, tadap-tadap ke maran Trillion Dollar!")]),
    dict(id="s04", setting="Lomdi Bhai's office, reverse angle", cam=("in", 1.08),
         lines=[("sheru", "Itne paise toh main subah nashte mein kharch kar deta hoon."),
                ("lomdi", "N-nashte mein?!"),
                ("sheru", "Saare Monday book karo. Poori duniya ke.")]),
    dict(id="s05", setting="The Monday vault", cam=("up", 1.10),
         lines=[("sheru", "Saari duniya ke Monday… aaj se band."),
                ("lomdi", "Deal done, boss! Monday cancelled!")]),
    dict(id="s06", setting="The city, that night", cam=("out", 1.06),
         lines=[("announcer", "Duniya mein pehli baar… MONDAY CANCEL!")]),
    dict(id="s07", setting="The living room, day three", cam=("in", 1.05),
         lines=[("mini", "Papa… paanchva Sunday chal raha hai. Koi dukaan khuli nahi… main bore ho gaya."),
                ("sheru", "Toh? Mazaa aa raha hai na?")]),
    dict(id="s08", setting="The kitchen, day five", cam=("in", 1.07),
         lines=[("sheru", "Ice cream khatam, bank band… salary atki hai."),
                ("mini", "Papa! Mujhe Monday wapas chahiye!"),
                ("sheru", "Bas. Beta ke liye… kuch bhi.")]),
    dict(id="s09", setting="Back in the glass office", cam=("in", 1.06),
         lines=[("lomdi", "Refund? No-refund clause, boss! Monday wapas lene ka charge… Arabo, kharbo, tarbo, tadap-tadap ke maran Trillion Dollar!"),
                ("sheru", "Itne paise toh main chai ke biscuit mein kharch kar deta hoon. Cut karo.")]),
    dict(id="s10", setting="The street outside the villa", cam=("out", 1.05),
         lines=[("mini", "Monday wapas aa gaya! Chalo school!"),
                ("sheru", "Isliye bolta hoon — Sheru Bhai ki barabari koi nahi kar sakta!")]),
]

if __name__ == "__main__":
    n = sum(len(s["lines"]) for s in SCENES)
    print("%d scenes, %d lines" % (len(SCENES), n))
    for s in SCENES:
        for who, text in s["lines"]:
            print("  %s  %-9s %s" % (s["id"], who, text[:64]))
