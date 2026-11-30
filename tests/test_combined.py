"""The combined-fleet console corpus: shape, overlay and regression boundary."""

from __future__ import annotations

import json
import os
import sys
import time
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from apsis import observed, paths as pathmod  # noqa: E402
from apsis.graph import build  # noqa: E402
from apsis.sever import count_reachable_sources, minimum_edge_cut  # noqa: E402
from apsis.techniques import TECHNIQUES  # noqa: E402
from apsis.world import load_scenario  # noqa: E402

DATA = os.path.join(ROOT, "console", "src", "data")
FLEET = os.path.join(DATA, "fleet")
SUMMARY = os.path.join(DATA, "fleet.json")
INDEX = os.path.join(DATA, "index.json")
SCALE = os.path.join(DATA, "scale.json")
EVENTS = os.path.join(ROOT, "scenarios", "fleet-scale", "cloudtrail-scale.ndjson.gz")


def read(path: str):
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


class CombinedFleetTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.summary = read(SUMMARY)
        cls.files = sorted(
            os.path.join(FLEET, name) for name in os.listdir(FLEET) if name.endswith(".json")
        )
        cls.bundles = [read(path) for path in cls.files]
        cls.started = time.perf_counter()
        cls.surveys = [
            build(load_scenario(os.path.join(
                ROOT, "scenarios", "fleet-scale", "accounts",
                os.path.basename(path).replace(".json", ""), "account.json",
            )))
            for path in cls.files
        ]
        cls.elapsed = time.perf_counter() - cls.started

    def test_summary_totals_are_the_hero_contract(self):
        totals = self.summary["totals"]
        self.assertEqual(self.summary["fixture"], "fleet-combined")
        self.assertEqual(self.summary["label"], "synthetic")
        self.assertEqual(totals["accounts"], 64)
        self.assertEqual(totals["identities"], 1024)
        self.assertEqual(totals["routes"], 512)
        self.assertEqual(totals["cut"], 128)
        self.assertEqual(totals["events"], 500000)
        self.assertEqual(totals["observedEdges"], 2)
        self.assertEqual(totals["observedRoutes"], 2)
        self.assertEqual(totals["primitives"], 18)
        self.assertEqual(len(self.summary["scenarios"]), 64)

    def test_every_account_bundle_has_the_same_topology(self):
        self.assertEqual(len(self.bundles), 64)
        for path, bundle in zip(self.files, self.bundles):
            with self.subTest(account=os.path.basename(path)):
                self.assertEqual(bundle["stats"]["identities"], 16)
                self.assertEqual(bundle["stats"]["routes"], 8)
                self.assertEqual(len(bundle["sever"]["edgeCut"]["edges"]), 2)
                self.assertEqual(len(bundle["edges"]), 26)
                self.assertEqual(len(bundle["paths"]), 8)

    def test_bundle_aggregates_match_the_summary(self):
        totals = self.summary["totals"]
        self.assertEqual(sum(bundle["stats"]["identities"] for bundle in self.bundles), totals["identities"])
        self.assertEqual(sum(len(bundle["edges"]) for bundle in self.bundles), totals["edges"])
        self.assertEqual(sum(len(bundle["sever"]["edgeCut"]["edges"]) for bundle in self.bundles), totals["cut"])
        self.assertEqual(
            sum(len(group) for bundle in self.bundles for group in bundle["paths"].values()),
            totals["routes"],
        )

    def test_every_route_resolves_node_and_edge_ids(self):
        for bundle in self.bundles:
            nodes = {node["id"] for node in bundle["nodes"]}
            edges = {edge["id"] for edge in bundle["edges"]}
            for group in bundle["paths"].values():
                for route in group:
                    self.assertEqual(len(route["edges"]), route["hops"])
                    self.assertTrue(set(route["nodes"]).issubset(nodes))
                    self.assertTrue(set(route["edges"]).issubset(edges))
                    self.assertEqual(route["nodes"][-1], "__admin__")

    def test_every_account_closes_after_the_cut(self):
        for survey in self.surveys:
            cut = minimum_edge_cut(survey)
            self.assertEqual(cut.size, 2)
            self.assertEqual(count_reachable_sources(survey, set(cut.edges)), 0)

    def test_all_eighteen_primitives_are_represented(self):
        expected = {technique.id for technique in TECHNIQUES}
        self.assertEqual(len(expected), 18)
        seen = {edge["technique"] for bundle in self.bundles for edge in bundle["edges"]}
        self.assertEqual(seen, expected)
        self.assertEqual({row["id"] for row in self.summary["registry"]}, expected)

    def test_observed_route_is_marked_in_acct_01(self):
        bundle = self.bundles[0]
        self.assertEqual(bundle["scenario"]["name"], "fleet-01")
        observed_edges = [edge for edge in bundle["edges"] if edge.get("observed")]
        self.assertEqual(len(observed_edges), 2)
        self.assertEqual(
            {edge["technique"] for edge in observed_edges},
            {"assume_role", "iam_create_policy_version"},
        )
        self.assertTrue(all(edge.get("firstSeen") for edge in observed_edges))
        self.assertTrue(all(edge.get("lastSeen") for edge in observed_edges))
        observed_routes = [
            route for group in bundle["paths"].values() for route in group
            if all(any(edge["id"] == eid and edge.get("observed") for edge in bundle["edges"]) for eid in route["edges"])
        ]
        self.assertEqual(len(observed_routes), 2)

    def test_event_stream_is_exactly_500k_and_routes_by_account(self):
        accounts = {}
        count = 0
        for event in observed.iter_events(EVENTS):
            count += 1
            account = observed.account_of(event)
            accounts[account] = accounts.get(account, 0) + 1
        self.assertEqual(count, 500000)
        self.assertEqual(len(accounts), 64)
        self.assertEqual(accounts["710000000001"], 7815)

    def test_curated_regression_fixture_is_unchanged(self):
        index = read(INDEX)
        self.assertEqual(index["totals"]["fixtures"], 16)
        self.assertEqual(index["totals"]["identities"], 194)
        self.assertEqual(index["totals"]["edges"], 163)
        self.assertEqual(index["totals"]["routes"], 144)
        self.assertEqual(len(index["scenarios"]), 16)
        self.assertEqual(sum(row["sever"]["routesAfter"] for row in index["scenarios"]), 0)

    def test_scale_metrics_still_describe_the_same_fixture(self):
        metrics = read(SCALE)
        self.assertEqual(metrics["totals"]["identities"], self.summary["totals"]["identities"])
        self.assertEqual(metrics["totals"]["routes"], self.summary["totals"]["routes"])
        self.assertEqual(metrics["totals"]["cut"], self.summary["totals"]["cut"])
        self.assertEqual(metrics["overlay"]["events"], self.summary["totals"]["events"])

    def test_summary_titles_and_account_ids_are_unique(self):
        titles = [row["title"] for row in self.summary["scenarios"]]
        accounts = [row["accountId"] for row in self.summary["scenarios"]]
        self.assertEqual(len(set(titles)), 64)
        self.assertEqual(len(set(accounts)), 64)

    def test_fleet_scan_performance_budget(self):
        # The console export builds all 64 graphs; keep the regression local.
        self.assertLess(self.elapsed, 20.0)

    def test_fleet_bundle_size_budget(self):
        total = sum(os.path.getsize(path) for path in self.files)
        self.assertLess(total, 1_600_000)
        self.assertGreater(total, 1_000_000)

    def test_no_authorization_export_or_pem_is_shipped(self):
        for folder, _, names in os.walk(DATA):
            for name in names:
                self.assertNotIn("authorization-details", name)
                self.assertFalse(name.endswith((".pem", ".key", ".p12")))
                self.assertFalse(os.path.join(folder, name).endswith(".authz.json"))


if __name__ == "__main__":
    unittest.main()
