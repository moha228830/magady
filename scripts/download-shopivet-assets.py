"""Download every image listed in docs/research/shopivet/asset-map.json into public/.

    python scripts/download-shopivet-assets.py
"""
import json
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
amap = json.loads((ROOT / "docs/research/shopivet/asset-map.json").read_text(encoding="utf-8"))
ok = fail = 0
for url, local in amap.items():
    dest = ROOT / "public" / local.lstrip("/")
    if dest.exists() and dest.stat().st_size > 0:
        ok += 1
        continue
    dest.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(4):
        try:
            # ask for the original format so the extension matches the bytes
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Accept": "image/png,image/jpeg,image/svg+xml,*/*;q=0.1"})
            with urllib.request.urlopen(req, timeout=60) as r:
                dest.write_bytes(r.read())
            ok += 1
            break
        except Exception as e:  # noqa: BLE001
            time.sleep(3 * (attempt + 1))
    else:
        fail += 1
        print("FAILED", url)
    time.sleep(0.3)
print(f"downloaded {ok}, failed {fail}")
