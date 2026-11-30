"""Fleet-scale runs.

The curated sixteen-account fleet is a reading fixture: small enough to inspect
by hand. This module measures the other question a reviewer asks: does the same
engine still behave at 64 accounts, 1,024 identities and a 500,000-event
CloudTrail stream?

The `fleet-scale` directory is intentionally not a regular scenario: the CLI's
`export --all` only walks directories that contain an `account.json`, so the
scale tier can live beside the curated fleet without changing the dashboard's
sixteen-account data. Run it with `apsis scale`.
"""

from __future__ import annotations

import datetime
import json
import os
import platform
import sys
import time
import tracemalloc
from typing import Any, Dict, List, Optional, Tuple

from . import __version__, observed as observed_mod, paths as pathmod
from .graph import build, Survey
from .sever import minimum_edge_cut
from .techniques import TECHNIQUES
from .world import load_scenario


def resolve_fleet(value: str) -> str:
    """Accept a fleet directory, its manifest, or a name under scenarios/."""
    candidates = [
        value,
        os.path.join("scenarios", value),
        os.path.join(os.path.dirname(__file__), "..", "scenarios", value),
        os.path.join(os.path.dirname(__file__), "..", "..", "scenarios", value),
    ]
    for candidate in candidates:
        path = os.path.abspath(candidate)
        if os.path.isdir(path) and os.path.exists(os.path.join(path, "manifest.json")):
            return path
        if os.path.isfile(path) and path.endswith("manifest.json"):
            return os.path.dirname(path)
    raise SystemExit("fleet not found: %s" % value)


def account_files(root: str) -> List[str]:
    accounts_root = os.path.join(root, "accounts")
    files = []
    for name in sorted(os.listdir(accounts_root)):
        candidate = os.path.join(accounts_root, name, "account.json")
        if os.path.exists(candidate):
            files.append(candidate)
    if not files:
        raise SystemExit("no account.json files under %s" % accounts_root)
    return files


def _read_manifest(root: str) -> Dict[str, Any]:
    with open(os.path.join(root, "manifest.json"), "r", encoding="utf-8") as handle:
        return json.load(handle)


def _empty_overlay() -> Dict[str, Any]:
    return {"events": 0, "observedEdges": 0, "observedRoutes": 0, "unmatched": 0}


def run(
    root: str,
    cloudtrail: Optional[str] = None,
    limit: int = 4,
) -> Dict[str, Any]:
    """Survey the fleet, optionally stream a CloudTrail file, and measure it."""
    root = resolve_fleet(root)
    manifest = _read_manifest(root)
    started = time.perf_counter()
    tracemalloc.start()

    accounts: List[Dict[str, Any]] = []
    surveys: List[Tuple[str, Survey]] = []
    for path in account_files(root):
        survey = build(load_scenario(path))
        key = os.path.basename(os.path.dirname(path))
        surveys.append((key, survey))
        accounts.append({
            "key": key,
            "accountId": survey.scenario.account_id,
            "region": survey.scenario.region,
            "identities": len(survey.world.identities),
            "resources": len(survey.world.resources),
            "nodes": len(survey.nodes),
            "edges": len(survey.edges),
            "routes": 0,
            "cut": 0,
            "observedEdges": 0,
            "observedRoutes": 0,
        })

    totals = {
        "accounts": len(surveys),
        "identities": 0,
        "resources": 0,
        "nodes": 0,
        "edges": 0,
        "routes": 0,
        "cut": 0,
        "primitives": len(TECHNIQUES),
    }
    trackers = {}
    rows_by_account: Dict[str, Dict[str, Any]] = {}
    for index, (key, survey) in enumerate(surveys):
        routes = pathmod.all_paths(survey, limit=limit)
        route_count = sum(len(group) for group in routes.values())
        cut = minimum_edge_cut(survey)
        row = accounts[index]
        rows_by_account[survey.scenario.account_id] = row
        row["routes"] = route_count
        row["cut"] = cut.size
        row["density"] = round(
            len(survey.edges) / (len(survey.nodes) * (len(survey.nodes) - 1)), 6
        )
        totals["identities"] += row["identities"]
        totals["resources"] += row["resources"]
        totals["nodes"] += row["nodes"]
        totals["edges"] += row["edges"]
        totals["routes"] += route_count
        totals["cut"] += cut.size
        trackers[survey.scenario.account_id] = observed_mod.Overlay(survey)

    built_at = time.perf_counter()

    overlay = _empty_overlay()
    if cloudtrail:
        unknown = 0
        for event in observed_mod.iter_events(cloudtrail):
            overlay["events"] += 1
            tracker = trackers.get(observed_mod.account_of(event))
            if tracker is None:
                unknown += 1
                overlay["unmatched"] += 1
                continue
            tracker.mark(event)
        for account_id, tracker in trackers.items():
            result = tracker.finish()
            overlay["observedEdges"] += len(result.edges)
            overlay["observedRoutes"] += len(result.routes)
            overlay["unmatched"] += result.unmatched
            row = rows_by_account.get(account_id)
            if row is not None:
                row["observedEdges"] = len(result.edges)
                row["observedRoutes"] = len(result.routes)
        if unknown:
            overlay["unknownAccounts"] = unknown

    finished = time.perf_counter()
    current, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()

    build_seconds = built_at - started
    overlay_seconds = finished - built_at
    total_seconds = finished - started
    if cloudtrail:
        overlay["throughput"] = round(overlay["events"] / overlay_seconds, 1) if overlay_seconds else 0

    fleet_density = (
        totals["edges"] / (totals["nodes"] * (totals["nodes"] - 1))
        if totals["nodes"] > 1
        else 0
    )
    per_account_density = (
        sum(row["density"] for row in accounts) / len(accounts) if accounts else 0
    )

    return {
        "generated": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "engine": {"name": "apsis", "version": __version__},
        "fixture": {
            "name": manifest.get("name", "fleet-scale"),
            "label": manifest.get("label", "synthetic"),
            "accounts": manifest.get("accounts"),
            "seed": manifest.get("seed"),
            "cloudtrail": os.path.basename(cloudtrail) if cloudtrail else None,
        },
        "totals": totals,
        "density": {
            "perAccount": round(per_account_density, 6),
            "fleet": round(fleet_density, 6),
        },
        "runtime": {
            "seconds": round(total_seconds, 3),
            "buildSeconds": round(build_seconds, 3),
            "overlaySeconds": round(overlay_seconds, 3),
            "peakMemoryMb": round(peak / (1024 * 1024), 1),
            "python": platform.python_version(),
            "platform": sys.platform,
        },
        "overlay": overlay,
        "accounts": accounts,
    }


def text(payload: Dict[str, Any]) -> str:
    totals = payload["totals"]
    overlay = payload["overlay"]
    runtime = payload["runtime"]
    density = payload["density"]
    lines = [
        "Apsis scale run / %s (%s)" % (
            payload["fixture"]["name"], payload["fixture"]["label"],
        ),
        "  accounts      %d" % totals["accounts"],
        "  identities    %d" % totals["identities"],
        "  edges         %d" % totals["edges"],
        "  routes        %d" % totals["routes"],
        "  cut edges     %d" % totals["cut"],
        "  primitives    %d evaluated" % totals["primitives"],
        "  density       %.2f%% per account / %.2f%% fleet" % (
            density["perAccount"] * 100, density["fleet"] * 100,
        ),
        "  runtime       %.2f s (build %.2f / overlay %.2f)" % (
            runtime["seconds"], runtime["buildSeconds"], runtime["overlaySeconds"],
        ),
        "  memory        %.1f MB peak" % runtime["peakMemoryMb"],
    ]
    if overlay["events"]:
        lines.extend([
            "  overlay       %d events, %d edges, %d routes, %d unmatched" % (
                overlay["events"], overlay["observedEdges"],
                overlay["observedRoutes"], overlay["unmatched"],
            ),
            "  throughput    %.0f events/s" % overlay["throughput"],
        ])
    return "\n".join(lines)
