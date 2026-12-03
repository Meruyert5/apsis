# Cut verification

**Question:** After removing the two mid-role policy edges, does any route remain?

**Verdict:** 0 routes after the cut, 0 writes. The cut is exact for the modelled graph.

**Confidence:** high for the graph-exact cut

**Null hypothesis:** Removing the two policy writes leaves a surviving route through a different edge.

| Metric | Value |
| --- | --- |
| Routes before | 8 |
| Routes after | 0 |
| Edges cut | 2 |
| Writes | 0 |
| Permission steps | 1 |

## Hypothesis

If the two mid-role policy writes are removed, no source should retain a walk to administrator.

Null hypothesis: Removing the two policy writes leaves a surviving route through a different edge.

## Cut edges

The two edges share a technique and a target type. The console simulator lets a reviewer remove either edge and see whether any route survives.

| Edge | Source | Target | Technique |
| --- | --- | --- | --- |
| e8 | Mid role A | Administrator | iam_create_policy_version |
| e9 | Mid role B | Administrator | iam_create_policy_version |

## Permission steps

The human-readable remediation is smaller than the edge list: remove CreatePolicyVersion from the two mid-role policies and keep the break-glass administrator isolated.

## Residual risk

The cut is exact for the committed edges. It does not prove the absence of an unmodelled escalation technique, a permission boundary change, or a future policy version.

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
| `e8` | `710000000001` | `iam_create_policy_version` | Mid role A → Administrator | f01-mid-a-policy allows iam:CreatePolicyVersion on arn:aws:iam::710000000001:policy/f01-mid-a-policy |
| `e9` | `710000000001` | `iam_create_policy_version` | Mid role B → Administrator | f01-mid-b-policy allows iam:CreatePolicyVersion on arn:aws:iam::710000000001:policy/f01-mid-b-policy |

## Limits

- The cut is graph-exact, not a production change plan.
- No write is performed; the simulator is read-only.
- Unmodelled services and controls are outside the proof.
