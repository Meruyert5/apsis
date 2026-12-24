from __future__ import annotations

import copy
import json
import os
import sys
import tempfile
import unittest
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from apsis import aws_import, build, load_scenario, paths  # noqa: E402
from apsis.sever import sever  # noqa: E402


DETAILS = {
    "UserDetailList": [{
        "UserName": "alice",
        "Arn": "arn:aws:iam::111122223333:user/alice",
        "GroupList": ["developers"],
        "AttachedManagedPolicies": [{"PolicyArn": "arn:aws:iam::111122223333:policy/ReadOnly"}],
        "UserPolicyList": [{
            "PolicyName": "inline",
            "PolicyDocument": {"Version": "2012-10-17", "Statement": [{"Effect": "Allow", "Action": "s3:GetObject", "Resource": "*"}]},
        }],
    }],
    "GroupDetailList": [{
        "GroupName": "developers",
        "Arn": "arn:aws:iam::111122223333:group/developers",
        "AttachedManagedPolicies": [],
        "GroupPolicyList": [],
    }],
    "RoleDetailList": [{
        "RoleName": "deploy",
        "Arn": "arn:aws:iam::111122223333:role/deploy",
        "Description": "Deployment",
        "AssumeRolePolicyDocument": {
            "Version": "2012-10-17",
            "Statement": [{"Effect": "Allow", "Principal": {"AWS": "arn:aws:iam::111122223333:root"}, "Action": "sts:AssumeRole"}],
        },
        "AttachedManagedPolicies": [{"PolicyArn": "arn:aws:iam::111122223333:policy/ReadOnly"}],
        "RolePolicyList": [],
    }],
    "Policies": [{
        "PolicyName": "ReadOnly",
        "Arn": "arn:aws:iam::111122223333:policy/ReadOnly",
        "PolicyVersionList": [{
            "IsDefaultVersion": True,
            "Document": urllib.parse.quote(json.dumps({
                "Version": "2012-10-17",
                "Statement": [{"Effect": "Allow", "Action": "s3:Get*", "Resource": "*"}],
            })),
        }],
    }],
}


class ImportTest(unittest.TestCase):
    def test_converter_keeps_users_groups_roles_and_policies(self):
        scenario = aws_import.convert(DETAILS, name="imported")
        self.assertEqual(scenario["account_id"], "111122223333")
        identities = {item["id"]: item for item in scenario["identities"]}
        self.assertIn("user-alice", identities)
        self.assertIn("group-developers", identities)
        self.assertIn("role-deploy", identities)
        self.assertEqual(identities["user-alice"]["groups"], ["group-developers"])
        self.assertTrue(identities["user-alice"]["attached"])
        self.assertTrue(identities["role-deploy"]["trust"])
        self.assertTrue(any("111122223333" in item for item in identities["role-deploy"]["trust"]))

    def test_managed_policy_document_is_url_decoded(self):
        scenario = aws_import.convert(DETAILS)
        policy = next(item for item in scenario["policies"].values() if item["Name"] == "ReadOnly")
        self.assertEqual(policy["Document"]["Statement"][0]["Action"], "s3:Get*")

    def test_from_file_writes_a_loadable_scenario(self):
        with tempfile.TemporaryDirectory() as directory:
            source = os.path.join(directory, "details.json")
            target = os.path.join(directory, "account.json")
            with open(source, "w", encoding="utf-8") as handle:
                json.dump(DETAILS, handle)
            scenario = aws_import.from_file(target, source, name="imported")
            with open(target, encoding="utf-8") as handle:
                loaded = json.load(handle)
            self.assertEqual(loaded["name"], "imported")
            self.assertEqual(len(loaded["identities"]), len(scenario["identities"]))
            self.assertEqual(loaded["account_id"], "111122223333")


class ImportWarningsTest(unittest.TestCase):
    def test_converter_warns_about_things_the_model_does_not_subtract(self):
        details = copy.deepcopy(DETAILS)
        user = details["UserDetailList"][0]
        user["PermissionsBoundary"] = {
            "PermissionsBoundaryType": "Policy",
            "PermissionsBoundaryArn": "arn:aws:iam::111122223333:policy/Boundary",
        }
        user["AttachedManagedPolicies"].append({
            "PolicyArn": "arn:aws:iam::111122223333:policy/MissingPolicy"
        })
        details["RoleDetailList"][0]["AssumeRolePolicyDocument"] = {
            "Version": "2012-10-17",
            "Statement": {
                "Effect": "Allow",
                "Principal": {"AWS": ["arn:aws:iam::111122223333:root"]},
                "Action": "sts:AssumeRole",
                "Condition": {"StringEquals": {"aws:PrincipalOrgID": "o-example"}},
            },
        }
        details["Policies"][0]["PolicyVersionList"][0]["IsDefaultVersion"] = False

        scenario = aws_import.convert(details)
        warnings = scenario["warnings"]
        self.assertTrue(any("MissingPolicy" in item and "not evaluated" in item for item in warnings))
        self.assertTrue(any("permissions boundary: 1" in item for item in warnings))
        self.assertTrue(any("Role trust policies using Condition or NotPrincipal: 1" in item for item in warnings))
        self.assertTrue(any("no default version was present: 1" in item for item in warnings))

        identities = {item["id"]: item for item in scenario["identities"]}
        self.assertIn("arn:aws:iam::111122223333:root", identities["role-deploy"]["trust"])
        self.assertEqual(scenario["policies"]["managed-readonly"]["Document"]["Statement"], [])

    def test_a_single_statement_trust_document_is_accepted(self):
        self.assertEqual(
            aws_import._trust_principals({
                "Statement": {"Effect": "Allow", "Principal": {"Service": "lambda.amazonaws.com"}}
            }),
            ["lambda.amazonaws.com"],
        )


class SelfEscalationCutTest(unittest.TestCase):
    def dump(self):
        user_arn = "arn:aws:iam::111122223333:user/solo"
        return {
            "UserDetailList": [{
                "UserName": "solo",
                "Arn": user_arn,
                "GroupList": [],
                "AttachedManagedPolicies": [],
                "UserPolicyList": [{
                    "PolicyName": "SelfAdmin",
                    "PolicyDocument": {
                        "Version": "2012-10-17",
                        "Statement": [{
                            "Effect": "Allow",
                            "Action": "iam:AttachUserPolicy",
                            "Resource": user_arn,
                        }],
                    },
                }],
            }],
            "GroupDetailList": [],
            "RoleDetailList": [],
            "Policies": [],
        }

    def test_a_route_to_the_synthetic_admin_is_cut_even_with_no_admin_identity(self):
        with tempfile.TemporaryDirectory() as directory:
            path = os.path.join(directory, "solo.json")
            with open(path, "w", encoding="utf-8") as handle:
                json.dump(aws_import.convert(self.dump(), name="solo"), handle)
            survey = build(load_scenario(path))

        self.assertEqual(survey.admin_ids(), [])
        routes = paths.all_paths(survey)
        self.assertIn("user-solo", routes)
        self.assertEqual(routes["user-solo"][0].nodes[-1], "__admin__")

        result = sever(survey)
        self.assertEqual(result.routes_before, 1)
        self.assertEqual(result.edge_cut.size, 1)
        self.assertEqual(result.permission_steps[0].action, "iam:AttachUserPolicy")
        self.assertTrue(result.closed)


if __name__ == "__main__":
    unittest.main()
