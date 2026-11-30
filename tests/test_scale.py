"""The 64-account scale tier: shape, cut, overlay and metrics."""

from __future__ import annotations

import json
import os
import sys
import unittest
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from apsis import observed, paths as pathmod  # noqa: E402
from apsis.graph import build  # noqa: E402
from apsis.scale import account_files, resolve_fleet  # noqa: E402
from apsis.sever import minimum_edge_cut  # noqa: E402
from apsis.techniques import TECHNIQUES  # noqa: E402
from apsis.world import load_scenario  # noqa: E402

FLEET = os.path.join(ROOT, "scenarios", "fleet-scale")
EVENTS = os.path.join(FLEET, "cloudtrail-scale.ndjson.gz")
METRICS = os.path.join(ROOT, "console", "src", "data", "scale.json")


class ScaleFixtureTest(unittest.TestCase):
    def test_manifest_matches_the_committed_fixture(self):
        with open(os.path.join(FLEET, "manifest.json"), "r", encoding="utf-8") as handle:
            manifest = json.load(handle)
        self.assertEqual(manifest["label"], "synthetic")
        self.assertEqual(manifest["accounts"], 64)
        self.assertEqual(manifest["identities"], 1024)
        self.assertEqual(manifest["routes"], 512)
        self.assertEqual(manifest["cut"], 128)
        self.assertEqual(manifest["primitives"], 18)
        self.assertEqual(manifest["events"], 500000)
        self.assertEqual(len(manifest["accountFiles"]), 64)

    def test_every_account_has_eight_routes_a_two_edge_cut_and_all_primitives(self):
        files = account_files(resolve_fleet(FLEET))
        self.assertEqual(len(files), 64)
        expected_techniques = {technique.id for technique in TECHNIQUES}
        totals = Counter()
        for path in files:
            survey = build(load_scenario(path))
            routes = pathmod.all_paths(survey, limit=4)
            route_count = sum(len(group) for group in routes.values())
            cut = minimum_edge_cut(survey)
            with self.subTest(account=os.path.basename(os.path.dirname(path))):
                self.assertEqual(len(survey.world.identities), 16)
                self.assertEqual(route_count, 8)
                self.assertEqual(cut.size, 2)
                self.assertEqual({edge.technique for edge in survey.edges}, expected_techniques)
            totals["identities"] += len(survey.world.identities)
            totals["edges"] += len(survey.edges)
            totals["routes"] += route_count
            totals["cut"] += cut.size
        self.assertEqual(totals["identities"], 1024)
        self.assertEqual(totals["routes"], 512)
        self.assertEqual(totals["cut"], 128)
        self.assertEqual(totals["edges"], 1664)


class ScaleOverlayTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.survey = build(load_scenario(os.path.join(FLEET, "accounts", "acct-01", "account.json")))
        cls.events = []
        cls.accounts = Counter()
        for event in observed.iter_events(EVENTS):
            account = observed.account_of(event)
            cls.accounts[account] += 1
            if account == cls.survey.scenario.account_id:
                cls.events.append(event)
        cls.result = observed.overlay(cls.survey, cls.events)

    def test_stream_holds_exactly_500k_events_for_64_accounts(self):
        self.assertEqual(sum(self.accounts.values()), 500000)
        self.assertEqual(len(self.accounts), 64)
        self.assertEqual(len(self.events), 7815)

    def test_known_route_is_observed(self):
        self.assertEqual(self.result.events, 7815)
        self.assertEqual(len(self.result.edges), 2)
        self.assertEqual(len(self.result.routes), 2)
        self.assertEqual(self.result.unmatched, 7813)
        observed_edges = [self.survey.edges[index] for index in self.result.edges]
        self.assertEqual({edge.technique for edge in observed_edges}, {"assume_role", "iam_create_policy_version"})
        for edge in observed_edges:
            self.assertTrue(edge.first_seen)
            self.assertTrue(edge.last_seen)
            self.assertLessEqual(edge.first_seen, edge.last_seen)

    def test_every_observed_route_ends_at_administrator(self):
        for route in self.result.routes:
            last = int(route[-1][1:])
            self.assertEqual(self.survey.edges[last].target, "__admin__")


class ScaleMetricsTest(unittest.TestCase):
    def test_committed_metrics_match_the_fixture(self):
        with open(METRICS, "r", encoding="utf-8") as handle:
            metrics = json.load(handle)
        totals = metrics["totals"]
        self.assertEqual(metrics["fixture"]["label"], "synthetic")
        self.assertEqual(metrics["fixture"]["accounts"], 64)
        self.assertEqual(totals["accounts"], 64)
        self.assertEqual(totals["identities"], 1024)
        self.assertEqual(totals["routes"], 512)
        self.assertEqual(totals["cut"], 128)
        self.assertEqual(totals["edges"], 1664)
        self.assertEqual(totals["primitives"], 18)
        self.assertEqual(metrics["overlay"]["events"], 500000)
        self.assertEqual(metrics["overlay"]["observedEdges"], 2)
        self.assertEqual(metrics["overlay"]["observedRoutes"], 2)
        self.assertGreater(metrics["runtime"]["seconds"], 0)
        self.assertGreater(metrics["runtime"]["peakMemoryMb"], 0)
        self.assertGreater(metrics["overlay"]["throughput"], 0)
        self.assertEqual(len(metrics["accounts"]), 64)
        self.assertAlmostEqual(
            metrics["density"]["fleet"],
            totals["edges"] / (totals["nodes"] * (totals["nodes"] - 1)),
            places=6,
        )


if __name__ == "__main__":
    unittest.main()

