# Fleet posture

**Question:** Which accounts carry the most exposure, and what single cut closes the fleet?

**Verdict:** 512 routes across 64 accounts, closed by 128 cut edges; 2 edges observed in the event overlay.

| Metric | Value |
| --- | --- |
| Accounts | 64 |
| Identities | 1,024 |
| Routes | 512 |
| Cut edges | 128 |
| Events | 500,000 |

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
