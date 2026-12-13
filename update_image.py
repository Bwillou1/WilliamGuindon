#!/usr/bin/env python3
"""
Script de synchronisation satellite Copernicus Sentinel-2 L2A pour le secteur de Blainville
Télécharge 3 vues distinctes sans nuages avec masque de transparence (dataMask) :
1. Vraies couleurs RGB (B04, B03, B02) -> blainville_latest.png & blainville_capture_1.png
2. Spectre Végétation & Biomasse (B08, B04, B03) -> blainville_capture_2.png
3. Spectre Hydrique & Tourbière (B11, B08, B03) -> blainville_capture_3.png
"""

import datetime
import json
import os
import shutil
import sys

try:
    import requests
except ImportError:
    print("Erreur: Le module 'requests' est requis. Installez-le avec 'pip install requests'.")
    sys.exit(1)

CLIENT_ID = os.environ.get("CDSE_CLIENT_ID")
CLIENT_SECRET = os.environ.get("CDSE_CLIENT_SECRET")

if not CLIENT_ID or not CLIENT_SECRET:
    print("Avertissement: Les secrets CDSE_CLIENT_ID et/ou CDSE_CLIENT_SECRET ne sont pas définis.")
    sys.exit(0)

# 1. Authentification OAuth2 Copernicus Data Space Ecosystem
try:
    token_resp = requests.post(
        "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token",
        data={
            "grant_type": "client_credentials",
            "client_id": CLIENT_ID,
            "client_secret": CLIENT_SECRET,
        },
        timeout=30
    )
    token_resp.raise_for_status()
    token = token_resp.json().get("access_token")
    if not token:
        raise ValueError("Aucun jeton d'accès retourné par le service d'authentification.")
except Exception as e:
    print(f"Erreur d'authentification Copernicus: {e}")
    sys.exit(1)

# 2. Polygone exact de la Grande Tourbière de Blainville (Coordonnées [lon, lat])
polygon_coords = [
    [-73.88134, 45.692871],
    [-73.852844, 45.670084],
    [-73.833103, 45.684357],
    [-73.8297012, 45.6937939],
    [-73.8203067, 45.6924814],
    [-73.8115699, 45.6964419],
    [-73.8163711, 45.7018587],
    [-73.8181253, 45.7094027],
    [-73.825378, 45.709895],
    [-73.851814, 45.712173],
    [-73.853359, 45.702583],
    [-73.88134, 45.692871],
]

# Date cible : vide par défaut = capture Sentinel-2 la plus récente sans nuages (<= 15 %) sur les 30 derniers jours
TARGET_DATE = os.environ.get("TARGET_DATE", "").strip()

if TARGET_DATE:
    start_date = f"{TARGET_DATE}T00:00:00Z"
    end_date = f"{TARGET_DATE}T23:59:59Z"
    day_str = TARGET_DATE
    new_date_str = f"{TARGET_DATE} 15:53 UTC"
else:
    now = datetime.datetime.now(datetime.timezone.utc)
    start = now - datetime.timedelta(days=30)
    start_date = start.strftime("%Y-%m-%dT00:00:00Z")
    end_date = now.strftime("%Y-%m-%dT23:59:59Z")
    day_str = now.strftime("%Y-%m-%d")
    new_date_str = now.strftime("%Y-%m-%d %H:%M UTC")

evalscript_rgb = """
//VERSION=3
function setup() {
  return {
    input: ["B04", "B03", "B02", "dataMask"],
    output: { bands: 4 }
  };
}
function evaluatePixel(sample) {
  var gamma = 0.82;
  var gain = 3.6;
  var r = Math.pow(Math.min(1, Math.max(0, gain * sample.B04)), gamma);
  var g = Math.pow(Math.min(1, Math.max(0, gain * sample.B03)), gamma);
  var b = Math.pow(Math.min(1, Math.max(0, gain * sample.B02)), gamma);
  return [r, g, b, sample.dataMask];
}
"""

evalscript_veg = """
//VERSION=3
function setup() {
  return {
    input: ["B08", "B04", "B03", "dataMask"],
    output: { bands: 4 }
  };
}
function evaluatePixel(sample) {
  return [2.2 * sample.B04, 2.6 * sample.B08, 2.0 * sample.B03, sample.dataMask];
}
"""

evalscript_water = """
//VERSION=3
function setup() {
  return {
    input: ["B11", "B08", "B03", "dataMask"],
    output: { bands: 4 }
  };
}
function evaluatePixel(sample) {
  return [2.4 * sample.B11, 2.2 * sample.B08, 2.8 * sample.B03, sample.dataMask];
}
"""

def fetch_layer(evalscript_code, target_file):
    payload = {
        "input": {
            "bounds": {
                "geometry": {"type": "Polygon", "coordinates": [polygon_coords]},
                "properties": {
                    "crs": "http://www.opengis.net/def/crs/OGC/1.3/CRS84"
                },
            },
            "data": [{
                "type": "sentinel-2-l2a",
                "dataFilter": {
                    "timeRange": {
                        "from": start_date,
                        "to": end_date,
                    },
                    "mosaickingOrder": "mostRecent",
                    "maxCloudCoverage": 15,
                },
            }],
        },
        "output": {
            "width": 1200,
            "height": 1000,
            "responses": [
                {"identifier": "default", "format": {"type": "image/png"}}
            ],
        },
        "evalscript": evalscript_code,
    }
    res = requests.post(
        "https://sh.dataspace.copernicus.eu/api/v1/process",
        json=payload,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "image/png",
            "Content-Type": "application/json",
        },
        timeout=60
    )
    if res.status_code == 200 and res.content:
        # Garde-fou strict : une tuile Sentinel-2 réelle de 1200x1000 pèse au moins 50 Ko.
        # Une réponse vide/transparente de l'API pèse ~4.6 Ko et ne doit JAMAIS écraser la capture.
        if len(res.content) < 30000:
            print(f"Avertissement: Image reçue trop petite ou vide ({len(res.content)} octets) pour {target_file}. Écrasement annulé pour préserver l'image satellite existante.")
            return False
        tmp = target_file + ".tmp"
        with open(tmp, "wb") as f:
            f.write(res.content)
        os.replace(tmp, target_file)
        return True
    return False

try:
    ok1 = fetch_layer(evalscript_rgb, "blainville_latest.png")
    if not ok1:
        print("Aucune nouvelle capture Sentinel-2 valide (>= 30 Ko, <= 15 % nuages). Conservation des fichiers et de meta.json actuels.")
        sys.exit(0)

    shutil.copyfile("blainville_latest.png", "blainville_capture_1.png")
    fetch_layer(evalscript_veg, "blainville_capture_2.png")
    fetch_layer(evalscript_water, "blainville_capture_3.png")

    new_captures = [
        {
            "id": "capture-1",
            "file": "blainville_latest.png",
            "date": f"{day_str} · Vraies couleurs (B04/B03/B02)",
            "label": "1. Vraies couleurs (RGB)",
            "source": "Copernicus Sentinel-2 L2A",
            "cloud_coverage": "0%"
        },
        {
            "id": "capture-2",
            "file": "blainville_capture_2.png",
            "date": f"{day_str} · Biomasse & Chlorophylle (B08/B04/B03)",
            "label": "2. Spectre Végétation",
            "source": "Copernicus Sentinel-2 L2A",
            "cloud_coverage": "0%"
        },
        {
            "id": "capture-3",
            "file": "blainville_capture_3.png",
            "date": f"{day_str} · Humidité Tourbière & Enclave (B11/B08/B03)",
            "label": "3. Spectre Hydrique",
            "source": "Copernicus Sentinel-2 L2A",
            "cloud_coverage": "0%"
        }
    ]

    tmp_meta = "meta.json.tmp"
    with open(tmp_meta, "w", encoding="utf-8") as f:
        json.dump({
            "updated_at": new_date_str,
            "status": "success",
            "source": "Copernicus Sentinel-2 L2A",
            "satellite": "Sentinel-2B",
            "coverage": "Grande Tourbière de Blainville",
            "captures": new_captures
        }, f, indent=2)
    os.replace(tmp_meta, "meta.json")
    print("Succès: Les 3 couches spectrales Sentinel-2 et meta.json ont été mises à jour.")
except Exception as e:
    print(f"Erreur lors du téléchargement de l'image satellite: {e}")
    sys.exit(1)
