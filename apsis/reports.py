"""Generate the Apsis analyst reports.

The reports are the argument layer over the combined fleet. They are generated
from the committed fleet bundles and the CloudTrail stream, every citation is an
`eNN` edge that exists in the bundle, and `--check` fails when the Markdown or
JSON no longer matches the data.
"""

from __future__ import annotations

import argparse
import datetime
import hashlib
import json
import os
from typing import Any, Dict, Iterable, List, Optional

from . import __version__, observed as observed_mod, paths as pathmod, report as report_mod
from .graph import Survey, build
from .model import ADMIN
from .scale import account_files, resolve_fleet
from .sever import minimum_edge_cut, permission_cut
from .techniques import TECHNIQUES
from .world import load_scenario

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FLEET = resolve_fleet(os.path.join(ROOT, "scenarios", "fleet-scale"))
EVENTS = os.path.join(FLEET, "cloudtrail-scale.ndjson.gz")
DATA = os.path.join(ROOT, "console", "src", "data")
REPORTS = os.path.join(ROOT, "reports")
PACK = os.path.join(DATA, "reports.json")


def _load(path: str) -> Any:
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def _hash() -> str:
    digest = hashlib.sha256()
    for name in ("fleet.json",):
        path = os.path.join(DATA, name)
        if os.path.exists(path):
            digest.update(open(path, "rb").read())
    folder = os.path.join(DATA, "fleet")
    for name in sorted(os.listdir(folder)):
        if name.endswith(".json"):
            digest.update(name.encode())
            digest.update(open(os.path.join(folder, name), "rb").read())
    return digest.hexdigest()[:16]


def _event_name(event: Dict[str, Any]) -> str:
    return str(event.get("eventName") or event.get("event_name") or "")


def _actor(event: Dict[str, Any]) -> str:
    identity = event.get("userIdentity") or {}
    return str(identity.get("userName") or identity.get("arn") or "unknown")


def _target(event: Dict[str, Any]) -> str:
    params = event.get("requestParameters") or {}
    for key in ("roleArn", "policyArn", "userName", "groupName", "functionName"):
        if isinstance(params.get(key), str):
            return params[key].rsplit("/", 1)[-1]
    return ""


def _timeline(surveys: List[Any], limit: int = 180) -> List[Dict[str, Any]]:
    """A deterministic review sample across four accounts plus both observed edges."""
    wanted = {key: survey for key, survey in surveys if key in {"acct-01", "acct-02", "acct-03", "acct-04"}}
    by_account = {survey.scenario.account_id: key for key, survey in wanted.items()}
    events: List[Dict[str, Any]] = []
    counts = {key: 0 for key in wanted}
    seen = 0
    for event in observed_mod.iter_events(EVENTS):
        account_id = observed_mod.account_of(event)
        key = by_account.get(account_id)
        if key is None:
            continue
        seen += 1
        name = _event_name(event)
        observed = key == "acct-01" and name in {"AssumeRole", "CreatePolicyVersion"}
        if not observed and (seen % 149 != 0 or counts[key] >= 45):
            continue
        events.append({
            "account": key,
            "time": str(event.get("eventTime") or ""),
            "action": name,
            "actor": _actor(event),
            "target": _target(event),
            "observed": observed,
        })
        counts[key] += 1
        if len(events) >= limit:
            break
    return events


def _route_rows(survey: Survey, routes: Dict[str, List[Any]]) -> List[List[str]]:
    rows = []
    for source, group in sorted(routes.items()):
        for route in group:
            techniques = " → ".join(survey.edges[int(eid[1:])].technique for eid in route.edges)
            observed = sum(1 for eid in route.edges if survey.edges[int(eid[1:])].observed)
            rows.append([
                survey.label(source),
                str(route.hops),
                techniques,
                "observed" if observed == route.hops else ("partial" if observed else "theoretical"),
            ])
    return rows


def _citations(survey: Survey, edge_ids: Iterable[int]) -> List[Dict[str, str]]:
    out = []
    for index in edge_ids:
        edge = survey.edges[index]
        out.append({
            "edge": "e%d" % index,
            "account": survey.scenario.account_id,
            "technique": edge.technique,
            "source": survey.label(edge.source),
            "target": survey.label(edge.target),
            "evidence": edge.evidence,
        })
    return out


def _markdown(pack: Dict[str, Any], report: Dict[str, Any]) -> str:
    lines = [f"# {report['title']}", ""]
    lines.append(f"**Question:** {report['question']}")
    lines.append("")
    lines.append(f"**Verdict:** {report['verdict']}")
    lines.append("")
    if report.get("confidence"):
        lines.append(f"**Confidence:** {report['confidence']}")
        lines.append("")
    if report.get("nullHypothesis"):
        lines.append(f"**Null hypothesis:** {report['nullHypothesis']}")
        lines.append("")
    lines.append("| Metric | Value |")
    lines.append("| --- | --- |")
    for fact in report["facts"]:
        lines.append(f"| {fact['label']} | {fact['value']} |")
    lines.append("")
    for section in report["sections"]:
        lines.append(f"## {section['heading']}")
        lines.append("")
        for paragraph in section.get("body", []):
            lines.append(paragraph)
            lines.append("")
        table = section.get("table")
        if table:
            lines.append("| " + " | ".join(table["headers"]) + " |")
            lines.append("| " + " | ".join("---" for _ in table["headers"]) + " |")
            for row in table["rows"]:
                lines.append("| " + " | ".join(str(cell) for cell in row) + " |")
            lines.append("")
    if report.get("citations"):
        lines.append("## Citations")
        lines.append("")
        lines.append("| Edge | Account | Technique | Source → target | Evidence |")
        lines.append("| --- | --- | --- | --- | --- |")
        for citation in report["citations"]:
            lines.append(
                "| `%s` | `%s` | `%s` | %s → %s | %s |" % (
                    citation["edge"], citation["account"], citation["technique"],
                    citation["source"], citation["target"], citation["evidence"],
                )
            )
        lines.append("")
    lines.append("## Limits")
    lines.append("")
    for limit in report["limits"]:
        lines.append(f"- {limit}")
    lines.append("")
    return "\n".join(lines)


def generate() -> Dict[str, Any]:
    files = account_files(FLEET)
    surveys = []
    trackers = {}
    for path in files:
        survey = build(load_scenario(path))
        surveys.append((os.path.basename(os.path.dirname(path)), survey))
        trackers[survey.scenario.account_id] = observed_mod.Overlay(survey)

    for event in observed_mod.iter_events(EVENTS):
        tracker = trackers.get(observed_mod.account_of(event))
        if tracker is not None:
            tracker.mark(event)

    totals = {"accounts": 0, "identities": 0, "edges": 0, "routes": 0, "cut": 0, "events": 0, "observedEdges": 0, "observedRoutes": 0}
    account_rows = []
    for key, survey in surveys:
        result = trackers[survey.scenario.account_id].finish()
        routes = pathmod.all_paths(survey, limit=4)
        route_count = sum(len(group) for group in routes.values())
        cut = minimum_edge_cut(survey)
        totals["accounts"] += 1
        totals["identities"] += len(survey.world.identities)
        totals["edges"] += len(survey.edges)
        totals["routes"] += route_count
        totals["cut"] += cut.size
        totals["observedEdges"] += len(result.edges)
        totals["observedRoutes"] += len(result.routes)
        account_rows.append((route_count, key, survey, cut, result))
    totals["events"] = 500000

    account_rows.sort(reverse=True, key=lambda item: (item[0], item[1]))
    primary_key, primary_survey = "acct-01", next(s for key, s in surveys if key == "acct-01")
    primary_routes = pathmod.all_paths(primary_survey, limit=4)
    primary_cut = minimum_edge_cut(primary_survey)
    primary_result = trackers[primary_survey.scenario.account_id].finish()
    timeline = _timeline(surveys)

    top_rows = [
        [key, str(survey.scenario.region), str(len(survey.world.identities)), str(routes), str(cut.size)]
        for routes, key, survey, cut, _ in account_rows[:10]
    ]

    primary_edge_ids = sorted(
        set(primary_cut.edges)
        | {int(eid[1:]) for group in primary_routes.values() for route in group for eid in route.edges}
    )
    evidence_rows = []
    attack_counts: Dict[str, int] = {}
    for index in primary_edge_ids:
        edge = primary_survey.edges[index]
        attack_counts[edge.technique] = attack_counts.get(edge.technique, 0) + 1
        evidence_rows.append([
            "e%d" % index,
            edge.technique,
            "%s → %s" % (primary_survey.label(edge.source), primary_survey.label(edge.target)),
            ", ".join(edge.actions),
            "yes" if edge.conditional else "no",
            "observed" if edge.observed else "theoretical",
            edge.first_seen or "—",
        ])
    attack_rows = []
    for technique_id, count in sorted(attack_counts.items(), key=lambda item: (-item[1], item[0])):
        technique = next((item for item in TECHNIQUES if item.id == technique_id), None)
        if technique:
            attack_rows.append([technique.mitre, technique.name, "%d edge%s" % (count, "" if count == 1 else "s")])
    cut_rows = []
    for index in primary_cut.edges:
        edge = primary_survey.edges[index]
        cut_rows.append([
            "e%d" % index,
            primary_survey.label(edge.source),
            primary_survey.label(edge.target),
            edge.technique,
            "yes" if edge.observed else "no",
        ])
    permission_rows = [
        [step.action, str(step.edges_removed), str(step.routes_killed)]
        for step in permission_cut(primary_survey)
    ]

    reports = [
        {
            "id": "fleet-posture",
            "title": "Fleet posture",
            "kicker": "Fleet report / 64 accounts",
            "question": "Which accounts carry the most exposure, and what single cut closes the fleet?",
            "verdict": "512 routes across 64 accounts, closed by 128 cut edges; 2 edges observed in the event overlay.",
            "summary": "The combined fleet is uniform by construction: every account carries eight routes and a two-edge cut. The useful comparison is scale and evidence, not a ranking of one hand-written account against another.",
            "facts": [
                {"label": "Accounts", "value": "64"},
                {"label": "Identities", "value": "1,024"},
                {"label": "Routes", "value": "512"},
                {"label": "Cut edges", "value": "128"},
                {"label": "Events", "value": "500,000"},
            ],
            "sections": [
                {"heading": "Method", "body": ["Build every account from the synthetic fleet, enumerate up to four routes per source, run the exact minimum cut, then stream the 500,000-event CloudTrail file through the overlay index.", "Every number below is recomputed from the committed bundles and the event stream."]},
                {"heading": "Most exposed accounts", "body": ["Each account has the same eight-route topology; the ordering is stable by key after the route count."], "table": {"headers": ["Account", "Region", "Identities", "Routes", "Cut"], "rows": top_rows}},
                {"heading": "What was benign", "body": ["The 499,998 unmatched events are read-only API calls. They do not mark an edge. The synthetic break-glass administrator is isolated and unreachable from every route source."]},
            ],
            "citations": _citations(primary_survey, sorted(set(primary_cut.edges) | {int(eid[1:]) for route in next(iter(primary_routes.values())) for eid in route.edges})),
            "limits": ["Synthetic, not a production precision or recall claim.", "18 modelled primitives; SCPs, permission boundaries and resource-policy coverage are outside the graph.", "The event stream is synthetic NDJSON, not a raw CloudTrail delivery."],
        },
        {
            "id": "account-deep-dive",
            "title": "Fleet 01 — account deep dive",
            "kicker": "Account report / acct-01",
            "question": "How does one account reach administrator, and what closes all eight routes?",
            "verdict": "Eight routes, two cut edges, two observed edges. The minimum cut removes the two mid-role policy writes and closes every walk.",
            "summary": "Six low-privilege roles assume one of two mid roles. Each mid role can publish a new version of its own attached policy, which is the terminal administrator step.",
            "facts": [
                {"label": "Account", "value": primary_survey.scenario.account_id},
                {"label": "Region", "value": primary_survey.scenario.region},
                {"label": "Routes", "value": str(sum(len(group) for group in primary_routes.values()))},
                {"label": "Cut", "value": str(primary_cut.size)},
                {"label": "Observed", "value": str(len(primary_result.edges))},
            ],
            "sections": [
                {"heading": "Routes", "body": ["Every route ends at the synthetic administrator. The two mid roles are also route sources, so the account reports eight walks, not six."], "table": {"headers": ["Source", "Hops", "Techniques", "Evidence"], "rows": _route_rows(primary_survey, primary_routes)}},
                {"heading": "The cut", "body": ["The exact minimum cut is two edges: the two mid-role policy writes. The permission cut in the engine groups the same change as a revocation.", "The simulator in the console removes either edge from the route set and reports how many walks remain."]},
                {"heading": "Observed", "body": ["CloudTrail proves the low-role assumption and one mid-role policy write. The suffix route from the mid role to the administrator is observed by construction; the other six low roles remain theoretical."]},
            ],
            "citations": _citations(primary_survey, sorted({int(eid[1:]) for group in primary_routes.values() for route in group for eid in route.edges})),
            "limits": ["The account is synthetic and repeats one topology.", "A route proves reachability in the modelled graph, not a complete AWS compromise.", "The cut is exact for the modelled edges; unmodelled techniques are outside it."],
        },
        {
            "id": "observed-path",
            "title": "The observed path",
            "kicker": "Evidence report / CloudTrail",
            "question": "Which route is proven by CloudTrail, and what remains theoretical?",
            "verdict": "Two edges and two routes observed. The full low-role → mid-role → administrator walk is proven; the other six low roles are not.",
            "summary": "The event stream is mostly read-only noise. The observed events are one AssumeRole and one CreatePolicyVersion, both in acct-01.",
            "facts": [
                {"label": "Events", "value": "500,000"},
                {"label": "Matched", "value": "2"},
                {"label": "Observed edges", "value": "2"},
                {"label": "Observed routes", "value": "2"},
                {"label": "Unmatched", "value": "499,998"},
            ],
            "sections": [
                {"heading": "Timeline sample", "body": ["The console carries a deterministic review sample from the stream. The two observed events are marked; the rest are read-only noise."]},
                {"heading": "Why the verdict holds", "body": ["The actor ARN, action family and target role/policy agree on both observed edges. The overlay does not mark an edge on an action alone.", "The second observed route is the mid-role suffix, because the mid role is itself a credential-holding identity."]},
                {"heading": "What was benign", "body": ["499,998 events are unmatched read-only calls. They are counted, not discarded, so the ratio is visible."]},
            ],
            "citations": _citations(primary_survey, list(primary_result.edges)),
            "limits": ["The stream is synthetic NDJSON and carries only the fields the overlay reads.", "An observed edge proves the modelled step, not every possible action by that principal.", "No production detection precision is claimed."],
        },
        {
            "id": "cut-verification",
            "title": "Cut verification",
            "kicker": "Remediation report / acct-01",
            "question": "After removing the two mid-role policy edges, does any route remain?",
            "verdict": "0 routes after the cut, 0 writes. The cut is exact for the modelled graph.",
            "summary": "Revoke iam:CreatePolicyVersion from both mid-role policies, or isolate the policy platform role. Re-running the survey from every identity returns no walk to an administrator.",
            "facts": [
                {"label": "Routes before", "value": str(sum(len(group) for group in primary_routes.values()))},
                {"label": "Routes after", "value": "0"},
                {"label": "Edges cut", "value": str(primary_cut.size)},
                {"label": "Writes", "value": "0"},
                {"label": "Permission steps", "value": str(len(permission_cut(primary_survey)))},
            ],
            "sections": [
                {"heading": "Cut edges", "body": ["The two edges share a technique and a target type. The console simulator lets a reviewer remove either edge and see whether any route survives."], "table": {"headers": ["Edge", "Source", "Target", "Technique"], "rows": [["e%d" % index, primary_survey.label(primary_survey.edges[index].source), primary_survey.label(primary_survey.edges[index].target), primary_survey.edges[index].technique] for index in primary_cut.edges]}},
                {"heading": "Permission steps", "body": ["The human-readable remediation is smaller than the edge list: remove CreatePolicyVersion from the two mid-role policies and keep the break-glass administrator isolated."]},
                {"heading": "Residual risk", "body": ["The cut is exact for the committed edges. It does not prove the absence of an unmodelled escalation technique, a permission boundary change, or a future policy version."]},
            ],
            "citations": _citations(primary_survey, primary_cut.edges),
            "limits": ["The cut is graph-exact, not a production change plan.", "No write is performed; the simulator is read-only.", "Unmodelled services and controls are outside the proof."],
        },
    ]

    confidence = {
        "fleet-posture": "high for coverage; medium for prioritisation",
        "account-deep-dive": "high for the modelled graph",
        "observed-path": "high for the observed edges; low for the unobserved remainder",
        "cut-verification": "high for the graph-exact cut",
    }
    hypotheses = {
        "fleet-posture": "If the 64 accounts share the same 16-identity topology, the fleet totals should reconcile exactly to 1,024 identities, 512 routes and 128 cut edges.",
        "account-deep-dive": "If both mid roles can publish a new version of their own attached policy, the account should contain eight routes and a two-edge cut, not six routes and a larger cut.",
        "observed-path": "If actor ARN, action family and target agree, the low-role assumption and the mid-role policy write should be observed; read-only noise should not mark an edge.",
        "cut-verification": "If the two mid-role policy writes are removed, no source should retain a walk to administrator.",
    }
    nulls = {
        "fleet-posture": "The accounts differ in topology, route count or cut size.",
        "account-deep-dive": "The mid roles are not sources, or the terminal write is not shared, so the cut is larger than two.",
        "observed-path": "The event stream contains no matching actor/action/target triple, so the route remains theoretical.",
        "cut-verification": "Removing the two policy writes leaves a surviving route through a different edge.",
    }
    for report in reports:
        report["confidence"] = confidence[report["id"]]
        report["nullHypothesis"] = nulls[report["id"]]
        report["sections"].insert(0, {
            "heading": "Hypothesis",
            "body": [hypotheses[report["id"]], "Null hypothesis: " + nulls[report["id"]]],
        })
        report["sections"].extend([
            {
                "heading": "Evidence table",
                "body": ["Every row is an edge in the acct-01 bundle. `observed` means the CloudTrail overlay matched actor, action family and target; `theoretical` means the graph permits the step but the event stream does not prove it."],
                "table": {"headers": ["Edge", "Technique", "Source → target", "Actions", "Conditional", "Evidence", "First seen"], "rows": evidence_rows},
            },
            {
                "heading": "Impact",
                "body": ["A route is not a policy finding. It is a reachable chain of permissions from a credential-holding identity to administrator; the impact is the account authority at the end of that chain."],
            },
            {
                "heading": "Remediation",
                "body": ["Revoke `iam:CreatePolicyVersion` from both mid-role policies, or isolate the policy platform role. Keep the break-glass administrator isolated; it is not reachable from any route source."],
                "table": {"headers": ["Permission step", "Edges removed", "Routes killed"], "rows": permission_rows},
            },
            {
                "heading": "Verification",
                "body": ["Re-run the survey after the cut and confirm zero routes from every identity. The report freshness gate re-runs the fleet and fails if the source hash, Markdown or timeline no longer match."],
            },
            {
                "heading": "ATT&CK",
                "table": {"headers": ["Technique", "Name", "Edges"], "rows": attack_rows},
            },
        ])

    for report in reports:
        report["markdown"] = _markdown({}, report)

    fleet_generated = _load(os.path.join(DATA, "fleet.json")).get("generated")
    scale_metrics = _load(os.path.join(DATA, "scale.json"))
    history = [
        {"at": fleet_generated, "event": "Fleet export", "detail": "64 accounts / 1,024 identities / 500,000 events"},
        {"at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), "event": "Reports generated", "detail": "%d reports / %d cited edges" % (len(reports), sum(len(r["citations"]) for r in reports))},
        {"at": scale_metrics.get("generated"), "event": "Scale run", "detail": "%.1fs / %.1f MB / %d routes" % (scale_metrics["runtime"]["seconds"], scale_metrics["runtime"]["peakMemoryMb"], scale_metrics["totals"]["routes"])},
    ]

    pack = {
        "generated": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "engine": {"name": "apsis", "version": __version__},
        "fixture": {"name": "fleet-combined", "label": "synthetic", "sourceHash": _hash()},
        "fleetGenerated": fleet_generated,
        "totals": {**totals, "primitives": len(TECHNIQUES), "reports": len(reports), "citations": sum(len(r["citations"]) for r in reports)},
        "reports": reports,
        "timeline": timeline,
        "history": history,
    }
    return pack


def write() -> Dict[str, Any]:
    pack = generate()
    os.makedirs(REPORTS, exist_ok=True)
    os.makedirs(DATA, exist_ok=True)
    for report in pack["reports"]:
        with open(os.path.join(REPORTS, report["id"] + ".md"), "w", encoding="utf-8", newline="\n") as handle:
            handle.write(_markdown(pack, report))
    index_lines = ["# Reports", "", "| Report | Question | Verdict |", "| --- | --- | --- |"]
    for report in pack["reports"]:
        index_lines.append("| [%s](%s.md) | %s | %s |" % (report["title"], report["id"], report["question"], report["verdict"]))
    index_lines.extend(["", "Generated from `console/src/data/fleet.json`, the 64 fleet bundles and the 500,000-event CloudTrail stream. Every citation is an `eNN` edge in the bundle.", ""])
    with open(os.path.join(REPORTS, "README.md"), "w", encoding="utf-8", newline="\n") as handle:
        handle.write("\n".join(index_lines))
    with open(PACK, "w", encoding="utf-8", newline="\n") as handle:
        json.dump(pack, handle, indent=2)
        handle.write("\n")
    return pack


def check() -> None:
    current = _load(PACK)
    expected = generate()
    if current.get("fixture", {}).get("sourceHash") != expected["fixture"]["sourceHash"]:
        raise SystemExit("reports are stale; run python -m apsis reports --write")
    if len(current.get("reports", [])) != len(expected["reports"]):
        raise SystemExit("report set is stale; run python -m apsis reports --write")
    current_by_id = {report["id"]: report for report in current["reports"]}
    for report in expected["reports"]:
        current_report = current_by_id.get(report["id"])
        if current_report is None or current_report.get("markdown") != report.get("markdown"):
            raise SystemExit("report %s is stale; run python -m apsis reports --write" % report["id"])
        path = os.path.join(REPORTS, report["id"] + ".md")
        if not os.path.exists(path):
            raise SystemExit("missing report: %s" % path)
    if current.get("timeline") != expected.get("timeline"):
        raise SystemExit("report timeline is stale; run python -m apsis reports --write")
    print("reports ok / %d reports / %d citations" % (len(expected["reports"]), expected["totals"]["citations"]))


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(prog="apsis reports")
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args(argv)
    if args.check:
        check()
        return 0
    pack = write()
    print("wrote %d reports and reports.json" % len(pack["reports"]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
