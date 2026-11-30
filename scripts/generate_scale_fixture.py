"""Generate the synthetic fleet-scale fixture and CloudTrail scale stream.

The curated sixteen-account fleet stays exactly as it is. This generator writes
a separate 64-account tier under `scenarios/fleet-scale/`, each account with the
same 16-identity topology:

    6 low roles ─┐
                 ├─> mid role A ─> administrator
                 └─> mid role B ─> administrator
    8 filler identities exercise the remaining primitives without reaching admin

That gives 8 routes and a 2-edge minimum cut per account, so the fleet totals
1,024 identities, 512 routes and 128 cut edges. Every one of the 18 registry
primitives is evaluated and at least one edge fires for each of them.

The CloudTrail stream is 500,000 synthetic events. Most are read-only noise; one
account carries a known observed route (low-01 -> mid-a -> administrator). The
file is committed gzipped as newline-delimited JSON, not customer data.
"""

from __future__ import annotations

import argparse
import datetime
import gzip
import json
import os
import random
import sys
from typing import Any, Dict, List

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from apsis.techniques import TECHNIQUES  # noqa: E402

ACCOUNTS = 64
IDENTITIES_PER_ACCOUNT = 16
ROUTES_PER_ACCOUNT = 8
CUT_PER_ACCOUNT = 2
EVENTS = 500_000
REGIONS = ("us-east-1", "us-west-2", "eu-west-1", "ap-southeast-2")
SEED = 20261130


def _arn(kind: str, account: str, region: str, name: str) -> str:
    if kind == "role":
        return "arn:aws:iam::%s:role/%s" % (account, name)
    if kind == "user":
        return "arn:aws:iam::%s:user/%s" % (account, name)
    if kind == "group":
        return "arn:aws:iam::%s:group/%s" % (account, name)
    if kind == "policy":
        return "arn:aws:iam::%s:policy/%s" % (account, name)
    if kind == "lambda":
        return "arn:aws:lambda:%s:%s:function:%s" % (region, account, name)
    if kind == "ec2":
        return "arn:aws:ec2:%s:%s:instance/%s" % (region, account, name)
    return name


def _statement(action: Any, resource: Any) -> Dict[str, Any]:
    return {
        "Effect": "Allow",
        "Action": action,
        "Resource": resource,
    }


def build_account(index: int) -> Dict[str, Any]:
    number = index + 1
    prefix = "f%02d" % number
    account = "7100%08d" % number
    region = REGIONS[index % len(REGIONS)]
    root = "arn:aws:iam::%s:root" % account

    def role(name: str) -> str:
        return _arn("role", account, region, "%s-%s" % (prefix, name))

    mids = {"a": "mid-a", "b": "mid-b"}
    mid_ids = {"a": "%s-mid-a" % prefix, "b": "%s-mid-b" % prefix}
    lows = ["%s-low-%02d" % (prefix, n) for n in range(1, 7)]
    u1, u2, u3 = ("%s-user-%d" % (prefix, n) for n in range(1, 4))
    adm = "%s-admin" % prefix
    r1, r2 = "%s-role-1" % prefix, "%s-role-2" % prefix
    role_arn = _arn("role", account, region, r2)
    g1, g2 = "%s-group-1" % prefix, "%s-group-2" % prefix
    fn, box = "%s-fn" % prefix, "%s-box" % prefix

    policies: Dict[str, Any] = {
        "admin": {
            "Name": "%s-admin" % prefix,
            "Document": {
                "Version": "2012-10-17",
                "Statement": [_statement("*", "*")],
            },
        },
        "read-only": {
            "Name": "%s-read-only" % prefix,
            "Document": {
                "Version": "2012-10-17",
                "Statement": [_statement(["s3:GetObject", "s3:ListBucket"], "*")],
            },
        },
        "mid-a": {
            "Name": "%s-mid-a-policy" % prefix,
            "Document": {
                "Version": "2012-10-17",
                "Statement": [
                    _statement(
                        "iam:CreatePolicyVersion",
                        _arn("policy", account, region, "%s-mid-a-policy" % prefix),
                    )
                ],
            },
        },
        "mid-b": {
            "Name": "%s-mid-b-policy" % prefix,
            "Document": {
                "Version": "2012-10-17",
                "Statement": [
                    _statement(
                        "iam:CreatePolicyVersion",
                        _arn("policy", account, region, "%s-mid-b-policy" % prefix),
                    )
                ],
            },
        },
        "low-a": {
            "Name": "%s-low-a" % prefix,
            "Document": {
                "Version": "2012-10-17",
                "Statement": [_statement("sts:AssumeRole", role(mids["a"]))],
            },
        },
        "low-b": {
            "Name": "%s-low-b" % prefix,
            "Document": {
                "Version": "2012-10-17",
                "Statement": [_statement("sts:AssumeRole", role(mids["b"]))],
            },
        },
        "user-1": {
            "Name": "%s-user-1-policy" % prefix,
            "Document": {
                "Version": "2012-10-17",
                "Statement": [
                    _statement("iam:CreateAccessKey", _arn("user", account, region, u2)),
                    _statement("iam:CreateLoginProfile", _arn("user", account, region, u2)),
                    _statement("iam:AddUserToGroup", _arn("group", account, region, g1)),
                ],
            },
        },
        "role-1": {
            "Name": "%s-role-1-policy" % prefix,
            "Document": {
                "Version": "2012-10-17",
                "Statement": [
                    _statement("sts:AssumeRole", role_arn),
                    _statement("iam:PassRole", role_arn),
                    _statement("lambda:CreateFunction", "*"),
                    _statement("ec2:RunInstances", "*"),
                    _statement("cloudformation:CreateStack", "*"),
                    _statement("glue:CreateDevEndpoint", "*"),
                    _statement("sagemaker:CreateNotebookInstance", "*"),
                    _statement("lambda:UpdateFunctionCode", _arn("lambda", account, region, fn)),
                    _statement("lambda:InvokeFunction", _arn("lambda", account, region, fn)),
                    _statement("ssm:SendCommand", _arn("ec2", account, region, box)),
                    _statement("ec2:DescribeInstances", "*"),
                    _statement("iam:AttachRolePolicy", role_arn),
                    _statement("iam:PutRolePolicy", role_arn),
                    _statement("iam:UpdateAssumeRolePolicy", role_arn),
                    _statement(
                        "iam:CreatePolicyVersion",
                        _arn("policy", account, region, "%s-role-2-policy" % prefix),
                    ),
                    _statement(
                        "iam:SetDefaultPolicyVersion",
                        _arn("policy", account, region, "%s-role-2-policy" % prefix),
                    ),
                ],
            },
        },
        "role-2": {
            "Name": "%s-role-2-policy" % prefix,
            "Document": {
                "Version": "2012-10-17",
                "Statement": [_statement(["s3:GetObject", "logs:PutLogEvents"], "*")],
            },
        },
        "group-2": {
            "Name": "%s-group-2-policy" % prefix,
            "Document": {
                "Version": "2012-10-17",
                "Statement": [
                    _statement("iam:AttachUserPolicy", "*"),
                    _statement("iam:PutUserPolicy", "*"),
                ],
            },
        },
    }

    identities: List[Dict[str, Any]] = []
    for position, low in enumerate(lows):
        identities.append({
            "id": low,
            "name": low,
            "label": "Low privilege %02d" % (position + 1),
            "kind": "role",
            "attached": ["low-a" if position % 2 == 0 else "low-b"],
            "trust": [root],
            "note": "Assumes a mid role with no other escalation surface.",
        })
    identities.extend([
        {
            "id": mid_ids["a"],
            "name": mid_ids["a"],
            "label": "Mid role A",
            "kind": "role",
            "attached": ["mid-a"],
            "trust": [root],
            "note": "Publishes a new version of its own policy.",
        },
        {
            "id": mid_ids["b"],
            "name": mid_ids["b"],
            "label": "Mid role B",
            "kind": "role",
            "attached": ["mid-b"],
            "trust": [root],
            "note": "Publishes a new version of its own policy.",
        },
        {
            "id": u1,
            "name": u1,
            "label": "Filler user 1",
            "kind": "user",
            "attached": ["user-1"],
            "note": "Mints credentials and group membership on a dead-end user.",
        },
        {"id": u2, "name": u2, "label": "Filler user 2", "kind": "user", "attached": ["read-only"], "note": "Dead end."},
        {"id": u3, "name": u3, "label": "Filler user 3", "kind": "user", "attached": ["read-only"], "note": "Dead end."},
        {"id": adm, "name": adm, "label": "Break-glass admin", "kind": "user", "attached": ["admin"], "note": "Isolated administrator; no route reaches it, but it anchors the cut."},
        {
            "id": r1,
            "name": r1,
            "label": "Filler role 1",
            "kind": "role",
            "attached": ["role-1"],
            "trust": [root],
            "note": "Reaches filler role 2 through every compute primitive.",
        },
        {
            "id": r2,
            "name": r2,
            "label": "Filler role 2",
            "kind": "role",
            "attached": ["role-2"],
            "trust": [root, _arn("role", account, region, r1)],
            "note": "Dead end with no administrator path.",
        },
        {
            "id": g1,
            "name": g1,
            "label": "Filler group 1",
            "kind": "group",
            "attached": ["read-only"],
            "note": "Membership target only.",
        },
        {
            "id": g2,
            "name": g2,
            "label": "Filler group 2",
            "kind": "group",
            "attached": ["group-2"],
            "note": "Account-takeover policy but no member and no inbound edge.",
        },
    ])

    assert len(identities) == IDENTITIES_PER_ACCOUNT, len(identities)

    return {
        "name": "fleet-%02d" % number,
        "title": "Fleet account %02d" % number,
        "account_id": account,
        "region": region,
        "severity": "high",
        "summary": "Synthetic scale account: six low roles and two mid roles reach administrator; two shared edges close all eight routes.",
        "signature_source": lows[0],
        "synthetic": True,
        "policies": policies,
        "identities": identities,
        "resources": [
            {"id": fn, "name": fn, "kind": "lambda", "role": r2, "note": "Dead-end function."},
            {"id": box, "name": box, "kind": "ec2", "role": r2, "note": "Dead-end instance."},
        ],
    }


def _write_accounts(out_root: str) -> List[Dict[str, Any]]:
    accounts_root = os.path.join(out_root, "accounts")
    os.makedirs(accounts_root, exist_ok=True)
    manifest_accounts = []
    for index in range(ACCOUNTS):
        account = build_account(index)
        directory = os.path.join(accounts_root, "acct-%02d" % (index + 1))
        os.makedirs(directory, exist_ok=True)
        path = os.path.join(directory, "account.json")
        with open(path, "w", encoding="utf-8", newline="\n") as handle:
            json.dump(account, handle, indent=2)
            handle.write("\n")
        manifest_accounts.append({
            "key": "acct-%02d" % (index + 1),
            "accountId": account["account_id"],
            "region": account["region"],
        })
    return manifest_accounts


def _iso(seconds: int) -> str:
    stamp = datetime.datetime(2026, 11, 16, 18, 0, 0, tzinfo=datetime.timezone.utc)
    return (stamp + datetime.timedelta(seconds=seconds)).isoformat().replace("+00:00", "Z")


def _write_events(out_root: str, accounts: List[Dict[str, Any]]) -> int:
    """Write 500,000 synthetic CloudTrail events as gzipped NDJSON."""
    path = os.path.join(out_root, "cloudtrail-scale.ndjson.gz")
    rng = random.Random(SEED)
    noise = [
        "DescribeInstances",
        "ListBuckets",
        "GetObject",
        "DescribeVolumes",
        "ListRoles",
        "DescribeSecurityGroups",
        "GetCallerIdentity",
    ]
    written = 0

    # The known observed route: low-01 assumes mid-a, mid-a publishes its policy.
    observed = accounts[0]
    prefix = "f01"
    observed_events = [
        {
            "eventTime": _iso(0),
            "eventName": "AssumeRole",
            "recipientAccountId": observed["accountId"],
            "userIdentity": {
                "arn": _arn("role", observed["accountId"], observed["region"], "%s-low-01" % prefix),
                "userName": "%s-low-01" % prefix,
            },
            "requestParameters": {
                "roleArn": _arn("role", observed["accountId"], observed["region"], "%s-mid-a" % prefix)
            },
        },
        {
            "eventTime": _iso(90),
            "eventName": "CreatePolicyVersion",
            "recipientAccountId": observed["accountId"],
            "userIdentity": {
                "arn": _arn("role", observed["accountId"], observed["region"], "%s-mid-a" % prefix),
                "userName": "%s-mid-a" % prefix,
            },
            "requestParameters": {
                "policyArn": _arn("policy", observed["accountId"], observed["region"], "%s-mid-a-policy" % prefix)
            },
        },
    ]

    per_account = (EVENTS - len(observed_events)) // ACCOUNTS
    remainder = (EVENTS - len(observed_events)) - per_account * ACCOUNTS

    with gzip.open(path, "wt", encoding="utf-8", newline="\n", compresslevel=9) as handle:
        for event in observed_events:
            handle.write(json.dumps(event, separators=(",", ":")) + "\n")
            written += 1
        for index, account in enumerate(accounts):
            count = per_account + (1 if index < remainder else 0)
            for offset in range(count):
                number = offset + 1
                name = noise[(number + index) % len(noise)]
                event = {
                    "eventTime": _iso(number * 60 + index),
                    "eventName": name,
                    "recipientAccountId": account["accountId"],
                    "userIdentity": {
                        "userName": "fleet-noise-%02d" % ((offset % 16) + 1),
                    },
                }
                handle.write(json.dumps(event, separators=(",", ":")) + "\n")
                written += 1
    return written


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", default=os.path.join(ROOT, "scenarios", "fleet-scale"))
    parser.add_argument("--accounts-only", action="store_true")
    args = parser.parse_args()

    os.makedirs(args.out, exist_ok=True)
    accounts = _write_accounts(args.out)
    manifest = {
        "name": "fleet-scale",
        "label": "synthetic",
        "description": "Synthetic 64-account scale tier; the curated sixteen-account fleet is unchanged.",
        "seed": SEED,
        "generated": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "accounts": ACCOUNTS,
        "identities": ACCOUNTS * IDENTITIES_PER_ACCOUNT,
        "routes": ACCOUNTS * ROUTES_PER_ACCOUNT,
        "cut": ACCOUNTS * CUT_PER_ACCOUNT,
        "primitives": len(TECHNIQUES),
        "events": 0 if args.accounts_only else EVENTS,
        "accountFiles": accounts,
    }
    events = 0 if args.accounts_only else _write_events(args.out, accounts)
    manifest["events"] = events
    with open(os.path.join(args.out, "manifest.json"), "w", encoding="utf-8", newline="\n") as handle:
        json.dump(manifest, handle, indent=2)
        handle.write("\n")
    print("wrote %d accounts and %d events to %s" % (len(accounts), events, args.out))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

