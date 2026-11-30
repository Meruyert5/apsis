"""Validate one fleet-scale run against the committed fixture shape.

Used by the `scale` CI job after `python -m apsis scale --out scale-run.json`.
The runtime and memory numbers are allowed to vary; the shape is not.
"""

from __future__ import annotations

import json
import sys

EXPECTED = {
    "accounts": 64,
    "identities": 1024,
    "edges": 1664,
    "routes": 512,
    "cut": 128,
    "primitives": 18,
}


def main(path: str) -> int:
    with open(path, "r", encoding="utf-8") as handle:
        payload = json.load(handle)
    totals = payload["totals"]
    failures = [
        "%s: %s != %s" % (key, totals.get(key), value)
        for key, value in EXPECTED.items()
        if totals.get(key) != value
    ]
    if payload["fixture"]["label"] != "synthetic":
        failures.append("fixture label is not synthetic")
    if payload["overlay"]["events"] != 500000:
        failures.append("overlay events: %s != 500000" % payload["overlay"]["events"])
    if payload["overlay"]["observedRoutes"] < 1:
        failures.append("no observed route")
    if len(payload.get("accounts", [])) != 64:
        failures.append("account rows: %s != 64" % len(payload.get("accounts", [])))
    if failures:
        print("scale check failed:")
        for failure in failures:
            print("  " + failure)
        return 1
    print(
        "scale ok / %d accounts / %d identities / %d routes / %d cut / "
        "%d events / %.2fs / %.1f MB"
        % (
            totals["accounts"],
            totals["identities"],
            totals["routes"],
            totals["cut"],
            payload["overlay"]["events"],
            payload["runtime"]["seconds"],
            payload["runtime"]["peakMemoryMb"],
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1] if len(sys.argv) > 1 else "scale-run.json"))
