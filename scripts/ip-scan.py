#!/usr/bin/env python3
"""src/ içinde lisanssız film/dizi veri kaynağı izlerini (TMDB, OMDb, IMDb alanları) arar.

Çıkış kodu 1: iz bulundu. Testler (src/tests) taranmaz.
"""
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

IP_PATTERNS = [
    ("TMDB_CDN", re.compile(r"image\.tmdb\.org|api\.themoviedb\.org", re.I)),
    ("OMDB_API", re.compile(r"omdbapi\.com", re.I)),
    ("IMDB_RATING_FIELD", re.compile(r"\bimdbRating\b|\bimdbVotes\b|imdb\.com/title", re.I)),
]


def scan_ip():
    findings = []
    for dirpath, _, files in os.walk(os.path.join(ROOT, "src")):
        if "/tests" in dirpath:
            continue
        for fn in files:
            if not fn.endswith((".ts", ".tsx", ".json")):
                continue
            path = os.path.join(dirpath, fn)
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
            for label, rx in IP_PATTERNS:
                for m in rx.finditer(text):
                    findings.append((label, os.path.relpath(path, ROOT), m.group(0)))
    return findings


if __name__ == "__main__":
    hits = scan_ip()
    print(f"[IP Guard] lisanssız veri kaynağı izi: {len(hits)}")
    for label, path, match in hits[:10]:
        print(f"  ✗ {label}: {path}: {match}")
    sys.exit(1 if hits else 0)
