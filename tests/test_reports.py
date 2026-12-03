"""The analyst report pack: structure, citations and source binding."""

from __future__ import annotations

import json
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from apsis import reports  # noqa: E402

DATA = os.path.join(ROOT, "console", "src", "data")
REPORTS = os.path.join(ROOT, "reports")
PACK = os.path.join(DATA, "reports.json")
FLEET = os.path.join(DATA, "fleet.json")
BUNDLE = os.path.join(DATA, "fleet", "acct-01.json")


def read(path: str):
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


class ReportPackTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pack = read(PACK)
        cls.fleet = read(FLEET)
        cls.bundle = read(BUNDLE)

    def test_four_reports_and_the_expected_ids(self):
        self.assertEqual(self.pack["fixture"]["name"], "fleet-combined")
        self.assertEqual(self.pack["fixture"]["label"], "synthetic")
        self.assertEqual(self.pack["totals"]["reports"], 4)
        self.assertEqual(
            {report["id"] for report in self.pack["reports"]},
            {"fleet-posture", "account-deep-dive", "observed-path", "cut-verification"},
        )

    def test_report_numbers_match_the_fleet(self):
        totals = self.pack["totals"]
        fleet = self.fleet["totals"]
        self.assertEqual(totals["accounts"], fleet["accounts"])
        self.assertEqual(totals["identities"], fleet["identities"])
        self.assertEqual(totals["routes"], fleet["routes"])
        self.assertEqual(totals["cut"], fleet["cut"])
        self.assertEqual(totals["events"], fleet["events"])

    def test_every_report_has_the_argument_shape(self):
        for report in self.pack["reports"]:
            with self.subTest(report=report["id"]):
                self.assertTrue(report["question"])
                self.assertTrue(report["verdict"])
                self.assertGreaterEqual(len(report["facts"]), 5)
                self.assertGreaterEqual(len(report["sections"]), 3)
                self.assertGreaterEqual(len(report["limits"]), 3)
                self.assertTrue(report["markdown"].startswith("# "))

    def test_every_citation_resolves_to_a_bundle_edge(self):
        edges = {edge["id"]: edge for edge in self.bundle["edges"]}
        self.assertGreaterEqual(self.pack["totals"]["citations"], 12)
        for report in self.pack["reports"]:
            for citation in report["citations"]:
                self.assertEqual(citation["account"], self.bundle["scenario"]["accountId"])
                self.assertIn(citation["edge"], edges, report["id"])
                edge = edges[citation["edge"]]
                self.assertEqual(edge["technique"], citation["technique"])

    def test_markdown_files_are_committed_and_complete(self):
        for report in self.pack["reports"]:
            path = os.path.join(REPORTS, report["id"] + ".md")
            self.assertTrue(os.path.exists(path), path)
            text = open(path, "r", encoding="utf-8").read()
            self.assertIn("**Question:**", text)
            self.assertIn("**Verdict:**", text)
            self.assertIn("## Limits", text)
            self.assertIn("## Citations", text)
        index = open(os.path.join(REPORTS, "README.md"), "r", encoding="utf-8").read()
        for report in self.pack["reports"]:
            self.assertIn(report["id"] + ".md", index)

    def test_timeline_is_a_review_sample_with_two_observed_events(self):
        timeline = self.pack["timeline"]
        self.assertGreaterEqual(len(timeline), 100)
        self.assertEqual(len({event["account"] for event in timeline}), 4)
        observed = [event for event in timeline if event["observed"]]
        self.assertEqual(len(observed), 2)
        self.assertEqual({event["action"] for event in observed}, {"AssumeRole", "CreatePolicyVersion"})
        self.assertTrue(all(event["time"] for event in timeline))

    def test_history_records_the_fleet_reports_and_scale_run(self):
        history = self.pack["history"]
        self.assertGreaterEqual(len(history), 3)
        self.assertEqual({entry["event"] for entry in history}, {"Fleet export", "Reports generated", "Scale run"})
        self.assertTrue(all(entry["detail"] for entry in history))

    def test_source_hash_matches_the_bundle_corpus(self):
        self.assertEqual(len(self.pack["fixture"]["sourceHash"]), 16)
        self.assertEqual(self.pack["fixture"]["sourceHash"], reports._hash())

    def test_report_pack_carries_run_history(self):
        self.assertEqual(self.pack["engine"]["name"], "apsis")
        self.assertTrue(self.pack["fleetGenerated"])
        self.assertTrue(self.pack["generated"])


if __name__ == "__main__":
    unittest.main()
