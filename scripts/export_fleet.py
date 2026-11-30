"""Export the 64-account combined fleet for the console.

The main console reads `console/src/data/fleet.json` plus one compact bundle per
account under `console/src/data/fleet/`. The curated sixteen-account bundles stay
in `console/src/data/` as regression fixtures and supply the Drift sample.

Bundle compaction: the registry lives once in `fleet.json`, route `steps` are
rebuilt in the console from the edge list, and the duplicate `signature` route is
dropped. That keeps 64 graphs inside the ship budget without a second schema.
"""

from __future__ import annotations

import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from apsis import observed, paths as pathmod, report  # noqa: E402
from apsis.graph import build  # noqa: E402
from apsis.scale import account_files, resolve_fleet  # noqa: E402
from apsis.sever import minimum_edge_cut  # noqa: E402
from apsis.techniques import TECHNIQUES, registry  # noqa: E402
from apsis.world import load_scenario  # noqa: E402

FLEET = resolve_fleet(os.path.join(ROOT, "scenarios", "fleet-scale"))
OUT = os.path.join(ROOT, "console", "src", "data", "fleet")
SUMMARY = os.path.join(ROOT, "console", "src", "data", "fleet.json")
EVENTS = os.path.join(FLEET, "cloudtrail-scale.ndjson.gz")


def compact(bundle: dict) -> dict:
    bundle.pop("registry", None)
    bundle.pop("signature", None)
    for group in bundle.get("paths", {}).values():
        for route in group:
            route.pop("steps", None)
    return bundle


def main() -> int:
    os.makedirs(OUT, exist_ok=True)
    files = account_files(FLEET)
    surveys = []
    trackers = {}
    rows = []
    totals = {
        "accounts": 0,
        "identities": 0,
        "edges": 0,
        "routes": 0,
        "cut": 0,
        "events": 0,
        "observedEdges": 0,
        "observedRoutes": 0,
        "primitives": len(TECHNIQUES),
    }

    for path in files:
        key = os.path.basename(os.path.dirname(path))
        survey = build(load_scenario(path))
        surveys.append((key, survey))
        trackers[survey.scenario.account_id] = observed.Overlay(survey)

    for event in observed.iter_events(EVENTS):
        tracker = trackers.get(observed.account_of(event))
        if tracker is not None:
            tracker.mark(event)
            totals["events"] += 1
        else:
            totals["events"] += 1

    for index, (key, survey) in enumerate(surveys):
        result = trackers[survey.scenario.account_id].finish()
        routes = pathmod.all_paths(survey, limit=4)
        route_count = sum(len(group) for group in routes.values())
        bundle = compact(report.web_bundle(survey, limit=4))
        severity = ("critical", "high", "medium")[index % 3]
        bundle["scenario"]["severity"] = severity
        bundle["scenario"]["title"] = "%s / %s" % (
            bundle["scenario"]["title"].replace("Fleet account ", "Fleet "),
            survey.scenario.region,
        )
        with open(os.path.join(OUT, "%s.json" % key), "w", encoding="utf-8", newline="\n") as handle:
            json.dump(bundle, handle, separators=(",", ":"))
            handle.write("\n")
        rows.append({
            "key": key,
            "title": bundle["scenario"]["title"],
            "accountId": survey.scenario.account_id,
            "region": survey.scenario.region,
            "severity": severity,
            "stats": bundle["stats"],
            "routes": route_count,
            "cut": minimum_edge_cut(survey).size,
            "observedEdges": len(result.edges),
            "observedRoutes": len(result.routes),
        })
        totals["accounts"] += 1
        totals["identities"] += len(survey.world.identities)
        totals["edges"] += len(survey.edges)
        totals["routes"] += route_count
        totals["cut"] += minimum_edge_cut(survey).size
        totals["observedEdges"] += len(result.edges)
        totals["observedRoutes"] += len(result.routes)

    summary = {
        "generated": report.datetime.datetime.now(report.datetime.timezone.utc).isoformat(timespec="seconds"),
        "engine": {"name": "apsis", "version": report.VERSION},
        "label": "synthetic",
        "fixture": "fleet-combined",
        "totals": totals,
        "registry": registry(),
        "scenarios": rows,
    }
    with open(SUMMARY, "w", encoding="utf-8", newline="\n") as handle:
        json.dump(summary, handle, separators=(",", ":"))
        handle.write("\n")
    print("wrote %d fleet bundles and fleet.json" % len(rows))
    print("totals", totals)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
