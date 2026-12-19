"""Check the published snapshot using Python 3.10+."""
import json
from pathlib import Path

data = json.loads(Path("public/report.json").read_text(encoding="utf-8-sig"))

period = data["periods"]["90"]
now, prior = period["now"][0], period["prev"][0]
change = 100 * (now / prior - 1)
gap = data["wape"] - data["baseline"]
assert data["orders"] == 96220 and round(change, 2) == -9.66
assert round(gap, 2) == 6.18
print(f"90-day sales change {change:.2f}%")
print(f"Recorded WAPE gap {gap:.2f} percentage points in favor of the weekly baseline")
print(f"Repeat purchase rate {data['validation']['rate']:.2%}")
