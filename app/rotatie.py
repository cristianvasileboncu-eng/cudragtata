# -*- coding: utf-8 -*-
"""Rotație: alege fundalul sau melodia folosită de cele mai puține ori.

Pozele și melodiile noi (0 folosiri) ies primele; apoi toate se folosesc pe rând,
ca să nu se repete aceleași de mai multe ori pe săptămână.
Evidența se ține în date/folosire_media.json (salvat pe GitHub de workflow).
"""
import json
import os
import threading

from .setari import DATE

FISIER = os.path.join(DATE, "folosire_media.json")
_lock = threading.Lock()


def _citeste():
    try:
        with open(FISIER, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def _scrie(d):
    tmp = FISIER + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1, sort_keys=True)
    os.replace(tmp, FISIER)


def alege(cai, tip, rng):
    """Alege din `cai` fișierul cel mai puțin folosit (la egalitate: la întâmplare) și îl numără."""
    if not cai:
        return None
    with _lock:
        d = _citeste()
        folosiri = d.setdefault(tip, {})
        nume = {c: os.path.basename(c) for c in cai}
        minim = min(folosiri.get(n, 0) for n in nume.values())
        candidati = [c for c in cai if folosiri.get(nume[c], 0) == minim]
        ales = rng.choice(sorted(candidati))
        folosiri[nume[ales]] = folosiri.get(nume[ales], 0) + 1
        # uităm fișierele care nu mai există (ex. melodii vechi șterse)
        d[tip] = {k: v for k, v in folosiri.items() if k in nume.values()}
        _scrie(d)
        return ales
