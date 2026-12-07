"""App Store 6.9" frames (1320x2868), flat and high contrast, from the REAL captures in ../launch-pack/raw-screens.

    python compose_v3.py            # needs Pillow

Only a headline and rounded corners are added. No bezel, no 3D, no gradients: the game's own dark editorial UI does the talking (Apple 2.3.7).
Colors and type follow docs/design/DESIGN.md (OLED black, amber, system font). Set STORE_OUT to write somewhere other than this folder."""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "..", "launch-pack", "raw-screens")
W, H = 1320, 2868
BG, CREAM, GOLD = (0, 0, 0), (245, 245, 247), (255, 159, 10)
HAIRLINE = (44, 44, 46)
OUT = os.environ.get("STORE_OUT", HERE)
SERIF = SANS = "/System/Library/Fonts/SFNS.ttf"  # system font (SF), Bold instance

# (raw file, output name, headline line 1, headline line 2 in gold)
SETS = {
    "en": [("01", "01-two-clues", "Two clues.", "One film."),
           ("02", "02-reverse-frame", "Name the", "shared star."),
           ("03", "03-daily-reel", "A new board", "every day."),
           ("04", "04-instant-search", "850+ films.", "Instant search."),
           ("05", "05-offline", "No account.", "No signal needed."),
           ("06", "06-choose-opponent", "Pick your rival.", "Read their style.")],
    "tr": [("01", "01-iki-ipucu", "İki ipucu.", "Tek film."),
           ("02", "02-ters-kadraj", "Ortak yıldızı", "bul."),
           ("03", "03-gunun-kadraji", "Her gün", "yeni tahta."),
           ("04", "04-aninda-arama", "850+ film.", "Anında arama."),
           ("05", "05-cevrimdisi", "Hesap yok.", "Sinyal gerekmez."),
           ("06", "06-rakibini-sec", "Rakibini seç.", "Tarzını çöz.")],
}


def font(path, size):
    f = ImageFont.truetype(path, size)
    try:
        f.set_variation_by_name("Bold")
    except Exception:
        pass
    return f


def frame(lang, raw_id, name, l1, l2, size):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # brand mark: the app icon itself, small, centred (no wordmark text)
    mark = Image.open(os.path.join(HERE, "icon-mark.png")).convert("RGB").resize((112, 112), Image.LANCZOS)
    mm = Image.new("L", (112, 112), 0)
    ImageDraw.Draw(mm).rounded_rectangle((0, 0, 111, 111), 25, fill=255)
    img.paste(mark, ((W - 112) // 2, 92), mm)
    hf = font(SERIF, size)
    y = 250
    d.text(((W - d.textlength(l1, font=hf)) / 2, y), l1, font=hf, fill=CREAM)
    d.text(((W - d.textlength(l2, font=hf)) / 2, y + int(size * 1.22)), l2, font=hf, fill=GOLD)
    top = y + int(size * 2.45) + 60
    shot = Image.open(os.path.join(RAW, lang, raw_id + ".png")).convert("RGB")
    pw = 1180
    ph = int(shot.size[1] * pw / shot.size[0])
    shot = shot.resize((pw, ph), Image.LANCZOS)
    x = (W - pw) // 2
    # Compact duel captures (01/02): show as a complete 4-corner rounded card with zero dead void!
    if ph < H - top - 40:
        top = top + (H - top - ph) // 2 - 20
        mask = Image.new("L", (pw, ph), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, pw - 1, ph - 1), 92, fill=255)
        border = Image.new("RGB", (pw + 8, ph + 8), HAIRLINE)
        bm = Image.new("L", (pw + 8, ph + 8), 0)
        ImageDraw.Draw(bm).rounded_rectangle((0, 0, pw + 7, ph + 7), 96, fill=255)
    else:
        mask = Image.new("L", (pw, ph), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, pw - 1, ph + 400), 96, fill=255)
        border = Image.new("RGB", (pw + 8, ph + 8), HAIRLINE)
        bm = Image.new("L", (pw + 8, ph + 8), 0)
        ImageDraw.Draw(bm).rounded_rectangle((0, 0, pw + 7, ph + 408), 100, fill=255)
    img.paste(border, (x - 4, top - 4), bm)
    img.paste(shot, (x, top), mask)
    out_dir = os.path.join(OUT, lang)
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, name + ".png")
    img.save(path, optimize=True)
    print("wrote", path)

    # Also emit 1206x2622 RGB for App Store Connect medium Dynamic Island slot (ASC_RUNBOOK.md §3)
    out_med = os.path.join(OUT, f"{lang}-1206x2622")
    os.makedirs(out_med, exist_ok=True)
    med_path = os.path.join(out_med, name + ".png")
    img.resize((1206, 2622), Image.LANCZOS).save(med_path, optimize=True)
    print("wrote", med_path)


def common_size(items):
    """One headline size for the whole set: the largest that fits the widest line with generous side margins."""
    probe = ImageDraw.Draw(Image.new("RGB", (W, 10)))
    size = 156
    while size > 60 and max(probe.textlength(t, font=font(SERIF, size)) for it in items for t in (it[2], it[3])) > W - 240:
        size -= 2
    return size


if __name__ == "__main__":
    for lang, items in SETS.items():
        size = common_size(items)
        print(lang, "headline size", size)
        for item in items:
            frame(lang, *item, size)
