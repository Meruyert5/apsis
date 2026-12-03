# The observed path

**Question:** Which route is proven by CloudTrail, and what remains theoretical?

**Verdict:** Two edges and two routes observed. The full low-role → mid-role → administrator walk is proven; the other six low roles are not.

| Metric | Value |
| --- | --- |
| Events | 500,000 |
| Matched | 2 |
| Observed edges | 2 |
| Observed routes | 2 |
| Unmatched | 499,998 |

## Timeline sample

The console carries a deterministic review sample from the stream. The two observed events are marked; the rest are read-only noise.

## Why the verdict holds

The actor ARN, action family and target role/policy agree on both observed edges. The overlay does not mark an edge on an action alone.

The second observed route is the mid-role suffix, because the mid role is itself a credential-holding identity.

## What was benign

499,998 events are unmatched read-only calls. They are counted, not discarded, so the ratio is visible.

## Citations

| Edge | Account | Technique | Source → target | Evidence |
| --- | --- | --- | --- | --- |
| `e2` | `710000000001` | `assume_role` | Low privilege 01 → Mid role A | f01-low-a allows sts:AssumeRole on arn:aws:iam::710000000001:role/f01-mid-a |
| `e8` | `710000000001` | `iam_create_policy_version` | Mid role A → Administrator | f01-mid-a-policy allows iam:CreatePolicyVersion on arn:aws:iam::710000000001:policy/f01-mid-a-policy |

## Limits

- The stream is synthetic NDJSON and carries only the fields the overlay reads.
- An observed edge proves the modelled step, not every possible action by that principal.
- No production detection precision is claimed.
