#!/usr/bin/env python3
"""Mengunduh foto objek asli (Wikimedia Commons) untuk 50 produk seed NiagaGrid.

Membaca backend/prisma/seed-products.json lalu menimpa gambar di
backend/prisma/seed-assets/<32-hex>.jpg dengan foto produk 800x600 (JPEG).
Jalankan dari root repo: python3 scripts/fetch-seed-product-photos.py
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
JSON_IN = ROOT / "backend" / "prisma" / "seed-products.json"
ASSETS = ROOT / "backend" / "prisma" / "seed-assets"
CREDITS = ASSETS / "CREDITS.json"
UA = "NiagaGridSeed/1.0 (final project demo; contact: demo@niagagrid.local)"

QUERIES = {
    "ELK-HEADPHONE-A1F9": "over ear headphones",
    "ELK-LAMPU-B2C4": "LED desk lamp",
    "ELK-LAMPUTIDUR-E3A0": "bedside table lamp",
    "ELK-SPEAKER-E1A1": "bluetooth speaker",
    "ELK-POWERBANK-E2B2": "power bank charger",
    "ELK-EARBUDS-E3C3": "wireless earbuds",
    "ELK-SMARTWATCH-E4D4": "smartwatch",
    "ELK-KEYBOARD-E5E5": "mechanical keyboard",
    "ELK-MOUSE-E6F6": "computer mouse",
    "ELK-CHARGER-E7A7": "USB power adapter charger",
    "ELK-KABEL-E8B8": "USB cable",
    "ELK-MONITOR-E9C9": "computer monitor",
    "ELK-WEBCAM-E0D0": "webcam camera",
    "ELK-MIC-E1E0": "condenser microphone",
    "ELK-TRIPOD-E2F0": "camera tripod",
    "ELK-KIPAS-E4B0": "desk fan",
    "ELK-VACUUM-E5C0": "vacuum cleaner",
    "FSN-KEMEJA-C3D8": "plaid flannel shirt",
    "FSN-KAOS-F1A1": "white t-shirt",
    "FSN-BOMBER-F2B2": "bomber jacket",
    "FSN-HOODIE-F3C3": "hoodie sweatshirt",
    "FSN-CHINO-F4D4": "chino trousers",
    "FSN-DRESS-F5E5": "floral dress",
    "FSN-BLOUSE-F6F6": "blouse women clothing",
    "FSN-BLAZER-F7A7": "blazer jacket",
    "FSN-ROK-F8B8": "pleated skirt",
    "FSN-JOGGER-F9C9": "jogger pants",
    "FSN-SNEAKERS-F0D0": "white sneakers",
    "FSN-SANDAL-F1E0": "leather sandals",
    "FSN-LOAFER-F2F0": "loafer shoes",
    "FSN-RANSEL-F3A0": "laptop backpack",
    "FSN-TOTE-F4B0": "canvas tote bag",
    "FSN-TOPI-F5C0": "baseball cap hat",
    "FSN-KAOSKAKI-F6D0": "socks",
    "RMT-RAK-D4E2": "metal shelving unit",
    "RMT-MEJA-G1A1": "folding table furniture",
    "RMT-KURSI-G2B2": "wooden chair furniture",
    "RMT-RAKBUKU-G3C3": "bookcase furniture",
    "RMT-WADAH-G4D4": "food storage containers kitchen",
    "RMT-PENGGORENGAN-G5E5": "frying pan kitchen",
    "RMT-PANCI-G6F6": "stainless steel cooking pot",
    "RMT-TEKOP-G7A7": "coffee kettle",
    "RMT-TUMBLER-G8B8": "vacuum tumbler bottle",
    "RMT-SENDOK-G9C9": "stainless steel cutlery",
    "RMT-LAMPUGANTUNG-G0D0": "hanging pendant lamp",
    "RMT-POT-G1E0": "ceramic plant pot",
    "RMT-VAS-G2F0": "flower vase",
    "RMT-HANGER-G3A0": "clothes hangers",
    "RMT-TEMPATSAMPAH-G4B0": "pedal trash can",
    "RMT-HANDUK-G5C0": "folded towels",
}

PREFERRED_TITLES = {
    "ELK-LAMPU-B2C4": "Retro desk lamp.jpg",
    "ELK-WEBCAM-E0D0": "Logitech Brio 301 webcam HS1.jpg",
    "ELK-VACUUM-E5C0": "Vacuum cleaner.jpg",
    "FSN-BLOUSE-F6F6": "Blouse MET CI45.91.3 F.jpg",
    "RMT-MEJA-G1A1": "Folding card table (table de jeu brisée en angle) MET DP221075.jpg",
    "RMT-RAKBUKU-G3C3": "Ikea Billy bookcase.jpg",
    "RMT-PANCI-G6F6": "Stock Pot.jpg",
    "RMT-PENGGORENGAN-G5E5": "Eggplant roasting on a frying pan.jpg",
    "RMT-SENDOK-G9C9": "BLW Cutlery Set.jpg",
    "RMT-VAS-G2F0": "Keramik Vase BW 2026-04-04 18-45-36.jpg",
    "RMT-HANGER-G3A0": "Wooden coat hangers.jpg",
    "ELK-KABEL-E8B8": "USB cable.jpg",
    "FSN-TOPI-F5C0": "Baseball cap.jpg",
    "FSN-JOGGER-F9C9": "Joggers.jpg",
    "RMT-TEKOP-G7A7": "French press.jpg",
    "RMT-WADAH-G4D4": "Food container.jpg",
    "RMT-PENGGORENGAN-G5E5": "Circulon.jpg",
    "RMT-KURSI-G2B2": "Michael thonet, sedia, 1836-40.JPG",
    "ELK-POWERBANK-E2B2": "Powerbank.jpg",
    "FSN-JOGGER-F9C9": "Grijze joggingbroek met aan rechterzijde over gehele lengte een zwarte streep, merk “Nautica”, met origineel kartonnen merklabel, objectnr 76171-1-2(1).JPG",
    "FSN-KAOSKAKI-F6D0": "3 paar Unieke Katten sokken.jpg",
    "RMT-WADAH-G4D4": "Food container.jpg",
    "RMT-PENGGORENGAN-G5E5": "Frying Pan 1 2019-03-21.jpg",
    "RMT-TEKOP-G7A7": "French press.jpg",
    "RMT-SENDOK-G9C9": "Cutlery.jpg",
}

SKIP_WORDS = (
    "logo", "icon", "map", "diagram", "chart", "drawing", "poster", "stamp",
    "coin", "flag", "coat of arms", "screenshot", "svg", "pdf", "book",
    "illustration", "painting", "museum", "dressmaker", "amiga",
    "fitzwilliam", "matisse", "advertisement", "newspaper", " baby ",
    " met ", "closet", "catalog",
)
STOPWORDS = {
    "with", "from", "and", "the", "for", "photo", "product", "dan", "yang",
}

def http_get(url: str, timeout: int = 25) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return res.read()

def search_candidates(query: str) -> list[dict]:
    url = (
        "https://commons.wikimedia.org/w/rest.php/v1/search/page?q="
        + urllib.parse.quote(query)
        + "&limit=12"
    )
    data = json.loads(http_get(url, 25).decode("utf-8"))
    pages = data.get("pages", [])
    tokens = [
        token for token in re.findall(r"[a-z0-9]+", query.lower())
        if len(token) >= 3 and token not in STOPWORDS
    ]
    candidates = []
    for order, page in enumerate(pages):
        title = page.get("title", "")
        low = title.lower()
        if not re.search(r"\.(jpe?g|png|webp)$", low):
            continue
        if any(word in low for word in SKIP_WORDS):
            continue
        thumb = page.get("thumbnail", {}).get("url", "")
        if not thumb:
            continue
        score = 0
        for token in tokens:
            if token in low or (token.endswith("s") and token[:-1] in low):
                score += 1
        if tokens and score == 0:
            continue

        high = re.sub(r"/\d+px-", "/960px-", thumb.split("?")[0])
        candidates.append(
            {
                "title": title,
                "url": high,
                "source": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
                "score": score,
                "order": order,
            }
        )
    candidates.sort(key=lambda item: (-item["score"], item["order"]))
    return candidates

def process_and_save(raw: bytes, destination: Path) -> bool:
    try:
        image = Image.open(io.BytesIO(raw))
        image.load()
    except Exception:
        return False
    if min(image.size) < 300:
        return False
    if image.mode in ("RGBA", "LA", "P"):
        rgba = image.convert("RGBA")
        bg = Image.new("RGB", rgba.size, (244, 242, 239))
        bg.paste(rgba, mask=rgba.split()[-1])
        image = bg
    else:
        image = image.convert("RGB")
    fitted = ImageOps.fit(image, (800, 600), method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
    fitted.save(destination, "JPEG", quality=82, optimize=True)
    return True

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default="", help="Daftar SKU dipisah koma (hanya proses SKU ini)")
    args = parser.parse_args()
    only = {sku.strip() for sku in args.only.split(",") if sku.strip()}

    products = json.loads(JSON_IN.read_text())
    if only:
        products = [product for product in products if product["sku"] in only]
    credits = {}
    if CREDITS.exists():
        credits = json.loads(CREDITS.read_text())
    failed = []
    for index, product in enumerate(products, 1):
        sku = product["sku"]
        filename = f"{hashlib.sha256(sku.encode()).hexdigest()[:32]}.jpg"
        dest = ASSETS / filename
        ok = False

        preferred = PREFERRED_TITLES.get(sku)
        if preferred:
            try:
                url = (
                    "https://commons.wikimedia.org/wiki/Special:FilePath/"
                    + urllib.parse.quote(preferred)
                    + "?width=960"
                )
                raw = http_get(url, 35)
                if process_and_save(raw, dest):
                    credits[filename] = {
                        "sku": sku,
                        "title": f"File:{preferred}",
                        "source": "https://commons.wikimedia.org/wiki/File:" + urllib.parse.quote(preferred.replace(" ", "_")),
                    }
                    ok = True
                    print(f"[{index}/{len(products)}] {sku} <- File:{preferred}")
            except Exception as exc:
                print(f"[{index}/{len(products)}] {sku}: preferred gagal ({exc})")

        if not ok:
            query = QUERIES.get(sku)
            if not query:
                failed.append((sku, "no query"))
                continue
            candidates = []
            try:
                candidates = search_candidates(query)
                if not candidates:
                    time.sleep(1.5)
                    candidates = search_candidates(query + " product")
            except Exception as exc:
                print(f"[{index}/{len(products)}] {sku}: search error {exc}")
            for candidate in candidates[:6]:
                try:
                    raw = http_get(candidate["url"], 30)
                    if process_and_save(raw, dest):
                        credits[filename] = {
                            "sku": sku,
                            "title": candidate["title"],
                            "source": candidate["source"],
                        }
                        ok = True
                        print(f"[{index}/{len(products)}] {sku} <- {candidate['title'][:70]}")
                        break
                except Exception:
                    continue
                time.sleep(0.15)
            if not ok:
                failed.append((sku, query))
                print(f"[{index}/{len(products)}] {sku}: GAGAL ({query})")
            time.sleep(0.35)

    CREDITS.write_text(json.dumps(credits, ensure_ascii=False, indent=2) + "\n")
    print(f"Selesai: {len(products) - len(failed)}/{len(products)} berhasil. Gagal: {failed}")

if __name__ == "__main__":
    main()
