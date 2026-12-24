"""Read-only live IAM collection over boto3.

The engine has no AWS SDK dependency. This module is the optional bridge for a
real account: it calls **one** read-only IAM API, follows its ``Marker``
pagination, and hands the merged authorization dump to ``aws_import.convert``.

    pip install "apsis-iam[aws]"
    apsis collect -o account.json --profile audit
    apsis scan -s account.json

Nothing here calls a mutating API. ``--dry-run`` does not import boto3 or need
credentials; it prints the single API call and the least-privilege IAM policy
that permits it. ``--endpoint-url`` points the same code at LocalStack or
another AWS-compatible endpoint.
"""

from __future__ import annotations

import copy
import importlib
from typing import Any, Callable, Dict, List, Optional, Tuple

from . import aws_import

READ_ACTION = "iam:GetAccountAuthorizationDetails"

#: The smallest IAM policy that allows a live collection. IAM authorization
#: details are account-wide and do not support resource-level permissions, so
#: the Resource is ``*`` and the Action is exactly one read-only API.
READ_ONLY_POLICY: Dict[str, Any] = {
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "ApsisReadAccountAuthorizationDetails",
            "Effect": "Allow",
            "Action": [READ_ACTION],
            "Resource": "*",
        }
    ],
}

#: Everything a dry run would call. Kept as data so tests can assert it.
READ_CALLS: Tuple[Dict[str, str], ...] = (
    {
        "service": "iam",
        "operation": "GetAccountAuthorizationDetails",
        "action": READ_ACTION,
        "pagination": "Marker",
        "mode": "read-only",
    },
)

DETAIL_KEYS = ("UserDetailList", "GroupDetailList", "RoleDetailList", "Policies")
DEFAULT_MAX_PAGES = 500


class LiveCollectError(RuntimeError):
    """A live collection could not run or did not complete."""


def policy() -> Dict[str, Any]:
    """Return a fresh copy of the least-privilege policy."""
    return copy.deepcopy(READ_ONLY_POLICY)


def dry_run_plan() -> Dict[str, Any]:
    """What ``--dry-run`` promises: API calls and the policy that allows them."""
    return {
        "dryRun": True,
        "readOnly": True,
        "calls": [dict(call) for call in READ_CALLS],
        "policy": policy(),
    }


def _wrap_error(error: Exception) -> LiveCollectError:
    response = getattr(error, "response", None)
    if isinstance(response, dict):
        detail = response.get("Error", {})
        code = str(detail.get("Code") or type(error).__name__)
        message = str(detail.get("Message") or error)
        return LiveCollectError("AWS %s: %s" % (code, message))
    text = str(error) or type(error).__name__
    return LiveCollectError("live collection failed: %s" % text)


def _make_client(profile: Optional[str], region: str, endpoint_url: Optional[str]) -> Any:
    """Create a boto3 IAM client, with a useful error when boto3 is absent."""
    try:
        boto3 = importlib.import_module("boto3")
    except ImportError as error:
        raise LiveCollectError(
            "boto3 is required for live collection; install the extra with "
            "pip install 'apsis-iam[aws]' or pass --input with a saved export"
        ) from error

    try:
        session = boto3.Session(profile_name=profile, region_name=region)
        if endpoint_url:
            return session.client("iam", region_name=region, endpoint_url=endpoint_url)
        return session.client("iam", region_name=region)
    except Exception as error:  # botocore raises several credential/profile types
        raise _wrap_error(error) from error


def fetch_details(client: Any, max_pages: int = DEFAULT_MAX_PAGES) -> Tuple[Dict[str, Any], int]:
    """Fetch every page of ``get_account_authorization_details`` and merge it.

    Only the four list fields the converter reads are returned. Policies are
    de-duplicated by ARN across pages. ``client`` only needs one method, so a
    fake or a LocalStack client can be passed in tests.
    """
    if max_pages < 1:
        raise ValueError("max_pages must be at least 1")

    merged: Dict[str, List[Any]] = {key: [] for key in DETAIL_KEYS}
    policies_by_arn: Dict[str, int] = {}
    marker: Optional[str] = None
    pages = 0

    while True:
        if pages >= max_pages:
            raise LiveCollectError(
                "authorization details exceeded %d pages; refusing to loop forever" % max_pages
            )
        request: Dict[str, Any] = {}
        if marker:
            request["Marker"] = marker
        response = client.get_account_authorization_details(**request)
        pages += 1

        for key in ("UserDetailList", "GroupDetailList", "RoleDetailList"):
            items = response.get(key) or []
            if items:
                merged[key].extend(items)

        for item in response.get("Policies") or []:
            arn = str(item.get("Arn") or "")
            if arn and arn in policies_by_arn:
                index = policies_by_arn[arn]
                # Keep one entry per managed policy; a later page wins only if
                # the earlier entry was empty.
                if not merged["Policies"][index].get("PolicyVersionList") and item.get("PolicyVersionList"):
                    merged["Policies"][index] = item
                continue
            if arn:
                policies_by_arn[arn] = len(merged["Policies"])
            merged["Policies"].append(item)

        next_marker = response.get("Marker")
        if not response.get("IsTruncated") or not next_marker:
            break
        if next_marker == marker:
            raise LiveCollectError("AWS returned the same pagination marker twice")
        marker = str(next_marker)

    return merged, pages


def collect_details(
    profile: Optional[str] = None,
    region: str = "us-east-1",
    endpoint_url: Optional[str] = None,
    client: Any = None,
    max_pages: int = DEFAULT_MAX_PAGES,
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """Read an AWS account's IAM authorization details; return dump and metadata."""
    try:
        target = client if client is not None else _make_client(profile, region, endpoint_url)
        details, pages = fetch_details(target, max_pages=max_pages)
    except LiveCollectError:
        raise
    except Exception as error:
        raise _wrap_error(error) from error
    return details, {
        "api": [READ_ACTION],
        "pages": pages,
        "readOnly": True,
        "endpointUrl": endpoint_url or "",
    }


def collect_scenario(
    name: str = "aws-account",
    profile: Optional[str] = None,
    region: str = "us-east-1",
    endpoint_url: Optional[str] = None,
    client: Any = None,
    max_pages: int = DEFAULT_MAX_PAGES,
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """Collect live IAM details and convert them to a loadable scenario."""
    details, meta = collect_details(
        profile=profile, region=region, endpoint_url=endpoint_url,
        client=client, max_pages=max_pages,
    )
    scenario = aws_import.convert(details, name=name or "aws-account", region=region)
    scenario["title"] = "AWS account %s" % scenario["account_id"]
    scenario["source"] = {
        "kind": "aws-iam-live",
        "api": meta["api"],
        "pages": meta["pages"],
        "readOnly": True,
    }
    return scenario, meta
