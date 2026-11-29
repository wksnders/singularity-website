#!/usr/bin/env python3
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MASTERS = ROOT / "private" / "brand-icons"
OUT = ROOT / "private" / "assets" / "brands"
OUT_ROGUE = ROOT / "private" / "assets" / "rogue-ai"

# Not 256: the masters are not in git, and 256 softens the halftone at 3x.
SIZE = 384
# A quantised PNG is 3x smaller than WebP for these marks: measure before switching.
COLOURS = 64
# LuX's ring is a full-spectrum gradient and bands badly at 64.
COLOURS_BY_SLUG = {"lux-vault": 160}

# Unannounced brands stay out: an uploaded mark is public even if nothing links to it.
SLUGS = {

    "Scrap Brigade": "scrap-brigade",
    "Benobasa's Fist": "benobasas-fist",
    "Chaos Verve": "chaos-verve",
    "Mega Byte": "mega-byte",

    "Bloom and Never": "bloom-and-never",
    "Ark Totem": "ark-totem",
    "Feralesque": "feralesque",
    "De-Crypt": "de-crypt",

    "Infinite Divine": "infinite-divine",
    "Onryoki Noh": "onryoki-noh",
    "Zodiac Reliquary": "zodiac-reliquary",
    "Forbidden Archives": "forbidden-archives",

    "Data Nation": "data-nation",
    "Hostile Rewrite": "hostile-rewrite",
    "Endless Chain": "endless-chain",
    "Masquerade": "masquerade",

    "Lux": "lux-vault",

    "Common": "common",
}

ROGUE_SLUGS = {
    "Calebrena": "calebrena",
    "Invader": "invader",
    "Paths of Terminus": "paths-of-terminus",
}


def build() -> None:
    if not MASTERS.is_dir():
        raise SystemExit(
            f"no masters at {MASTERS}\n"
            "They are deliberately not in git — fetch them from the art library first."
        )

    total = 0
    count = 0
    for slugs, out in ((SLUGS, OUT), (ROGUE_SLUGS, OUT_ROGUE)):
        out.mkdir(parents=True, exist_ok=True)
        for name, slug in sorted(slugs.items()):
            master = MASTERS / f"{name}.png"
            if not master.exists():
                raise SystemExit(f"missing master: {master}")

            art = Image.open(master).convert("RGBA")
            art = art.crop(art.split()[3].getbbox())

            width, height = art.size
            side = max(width, height)
            square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
            square.paste(art, ((side - width) // 2, (side - height) // 2))

            square.resize((SIZE, SIZE), Image.LANCZOS).quantize(
                colors=COLOURS_BY_SLUG.get(slug, COLOURS), method=Image.FASTOCTREE
            ).save(out / f"{slug}.png", "PNG", optimize=True)

            size = (out / f"{slug}.png").stat().st_size
            total += size
            count += 1
            print(f"{slug:<20} {size // 1024:>3} KB")

    print(f"{'TOTAL':<20} {total // 1024:>3} KB  ({count} marks)")


if __name__ == "__main__":
    build()
