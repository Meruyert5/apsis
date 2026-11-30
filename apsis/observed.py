"""CloudTrail overlay.

The graph is theoretical until an event proves an edge was used. This module
maps a CloudTrail export onto the existing survey edges and marks the ones that
were observed, with the first and last event time.

The mapping is deliberately conservative: an event only marks an edge when the
actor, the action family and (where the event carries one) the target agree.

Large exports are streamed and indexed by source identity. A 500,000-event file
should not rescan every edge for every record; `Overlay` keeps an outgoing-edge
index per survey so each event only looks at that identity's edges.
"""

from __future__ import annotations

import gzip
import json
from dataclasses import dataclass, field
from typing import Any, Dict, Iterator, List, Optional, Sequence, Tuple

from .graph import Survey
from .model import ADMIN

#: CloudTrail event name -> technique id prefix / exact ids.
ACTION_FAMILIES: Dict[str, Tuple[str, ...]] = {
    "assumerole": ("assume_role",),
    "passrole": ("passrole_",),
    "createpolicyversion": ("iam_create_policy_version",),
    "setdefaultpolicyversion": ("iam_set_default_policy_version",),
    "updateassumerolepolicy": ("iam_update_assume_role_policy",),
    "updaterolepolicy": ("iam_update_assume_role_policy",),
    "updatemfa": ("iam_update_assume_role_policy",),
    "attachuserpolicy": ("iam_attach_user_policy",),
    "putuserpolicy": ("iam_put_user_policy",),
    "attachrolepolicy": ("iam_attach_role_policy",),
    "putrolepolicy": ("iam_put_role_policy",),
    "createaccesskey": ("iam_create_access_key",),
    "createloginprofile": ("iam_create_login_profile",),
    "addusertogroup": ("iam_add_user_to_group",),
    "updatefunctioncode": ("lambda_update_code",),
    "sendcommand": ("ssm_send_command",),
}

#: Families that terminate at the synthetic administrator node.
TERMINAL_FAMILIES = {
    "iam_create_policy_version",
    "iam_set_default_policy_version",
    "iam_attach_user_policy",
    "iam_put_user_policy",
}


@dataclass
class Observed:
    events: int = 0
    edges: List[int] = field(default_factory=list)
    routes: List[Tuple[str, ...]] = field(default_factory=list)
    unmatched: int = 0
    generated: str = ""


def _event_name(event: Dict[str, Any]) -> str:
    return str(event.get("eventName") or event.get("event_name") or "").replace(":", "").lower()


def _event_source_arn(event: Dict[str, Any]) -> str:
    identity = event.get("userIdentity") or {}
    return str(identity.get("arn") or identity.get("principalId") or "")


def _event_source_name(event: Dict[str, Any]) -> str:
    identity = event.get("userIdentity") or {}
    return str(
        identity.get("userName")
        or identity.get("sessionContext", {}).get("sessionIssuer", {}).get("userName")
        or ""
    )


def _event_account(event: Dict[str, Any]) -> str:
    """The account that received the event, when the export carries one."""
    account = event.get("recipientAccountId") or event.get("accountId")
    if account:
        return str(account)
    arn = _event_source_arn(event)
    parts = arn.split(":")
    if len(parts) > 4 and parts[0] == "arn":
        return parts[4]
    return ""


def account_of(event: Dict[str, Any]) -> str:
    """Public helper used by the fleet-scale runner to route an event."""
    return _event_account(event)


def _event_target_arn(event: Dict[str, Any]) -> str:
    params = event.get("requestParameters") or {}
    for key in ("roleArn", "policyArn", "userName", "groupName", "functionName"):
        value = params.get(key)
        if isinstance(value, str) and value:
            return value
    return ""


def _event_time(event: Dict[str, Any]) -> str:
    return str(event.get("eventTime") or event.get("event_time") or "")


def _events_from_json(raw: Any) -> List[Dict[str, Any]]:
    if isinstance(raw, dict):
        records = raw.get("Records") or raw.get("records") or []
    elif isinstance(raw, list):
        records = raw
    else:
        raise ValueError("CloudTrail file must contain Records or an event list")
    return [event for event in records if isinstance(event, dict)]


def iter_events(path: str) -> Iterator[Dict[str, Any]]:
    """Stream a JSON, JSON-lines, or gzipped JSON-lines CloudTrail export."""
    lower = path.lower()
    if lower.endswith(".json.gz"):
        with gzip.open(path, "rt", encoding="utf-8") as handle:
            for line in handle:
                line = line.strip()
                if line:
                    event = json.loads(line)
                    if isinstance(event, dict):
                        yield event
        return
    if lower.endswith(".ndjson") or lower.endswith(".jsonl") or lower.endswith(".ndjson.gz"):
        opener = gzip.open if lower.endswith(".gz") else open
        with opener(path, "rt", encoding="utf-8") as handle:
            for line in handle:
                line = line.strip()
                if line:
                    event = json.loads(line)
                    if isinstance(event, dict):
                        yield event
        return
    with open(path, "r", encoding="utf-8") as handle:
        raw = json.load(handle)
    for event in _events_from_json(raw):
        yield event


def load_events(path: str) -> List[Dict[str, Any]]:
    return list(iter_events(path))


class Overlay:
    """Incremental overlay state for one survey.

    Build once per account, call `mark` for each event that belongs to that
    account, then `finish` for the summary. The outgoing-edge index keeps the
    work proportional to the number of events plus the matched edges instead of
    events times the whole graph.
    """

    def __init__(self, survey: Survey) -> None:
        self.survey = survey
        self.result = Observed()
        self._by_source: Dict[str, List[int]] = {}
        self._arn_to_id: Dict[str, str] = {}
        self._name_to_id: Dict[str, str] = {}
        for index, edge in enumerate(survey.edges):
            self._by_source.setdefault(edge.source, []).append(index)
        for identity in survey.world.identities.values():
            self._arn_to_id.setdefault(identity.arn, identity.id)
            keys = {
                identity.id.lower(),
                identity.label.lower().replace(" ", "-"),
                identity.label.lower().replace(" ", ""),
            }
            for key in keys:
                if key:
                    self._name_to_id.setdefault(key, identity.id)
            self._name_to_id.setdefault(identity.label.replace(" ", "").lower(), identity.id)

    def _source_id(self, arn: str, name: str) -> Optional[str]:
        if arn:
            match = self._arn_to_id.get(arn)
            if match:
                return match
            suffix = arn.rsplit("/", 1)[-1].replace(" ", "").lower()
            if suffix:
                match = self._name_to_id.get(suffix)
                if match:
                    return match
        if name:
            return self._name_to_id.get(name.lower())
        return None

    def _target_matches(self, edge_target: str, arn: str) -> bool:
        if edge_target == ADMIN:
            return True
        if not arn:
            return True
        node = self.survey.nodes.get(edge_target)
        if node and node.arn and (node.arn == arn or arn.endswith(node.arn.split(":")[-1])):
            return True
        identity = self.survey.world.identities.get(edge_target)
        if identity and identity.arn == arn:
            return True
        resource = self.survey.world.resources.get(edge_target)
        if resource:
            if resource.arn == arn:
                return True
            role = self.survey.world.identities.get(resource.role)
            if role and role.arn == arn:
                return True
        return False

    def mark(self, event: Dict[str, Any]) -> None:
        self.result.events += 1
        name = _event_name(event)
        family = ACTION_FAMILIES.get(name)
        if family is None:
            self.result.unmatched += 1
            return
        source_id = self._source_id(_event_source_arn(event), _event_source_name(event))
        if source_id is None:
            self.result.unmatched += 1
            return
        target_arn = _event_target_arn(event)
        candidates = [
            index
            for index in self._by_source.get(source_id, [])
            if any(self.survey.edges[index].technique == prefix
                   or self.survey.edges[index].technique.startswith(prefix)
                   for prefix in family)
            and self._target_matches(self.survey.edges[index].target, target_arn)
        ]
        if not candidates:
            self.result.unmatched += 1
            return
        stamp = _event_time(event)
        for index in candidates:
            edge = self.survey.edges[index]
            edge.observed = True
            if not edge.first_seen or (stamp and stamp < edge.first_seen):
                edge.first_seen = stamp
            if not edge.last_seen or (stamp and stamp > edge.last_seen):
                edge.last_seen = stamp
            if index not in self.result.edges:
                self.result.edges.append(index)

    def finish(self) -> Observed:
        from . import paths as pathmod

        self.result.edges.sort()
        for source, group in pathmod.all_paths(self.survey, limit=4).items():
            for route in group:
                indices = [int(edge_id[1:]) for edge_id in route.edges]
                if indices and all(self.survey.edges[index].observed for index in indices):
                    self.result.routes.append(tuple(route.edges))
        return self.result


def overlay(survey: Survey, events: Sequence[Dict[str, Any]]) -> Observed:
    """Mark survey edges observed by the events. Returns the summary."""
    tracker = Overlay(survey)
    for event in events:
        tracker.mark(event)
    return tracker.finish()


def summary(result: Observed) -> Dict[str, Any]:
    return {
        "events": result.events,
        "observedEdges": len(result.edges),
        "observedRoutes": len(result.routes),
        "unmatched": result.unmatched,
        "edges": ["e%d" % index for index in result.edges],
    }
