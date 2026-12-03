# Fleet posture

**Question:** Which accounts carry the most exposure, and what single cut closes the fleet?

**Verdict:** 512 routes across 64 accounts, closed by 128 cut edges; 2 edges observed in the event overlay.

**Confidence:** high for coverage; medium for prioritisation

**Null hypothesis:** The accounts differ in topology, route count or cut size.

| Metric | Value |
| --- | --- |
| Accounts | 64 |
| Identities | 1,024 |
| Routes | 512 |
| Cut edges | 128 |
| Events | 500,000 |

## Hypothesis

If the 64 accounts share the same 16-identity topology, the fleet totals should reconcile exactly to 1,024 identities, 512 routes and 128 cut edges.

Null hypothesis: The accounts differ in topology, route count or cut size.

## Method

Build every account from the synthetic fleet, enumerate up to four routes per source, run the exact minimum cut, then stream the 500,000-event CloudTrail file through the overlay index.

Every number below is recomputed from the committed bundles and the event stream.

## Most exposed accounts

Each account has the same eight-route topology; the ordering is stable by key after the route count.

| Account | Region | Identities | Routes | Cut |
| --- | --- | --- | --- | --- |
| acct-64 | ap-southeast-2 | 16 | 8 | 2 |
| acct-63 | eu-west-1 | 16 | 8 | 2 |
| acct-62 | us-west-2 | 16 | 8 | 2 |
| acct-61 | us-east-1 | 16 | 8 | 2 |
| acct-60 | ap-southeast-2 | 16 | 8 | 2 |
| acct-59 | eu-west-1 | 16 | 8 | 2 |
| acct-58 | us-west-2 | 16 | 8 | 2 |
| acct-57 | us-east-1 | 16 | 8 | 2 |
| acct-56 | ap-southeast-2 | 16 | 8 | 2 |
| acct-55 | eu-west-1 | 16 | 8 | 2 |

## What was benign

The 499,998 unmatched events are read-only API calls. They do not mark an edge. The synthetic break-glass administrator is isolated and unreachable from every route source.

## Evidence table

Every row is an edge in the acct-01 bundle. `observed` means the CloudTrail overlay matched actor, action family and target; `theoretical` means the graph permits the step but the event stream does not prove it.

| Edge | Technique | Source → target | Actions | Conditional | Evidence | First seen |
| --- | --- | --- | --- | --- | --- | --- |
| e2 | assume_role | Low privilege 01 → Mid role A | sts:AssumeRole | no | observed | 2026-11-16T18:00:00Z |
| e3 | assume_role | Low privilege 02 → Mid role B | sts:AssumeRole | no | theoretical | — |
| e4 | assume_role | Low privilege 03 → Mid role A | sts:AssumeRole | no | theoretical | — |
| e5 | assume_role | Low privilege 04 → Mid role B | sts:AssumeRole | no | theoretical | — |
| e6 | assume_role | Low privilege 05 → Mid role A | sts:AssumeRole | no | theoretical | — |
| e7 | assume_role | Low privilege 06 → Mid role B | sts:AssumeRole | no | theoretical | — |
| e8 | iam_create_policy_version | Mid role A → Administrator | iam:CreatePolicyVersion | no | observed | 2026-11-16T18:01:30Z |
| e9 | iam_create_policy_version | Mid role B → Administrator | iam:CreatePolicyVersion | no | theoretical | — |

## Impact

A route is not a policy finding. It is a reachable chain of permissions from a credential-holding identity to administrator; the impact is the account authority at the end of that chain.

## Remediation

Revoke `iam:CreatePolicyVersion` from both mid-role policies, or isolate the policy platform role. Keep the break-glass administrator isolated; it is not reachable from any route source.

| Permission step | Edges removed | Routes killed |
| --- | --- | --- |
| iam:CreatePolicyVersion | 3 | 8 |

## Verification

Re-run the survey after the cut and confirm zero routes from every identity. The report freshness gate re-runs the fleet and fails if the source hash, Markdown or timeline no longer match.

## ATT&CK

| Technique | Name | Edges |
| --- | --- | --- |
| T1078.004 | Cross-role assumption | 6 edges |
| T1098.003 | New version of an attached policy | 2 edges |

## Citations

| Edge | Account | Technique | Source → target | Evidence |
| --- | --- | --- | --- | --- |
| `e2` | `710000000001` | `assume_role` | Low privilege 01 → Mid role A | f01-low-a allows sts:AssumeRole on arn:aws:iam::710000000001:role/f01-mid-a |
| `e8` | `710000000001` | `iam_create_policy_version` | Mid role A → Administrator | f01-mid-a-policy allows iam:CreatePolicyVersion on arn:aws:iam::710000000001:policy/f01-mid-a-policy |
| `e9` | `710000000001` | `iam_create_policy_version` | Mid role B → Administrator | f01-mid-b-policy allows iam:CreatePolicyVersion on arn:aws:iam::710000000001:policy/f01-mid-b-policy |

## Limits

- Synthetic, not a production precision or recall claim.
- 18 modelled primitives; SCPs, permission boundaries and resource-policy coverage are outside the graph.
- The event stream is synthetic NDJSON, not a raw CloudTrail delivery.
