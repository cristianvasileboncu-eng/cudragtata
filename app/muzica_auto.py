# -*- coding: utf-8 -*-
"""Muzică nouă în fiecare săptămână, GRATUIT și legal.

Caută pe Wikimedia Commons înregistrări de pian clasic aflate în DOMENIUL PUBLIC
(multe sunt făcute de Musopen) și descarcă câteva piese noi:
- acceptă doar licențe „Public domain”, „CC0” sau „Public Domain Mark”;
- nu descarcă de două ori aceeași piesă (evidența: date/muzica.json);
- le convertește în MP3 cu volum egalizat și le pune în assets/muzica/auto_*.mp3;
- păstrează cel mult `maxim_piese` piese automate (cele mai vechi se șterg);
- scrie sursa și licența fiecărei piese în assets/muzica/SURSE.md.

Pornire: python -m app.cli muzica
"""
import json
import os
import re
import subprocess
import tempfile
import time
import urllib.parse
import urllib.request

from .setari import ASSETS, DATE, config, log

API = "https://commons.wikimedia.org/w/api.php"
UA = "CuDragTataMuzica/1.0 (https://cudragtata.ro; muzica de fundal din domeniul public)"
EVIDENTA = os.path.join(DATE, "muzica.json")
MUZICA = os.path.join(ASSETS, "muzica")

IMPLICIT = {
    "activ": True,
    "pe_saptamana": 2,
    "maxim_piese": 20,
    "durata_min_sec": 60,
    "durata_max_sec": 900,
    "cautari": [
        "Musopen Chopin nocturne",
        "Musopen Satie Gymnopedie",
        "Musopen Satie Gnossienne",
        "Musopen Debussy Clair de lune",
        "Musopen Schumann Traumerei",
        "Musopen Schubert Impromptu",
        "Musopen Chopin prelude",
        "Musopen Beethoven Moonlight sonata adagio",
        "Musopen Mendelssohn Song without words",
        "Musopen Grieg Lyric pieces",
        "Musopen Mozart piano sonata andante",
        "Musopen Liszt Consolation",
    ],
    # cuvinte care NU ne trebuie (orchestră, voce, piese agitate)
    "exclude": ["symphony", "orchestra", "choir", "chorus", "opera", "aria", "march", "allegro con brio",
                "presto", "violin concerto", "cello concerto", "voice", "soprano", "tenor"],
}

LICENTE_OK = ("public domain", "cc0", "pdm", "cc-pd", "domaine public", "dominio público")


def setari():
    s = dict(IMPLICIT)
    s.update(config().get("muzica_auto", {}))
    return s


def licenta_ok(text):
    t = (text or "").lower()
    if "cc by" in t or "cc-by" in t or "gfdl" in t or "all rights" in t:
        return False
    return any(k in t for k in LICENTE_OK)


def curata_html(text):
    return re.sub(r"<[^>]+>", "", text or "").strip()


def slug(titlu):
    t = titlu.split(":", 1)[-1].rsplit(".", 1)[0].lower()
    t = re.sub(r"[^a-z0-9]+", "-", t).strip("-")
    return t[:60] or "piesa"


def evidenta():
    try:
        with open(EVIDENTA, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"piese": []}


def salveaza_evidenta(e):
    tmp = EVIDENTA + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(e, f, ensure_ascii=False, indent=1)
    os.replace(tmp, EVIDENTA)


def cere_json(params, deschide=urllib.request.urlopen):
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with deschide(req, timeout=60) as r:
        return json.loads(r.read().decode("utf-8"))


def cauta(text, deschide=urllib.request.urlopen):
    """Întoarce candidați: {titlu, url, pagina, licenta, autor}."""
    date = cere_json({
        "action": "query", "format": "json", "formatversion": "2",
        "generator": "search", "gsrnamespace": "6", "gsrlimit": "25",
        "gsrsearch": f"{text} filetype:audio",
        "prop": "imageinfo", "iiprop": "url|mime|extmetadata",
        "iiextmetadatafilter": "LicenseShortName|Artist|UsageTerms",
    }, deschide)
    rez = []
    for p in (date.get("query") or {}).get("pages", []):
        info = (p.get("imageinfo") or [{}])[0]
        meta = info.get("extmetadata") or {}
        lic = (meta.get("LicenseShortName") or {}).get("value", "")
        rez.append({
            "titlu": p.get("title", ""),
            "url": info.get("url", ""),
            "pagina": info.get("descriptionurl", ""),
            "mime": info.get("mime", ""),
            "licenta": curata_html(lic),
            "autor": curata_html((meta.get("Artist") or {}).get("value", ""))[:120],
        })
    return rez


def potrivit(c, s, deja):
    t = c["titlu"].lower()
    if not c["url"] or not c["mime"].startswith(("audio/", "application/ogg", "video/webm")):
        return False
    if c["titlu"] in deja:
        return False
    if not licenta_ok(c["licenta"]):
        return False
    if any(x in t for x in s["exclude"]):
        return False
    return True


def durata(cale):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", cale],
                         capture_output=True, text=True)
    try:
        return float(out.stdout.strip())
    except ValueError:
        return 0.0


def descarca_si_converteste(c, tinta, s, deschide=urllib.request.urlopen):
    with tempfile.TemporaryDirectory() as tmp:
        sursa = os.path.join(tmp, "sursa")
        req = urllib.request.Request(c["url"], headers={"User-Agent": UA})
        with deschide(req, timeout=180) as r, open(sursa, "wb") as f:
            while True:
                bucata = r.read(1 << 16)
                if not bucata:
                    break
                f.write(bucata)
        d = durata(sursa)
        if not (s["durata_min_sec"] <= d <= s["durata_max_sec"]):
            log(f"Muzică sărită (durată {d:.0f}s): {c['titlu']}")
            return False
        # MP3 stereo, volum egalizat, liniște tăiată la început
        r = subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error", "-i", sursa,
                            "-af", "silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-18:TP=-2",
                            "-ac", "2", "-ar", "44100", "-b:a", "160k", tinta], capture_output=True, text=True)
        if r.returncode != 0 or not os.path.exists(tinta):
            log(f"Nu am putut converti: {c['titlu']} ({r.stderr.strip()[:200]})", "WARN")
            return False
    return True


def scrie_surse(e):
    linii = ["# Surse muzică automată", "",
             "Piese descărcate automat de pe Wikimedia Commons, doar cu licență de domeniu public.", ""]
    for p in e["piese"]:
        if p.get("sters"):
            continue
        linii.append(f"- `{p['fisier']}` — {p['titlu']} — licență: {p['licenta']} — {p['pagina']}")
    with open(os.path.join(MUZICA, "SURSE.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(linii) + "\n")


def curata_vechi(e, maxim):
    active = [p for p in e["piese"] if not p.get("sters")]
    for p in active[:max(0, len(active) - maxim)]:
        cale = os.path.join(MUZICA, p["fisier"])
        if os.path.exists(cale):
            os.remove(cale)
        p["sters"] = True
        log(f"Melodie veche scoasă din rotație: {p['fisier']}")


def ruleaza(deschide=urllib.request.urlopen, pauza=1.0):
    s = setari()
    if not s.get("activ", True):
        log("Muzica automată e oprită în config.json.")
        return 0
    os.makedirs(MUZICA, exist_ok=True)
    e = evidenta()
    deja = {p["titlu"] for p in e["piese"]}
    noi = 0
    for text in s["cautari"]:
        if noi >= s["pe_saptamana"]:
            break
        try:
            candidati = cauta(text, deschide)
        except Exception as ex:
            log(f"Căutare eșuată „{text}”: {ex}", "WARN")
            continue
        for c in candidati:
            if noi >= s["pe_saptamana"]:
                break
            if not potrivit(c, s, deja):
                continue
            nume = f"auto_{slug(c['titlu'])}.mp3"
            try:
                ok = descarca_si_converteste(c, os.path.join(MUZICA, nume), s, deschide)
            except Exception as ex:
                log(f"Descărcare eșuată {c['titlu']}: {ex}", "WARN")
                ok = False
            deja.add(c["titlu"])
            e["piese"].append({**{k: c[k] for k in ("titlu", "pagina", "licenta", "autor")},
                               "fisier": nume, "data": time.strftime("%Y-%m-%d"), "sters": not ok})
            if ok:
                noi += 1
                log(f"Melodie nouă: {nume} ({c['licenta']})")
            time.sleep(pauza)  # politicos cu serverele Wikimedia
    curata_vechi(e, s["maxim_piese"])
    salveaza_evidenta(e)
    scrie_surse(e)
    log(f"Muzică: {noi} piese noi săptămâna asta.")
    return noi
