#!/usr/bin/env python3
"""
Offline/Cron Overpass API Importer for Morocco Police & Gendarmerie Stations.
Never run on user devices; runs manually or via scheduled cron on the backend.
"""

from __future__ import annotations

import argparse
from collections import Counter
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import time
import urllib.error
import urllib.parse
import urllib.request

import mysql.connector

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
OVERPASS_QUERY = """
[out:json][timeout:120];
area["ISO3166-1"="MA"]["admin_level"="2"]->.morocco;
(
  node["amenity"="police"](area.morocco);
  way["amenity"="police"](area.morocco);
  relation["amenity"="police"](area.morocco);
);
out center tags meta;
""".strip()

CACHE_FILE = Path(__file__).resolve().parent / "cache" / "overpass_ma_latest.json"


def load_env(env_path: Path) -> None:
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip())


def fetch_overpass_with_cache(use_cache: bool, user_agent: str) -> dict:
    CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    if use_cache and CACHE_FILE.exists():
        print(f"Using cached Overpass response: {CACHE_FILE}")
        return json.loads(CACHE_FILE.read_text(encoding="utf-8"))

    payload = urllib.parse.urlencode({"data": OVERPASS_QUERY}).encode("utf-8")
    max_attempts = 3
    for attempt in range(1, max_attempts + 1):
        try:
            # Polite pause before querying Overpass API
            time.sleep(2.0 if attempt == 1 else attempt * 5.0)
            req = urllib.request.Request(
                OVERPASS_URL,
                data=payload,
                headers={"User-Agent": user_agent},
            )
            with urllib.request.urlopen(req, timeout=130) as resp:
                raw_text = resp.read().decode("utf-8")
                data = json.loads(raw_text)
                CACHE_FILE.write_text(raw_text, encoding="utf-8")
                print(f"Saved raw Overpass snapshot to {CACHE_FILE}")
                return data
        except (urllib.error.URLError, TimeoutError) as exc:
            print(f"Attempt {attempt}/{max_attempts} failed: {exc}")
            if attempt == max_attempts:
                if CACHE_FILE.exists():
                    print("Falling back to existing cached Overpass JSON...")
                    return json.loads(CACHE_FILE.read_text(encoding="utf-8"))
                raise


def classify_station_type(tags: dict[str, str]) -> str:
    """
    Classify using tag + name heuristics:
    - 'dgsn': Sûreté Nationale, Commissariat, Police
    - 'gendarmerie': Gendarmerie Royale, Brigade, Poste
    - 'unknown': default when unsure (never guess)
    """
    haystack = " ".join(
        str(tags.get(k, ""))
        for k in ("name", "name:fr", "name:ar", "operator", "official_name")
    ).lower()

    if any(
        kw in haystack
        for kw in (
            "gendarmerie royale",
            "gendarmerie",
            "brigade",
            "poste",
            "الدرك الملكي",
            "الدرك",
        )
    ):
        return "gendarmerie"

    if any(
        kw in haystack
        for kw in (
            "sûreté nationale",
            "surete nationale",
            "dgsn",
            "commissariat",
            "arrondissement de police",
            "préfecture de police",
            "prefecture de police",
            "police",
            "الدائرة الأمنية",
            "مفوضية الشرطة",
            "ولاية الأمن",
            "الأمن الوطني",
        )
    ):
        return "dgsn"

    return "unknown"


def normalize_element(el: dict) -> dict | None:
    osm_type = el.get("type")
    osm_id = el.get("id")
    if osm_type not in ("node", "way", "relation") or not osm_id:
        return None

    lat = el.get("lat") if el.get("lat") is not None else (el.get("center") or {}).get("lat")
    lon = el.get("lon") if el.get("lon") is not None else (el.get("center") or {}).get("lon")
    if lat is None or lon is None:
        return None

    tags: dict[str, str] = el.get("tags") or {}
    raw_name = (tags.get("name") or tags.get("name:fr") or tags.get("name:ar") or "").strip()
    name_ar = (tags.get("name:ar") or "").strip() or None
    name_fr = (tags.get("name:fr") or "").strip() or None
    operator = (tags.get("operator") or "").strip() or None
    phone = (
        tags.get("phone")
        or tags.get("contact:phone")
        or tags.get("emergency:phone")
        or ""
    ).strip() or None
    opening_hours = (tags.get("opening_hours") or "").strip() or None
    city = (
        tags.get("addr:city")
        or tags.get("is_in:city")
        or tags.get("addr:state")
        or ""
    ).strip()

    source_updated_at = el.get("timestamp") or datetime.now(timezone.utc).isoformat()

    return {
        "osm_type": osm_type,
        "osm_id": int(osm_id),
        "name": raw_name,
        "name_ar": name_ar,
        "name_fr": name_fr,
        "type": classify_station_type(tags),
        "operator": operator,
        "phone": phone,
        "opening_hours": opening_hours,
        "city": city,
        "latitude": round(float(lat), 6),
        "longitude": round(float(lon), 6),
        "source_updated_at": source_updated_at,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Import Morocco police stations into MySQL")
    parser.add_argument(
        "--from-cache",
        action="store_true",
        help="Read from local cached JSON instead of querying Overpass live",
    )
    args = parser.parse_args()

    load_env(Path(__file__).resolve().parents[1] / ".env")
    user_agent = os.getenv(
        "OVERPASS_USER_AGENT",
        "AminSafetyImporter/1.0 (+https://amin.example.ma)",
    )

    raw = fetch_overpass_with_cache(args.from_cache, user_agent)
    elements = raw.get("elements", [])
    records = [r for r in (normalize_element(el) for el in elements) if r is not None]

    conn = mysql.connector.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "3306")),
        database=os.getenv("DB_NAME", "amin_safety"),
        user=os.getenv("DB_USER", "amin_app"),
        password=os.getenv("DB_PASS", ""),
        charset="utf8mb4",
    )
    cur = conn.cursor()

    upsert_sql = """
        INSERT INTO stations (
          osm_type, osm_id, name, name_ar, name_fr, type,
          operator, phone, opening_hours, city, latitude, longitude, is_active
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 1)
        ON DUPLICATE KEY UPDATE
          name = VALUES(name),
          name_ar = VALUES(name_ar),
          name_fr = VALUES(name_fr),
          type = VALUES(type),
          operator = VALUES(operator),
          phone = VALUES(phone),
          opening_hours = VALUES(opening_hours),
          city = VALUES(city),
          latitude = VALUES(latitude),
          longitude = VALUES(longitude),
          is_active = 1
          -- Note: last_verified is intentionally untouched on re-import
    """

    seen_osm_keys: set[tuple[str, int]] = set()
    by_type: Counter[str] = Counter()
    by_city: Counter[str] = Counter()
    missing_name = 0
    missing_phone = 0

    for rec in records:
        if not rec["name"]:
            missing_name += 1
        if not rec["phone"]:
            missing_phone += 1

        by_type[rec["type"]] += 1
        by_city[rec["city"] or "(unspecified)"] += 1
        seen_osm_keys.add((rec["osm_type"], rec["osm_id"]))

        cur.execute(
            upsert_sql,
            (
                rec["osm_type"],
                rec["osm_id"],
                rec["name"],
                rec["name_ar"],
                rec["name_fr"],
                rec["type"],
                rec["operator"],
                rec["phone"],
                rec["opening_hours"],
                rec["city"],
                rec["latitude"],
                rec["longitude"],
            ),
        )

    # Mark stations absent from current OSM snapshot as inactive rather than deleting them
    cur.execute("SELECT id, osm_type, osm_id FROM stations WHERE is_active = 1")
    to_deactivate = [
        (row[0],)
        for row in cur.fetchall()
        if (row[1], int(row[2])) not in seen_osm_keys
    ]
    if to_deactivate:
        cur.executemany("UPDATE stations SET is_active = 0 WHERE id = %s", to_deactivate)

    conn.commit()
    cur.close()
    conn.close()

    print("\n=== Amin Morocco Stations Import Summary ===")
    print(f"Total imported/updated : {len(records)}")
    print(f"Marked inactive        : {len(to_deactivate)}")
    print(f"Missing name           : {missing_name}")
    print(f"Missing phone          : {missing_phone}")
    print("By type                :", dict(by_type))
    print("By city (top 15)       :", dict(by_city.most_common(15)))


if __name__ == "__main__":
    main()
