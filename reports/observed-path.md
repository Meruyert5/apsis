# The observed path

**Question:** Which route is proven by CloudTrail, and what remains theoretical?

**Verdict:** Two edges and two routes observed. The full low-role → mid-role → administrator walk is proven; the other six low roles are not.

**Confidence:** high for the observed edges; low for the unobserved remainder

**Null hypothesis:** The event stream contains no matching actor/action/target triple, so the route remains theoretical.

| Metric | Value |
| --- | --- |
| Events | 500,000 |
| Matched | 2 |
| Observed edges | 2 |
| Observed routes | 2 |
| Unmatched | 499,998 |

## Hypothesis

If actor ARN, action family and target agree, the low-role assumption and the mid-role policy write should be observed; read-only noise should not mark an edge.

Null hypothesis: The event stream contains no matching actor/action/target triple, so the route remains theoretical.

## Timeline sample

The console carries a deterministic review sample from the stream. The two observed events are marked; the rest are read-only noise.

## Why the verdict holds

The actor ARN, action family and target role/policy agree on both observed edges. The overlay does not mark an edge on an action alone.

The second observed route is the mid-role suffix, because the mid role is itself a credential-holding identity.

## What was benign

499,998 events are unmatched read-only calls. They are counted, not discarded, so the ratio is visible.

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

## Limits

- The stream is synthetic NDJSON and carries only the fields the overlay reads.
- An observed edge proves the modelled step, not every possible action by that principal.
- No production detection precision is claimed.
