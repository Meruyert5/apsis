from __future__ import annotations

import contextlib
import io
import json
import os
import sys
import tempfile
import unittest
from unittest import mock

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from apsis import live  # noqa: E402
from apsis.cli import main  # noqa: E402


def quiet(argv):
    buffer = io.StringIO()
    with contextlib.redirect_stdout(buffer), contextlib.redirect_stderr(io.StringIO()):
        code = main(argv)
    return code, buffer.getvalue()


def details_page(users=None, roles=None, groups=None, policies=None, marker=None, truncated=False):
    page = {
        "UserDetailList": users or [],
        "RoleDetailList": roles or [],
        "GroupDetailList": groups or [],
        "Policies": policies or [],
        "IsTruncated": truncated,
    }
    if marker is not None:
        page["Marker"] = marker
    return page


def policy_entry(name="ReadOnly", arn=None, actions=("s3:GetObject",), default=True):
    arn = arn or "arn:aws:iam::111122223333:policy/%s" % name
    versions = [{"IsDefaultVersion": True, "Document": {
        "Version": "2012-10-17",
        "Statement": [{"Effect": "Allow", "Action": list(actions), "Resource": "*"}],
    }}] if default else []
    return {"PolicyName": name, "Arn": arn, "PolicyVersionList": versions}


def user_entry(name="alice", **extra):
    item = {
        "UserName": name,
        "Arn": "arn:aws:iam::111122223333:user/%s" % name,
        "GroupList": [],
        "AttachedManagedPolicies": [],
        "UserPolicyList": [],
    }
    item.update(extra)
    return item


def role_entry(name="deploy", trusted="arn:aws:iam::111122223333:root", **extra):
    item = {
        "RoleName": name,
        "Arn": "arn:aws:iam::111122223333:role/%s" % name,
        "AssumeRolePolicyDocument": {
            "Version": "2012-10-17",
            "Statement": [{
                "Effect": "Allow",
                "Principal": {"AWS": trusted},
                "Action": "sts:AssumeRole",
            }],
        },
        "AttachedManagedPolicies": [],
        "RolePolicyList": [],
    }
    item.update(extra)
    return item


class FakeClient:
    def __init__(self, pages):
        self.pages = pages
        self.calls = []

    def get_account_authorization_details(self, **kwargs):
        self.calls.append(kwargs)
        if len(self.calls) > len(self.pages):
            raise AssertionError("unexpected extra page request")
        return self.pages[len(self.calls) - 1]


class FakeAwsError(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.response = {"Error": {"Code": code, "Message": message}}


class FetchDetailsTest(unittest.TestCase):
    def test_follows_marker_pagination_and_merges_pages(self):
        shared = policy_entry("Shared")
        client = FakeClient([
            details_page(users=[user_entry("alice")], policies=[shared], marker="m2", truncated=True),
            details_page(roles=[role_entry("deploy")], policies=[shared, policy_entry("Extra")]),
        ])
        merged, pages = live.fetch_details(client)

        self.assertEqual(pages, 2)
        self.assertEqual(client.calls, [{}, {"Marker": "m2"}])
        self.assertEqual([u["UserName"] for u in merged["UserDetailList"]], ["alice"])
        self.assertEqual([r["RoleName"] for r in merged["RoleDetailList"]], ["deploy"])
        names = sorted(p["PolicyName"] for p in merged["Policies"])
        self.assertEqual(names, ["Extra", "Shared"])
        self.assertEqual(len(merged["Policies"]), 2)

    def test_keeps_a_later_page_policy_when_the_first_copy_has_no_versions(self):
        empty = policy_entry("Shared", default=False)
        filled = policy_entry("Shared")
        client = FakeClient([
            details_page(policies=[empty], marker="m2", truncated=True),
            details_page(policies=[filled]),
        ])
        merged, _ = live.fetch_details(client)
        self.assertEqual(len(merged["Policies"]), 1)
        self.assertTrue(merged["Policies"][0]["PolicyVersionList"])

    def test_page_guard_refuses_a_runaway_loop(self):
        client = FakeClient([details_page(marker="m2", truncated=True), details_page(marker="m3", truncated=True)])
        with self.assertRaises(live.LiveCollectError) as ctx:
            live.fetch_details(client, max_pages=1)
        self.assertIn("exceeded 1 pages", str(ctx.exception))

    def test_repeated_marker_is_rejected(self):
        client = FakeClient([
            details_page(marker="same", truncated=True),
            details_page(marker="same", truncated=True),
        ])
        with self.assertRaises(live.LiveCollectError) as ctx:
            live.fetch_details(client)
        self.assertIn("same pagination marker", str(ctx.exception))

    def test_collect_wraps_aws_errors(self):
        class Failing:
            def get_account_authorization_details(self, **kwargs):
                raise FakeAwsError("AccessDenied", "not allowed")

        with self.assertRaises(live.LiveCollectError) as ctx:
            live.collect_details(client=Failing())
        self.assertIn("AWS AccessDenied: not allowed", str(ctx.exception))

    def test_missing_boto3_explains_the_extra(self):
        with mock.patch.dict(sys.modules, {"boto3": None}):
            with self.assertRaises(live.LiveCollectError) as ctx:
                live._make_client(None, "us-east-1", None)
        self.assertIn("apsis-iam[aws]", str(ctx.exception))
        self.assertIn("--input", str(ctx.exception))


class ReadOnlyContractTest(unittest.TestCase):
    def test_policy_is_exactly_one_read_only_action(self):
        payload = live.policy()
        self.assertEqual(len(payload["Statement"]), 1)
        statement = payload["Statement"][0]
        self.assertEqual(statement["Effect"], "Allow")
        self.assertEqual(statement["Action"], ["iam:GetAccountAuthorizationDetails"])
        self.assertEqual(statement["Resource"], "*")

    def test_docs_policy_matches_the_engine(self):
        path = os.path.join(ROOT, "docs", "read-only-policy.json")
        with open(path, "r", encoding="utf-8") as handle:
            committed = json.load(handle)
        self.assertEqual(committed, live.policy())

    def test_dry_run_plan_matches_the_policy_and_has_one_call(self):
        plan = live.dry_run_plan()
        self.assertTrue(plan["dryRun"])
        self.assertTrue(plan["readOnly"])
        self.assertEqual(len(plan["calls"]), 1)
        call = plan["calls"][0]
        self.assertEqual(call["action"], live.READ_ACTION)
        self.assertEqual(call["operation"], "GetAccountAuthorizationDetails")
        self.assertEqual(plan["policy"], live.policy())

    def test_dry_run_never_calls_boto3(self):
        buffer = io.StringIO()
        with mock.patch("apsis.live._make_client", side_effect=AssertionError("must not create a client")):
            with contextlib.redirect_stdout(buffer):
                code = main(["collect", "--dry-run"])
        self.assertEqual(code, 0)
        text = buffer.getvalue()
        self.assertIn("no AWS calls made", text)
        self.assertIn("iam:GetAccountAuthorizationDetails", text)
        self.assertIn("apsis policy", text)


class CollectScenarioTest(unittest.TestCase):
    def setUp(self):
        self.client = FakeClient([
            details_page(
                users=[user_entry("alice", PermissionsBoundary={"PermissionsBoundaryType": "Policy", "PermissionsBoundaryArn": "arn:aws:iam::111122223333:policy/Boundary"})],
                groups=[{"GroupName": "devs", "Arn": "arn:aws:iam::111122223333:group/devs", "AttachedManagedPolicies": [], "GroupPolicyList": []}],
                policies=[policy_entry("AdminAccess", actions=("*",))],
                marker="m2",
                truncated=True,
            ),
            details_page(
                roles=[role_entry("deploy", trusted="arn:aws:iam::111122223333:root")],
                policies=[policy_entry("ReadOnly")],
            ),
        ])

    def test_collect_scenario_builds_a_loadable_scenario_with_metadata(self):
        scenario, meta = live.collect_scenario(name="live-test", client=self.client)
        self.assertEqual(meta["api"], [live.READ_ACTION])
        self.assertEqual(meta["pages"], 2)
        self.assertTrue(meta["readOnly"])
        self.assertEqual(scenario["name"], "live-test")
        self.assertEqual(scenario["account_id"], "111122223333")
        self.assertEqual(scenario["title"], "AWS account 111122223333")
        self.assertEqual(scenario["source"]["kind"], "aws-iam-live")
        self.assertEqual(scenario["source"]["pages"], 2)
        ids = {item["id"] for item in scenario["identities"]}
        self.assertEqual(ids, {"user-alice", "group-devs", "role-deploy"})
        self.assertTrue(any("permissions boundary" in warning for warning in scenario["warnings"]))
        self.assertEqual(len(scenario["policies"]), 2)

    def test_cli_collect_writes_file_and_reports_json(self):
        scenario, meta = live.collect_scenario(name="live-cli", client=self.client)
        with tempfile.TemporaryDirectory() as directory:
            target = os.path.join(directory, "collect-live.json")
            with mock.patch("apsis.live.collect_scenario", return_value=(scenario, meta)):
                code, output = quiet(["collect", "-o", target, "--json"])
            self.assertEqual(code, 0)
            summary = json.loads(output)
            self.assertEqual(summary["output"], target)
            self.assertEqual(summary["identities"], 3)
            self.assertEqual(summary["managedPolicies"], 2)
            self.assertEqual(summary["pages"], 2)
            self.assertEqual(summary["api"], [live.READ_ACTION])
            with open(target, "r", encoding="utf-8") as handle:
                written = json.load(handle)
            self.assertEqual(written["name"], "live-cli")

    def test_cli_collect_requires_output_without_dry_run(self):
        with self.assertRaises(SystemExit) as ctx:
            quiet(["collect"])
        self.assertIn("--out", str(ctx.exception))

    def test_cli_collect_reports_a_collection_error_as_exit(self):
        with tempfile.TemporaryDirectory() as directory:
            target = os.path.join(directory, "never.json")
            with mock.patch("apsis.live.collect_scenario", side_effect=live.LiveCollectError("AWS AccessDenied: nope")):
                with self.assertRaises(SystemExit) as ctx:
                    quiet(["collect", "-o", target])
            self.assertIn("AccessDenied", str(ctx.exception))

    def test_policy_command_prints_valid_json(self):
        code, output = quiet(["policy"])
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(output), live.policy())


@unittest.skipUnless(
    os.environ.get("APSIS_LOCALSTACK_ENDPOINT"),
    "set APSIS_LOCALSTACK_ENDPOINT=http://localhost:4566 to run the LocalStack collector test",
)
class LocalStackCollectTest(unittest.TestCase):
    def test_collect_from_localstack(self):
        import boto3

        endpoint = os.environ["APSIS_LOCALSTACK_ENDPOINT"]
        client = boto3.client(
            "iam",
            endpoint_url=endpoint,
            region_name="us-east-1",
            aws_access_key_id=os.environ.get("AWS_ACCESS_KEY_ID", "test"),
            aws_secret_access_key=os.environ.get("AWS_SECRET_ACCESS_KEY", "test"),
        )
        name = "apsis-localstack-reader"
        try:
            client.create_user(UserName=name)
        except Exception as error:  # already exists or LocalStack does not implement the API
            if "EntityAlreadyExists" not in str(error) and "Exists" not in str(error):
                self.skipTest("LocalStack IAM setup failed: %s" % error)
        scenario, meta = live.collect_scenario(name="localstack", client=client)
        self.assertIn("user-%s" % name, {item["id"] for item in scenario["identities"]})
        self.assertGreaterEqual(meta["pages"], 1)


if __name__ == "__main__":
    unittest.main()
