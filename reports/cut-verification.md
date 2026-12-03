# Cut verification

**Question:** After removing the two mid-role policy edges, does any route remain?

**Verdict:** 0 routes after the cut, 0 writes. The cut is exact for the modelled graph.

| Metric | Value |
| --- | --- |
| Routes before | 8 |
| Routes after | 0 |
| Edges cut | 2 |
| Writes | 0 |
| Permission steps | 1 |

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

## Citations

| Edge | Account | Technique | Source → target | Evidence |
| --- | --- | --- | --- | --- |
| `e8` | `710000000001` | `iam_create_policy_version` | Mid role A → Administrator | f01-mid-a-policy allows iam:CreatePolicyVersion on arn:aws:iam::710000000001:policy/f01-mid-a-policy |
| `e9` | `710000000001` | `iam_create_policy_version` | Mid role B → Administrator | f01-mid-b-policy allows iam:CreatePolicyVersion on arn:aws:iam::710000000001:policy/f01-mid-b-policy |

## Limits

- The cut is graph-exact, not a production change plan.
- No write is performed; the simulator is read-only.
- Unmodelled services and controls are outside the proof.
