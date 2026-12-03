# Integrations — Apsis, Penumbra and Limen

Three flagships, no connector repository. **Apsis** owns cloud identity;
**[Penumbra](https://github.com/Meruyert5/penumbra)** owns detection and
response; **[Limen](https://github.com/Meruyert5/limen)** owns normalized network
and log evidence. They meet through versioned evidence contracts, not shared
code.

- Penumbra: https://github.com/Meruyert5/penumbra · https://meruyert5.github.io/penumbra/
- Limen: https://github.com/Meruyert5/limen · https://meruyert5.github.io/limen/

## The contract

| File | Purpose |
| --- | --- |
| `schema/alert.schema.json` | One finding, `penumbra.alert/v1` |
| `schema/evidence.schema.json` | The events and graph facts behind it |
| `cases/<id>/alert.json` | The emitted alert for that case |
| `cases/<id>/case.md` | The human narrative |
| `cases/<id>/before.json`, `after.json` | Route snapshots around a change |

Apsis is the producer. It emits an alert when a route becomes observed, when a
route is closed, when the graph drifts, or when a guardrail is missing.
Penumbra reads the alert and the evidence manifest; it does not import Apsis
code.

## Apsis → Penumbra

```json
{
  "schema": "penumbra.alert/v1",
  "kind": "path.opened",
  "source": "apsis",
  "generated": "2026-11-17T09:00:00Z",
  "account": "555566667777",
  "principal": "gs-intern",
  "route": ["Tools intern", "Build role", "Art pipeline role", "Game server role", "Live services role", "Live-ops engineer", "Backup role", "Administrator"],
  "edges": ["e4", "e3", "e0", "e10", "e5", "e8", "e1"],
  "observed": true,
  "firstSeen": "2026-11-16T18:00:00Z",
  "lastSeen": "2026-11-16T18:42:00Z",
  "cut": ["iam:CreatePolicyVersion", "iam:CreateAccessKey"],
  "guardrails": ["SCP + Config", "Config + CloudTrail alarm"],
  "evidence": "evidence.json",
  "severity": "critical"
}
```

## Penumbra → Apsis

Penumbra does not push cases back. It may reference the Apsis alert id in its
own case file and cite the evidence manifest. That keeps the ownership clean:
Apsis proves the route, Penumbra proves the response.

## Limen → Penumbra

Limen emits an additive v1.1 handoff. Penumbra ingested it at commit `68cad2b`,
alongside the Apsis v1 contract. The two handoffs are additive: adding Limen's
normalized events does not change the Apsis alert/evidence shape, and **Apsis v1
remains valid**.

## Detections

Penumbra's main run is now **494,254 total events** (494,004 baseline plus 250
scenario events) across 34 scenarios. All three cloud detections fire, including CLOUD-003 (CloudTrail tampering via
`StopLogging`, `DeleteTrail` or `UpdateTrail`). The earlier observation that
CLOUD-003 was `not_exercised` no longer applies.

The Apsis observed-path case remains the reference instance of the alert and
evidence contracts. The alert is a validated contract instance generated from
the shipped case; the same payload shape is produced when `apsis overlay` marks
edges from a CloudTrail export.

## Delivered handoff

The observed-path case is emitted as a real alert and handed to Penumbra at:

```text
detection-lab/integrations/apsis/
  alert.json
  evidence.json
  case.md
  guardrail.md
  before.json
  after.json
  cloudtrail.json
  schema/alert.schema.json
  schema/evidence.schema.json
```

Both payloads validate against the schemas above. Penumbra reads the alert and
the evidence manifest; it does not import Apsis code, and Apsis never writes to
the account.

## Scale

The three projects measure scale in different units. Penumbra now processes
**494,254 total events** — a 494,004-event baseline plus 250 scenario events.
Apsis has a 1,024-identity / 512-route fleet with a 500,000-event CloudTrail
stream. Limen has 493,620 normalized events, 35 captures, 12 rules and 188 tests.
a ranking. Apsis's method and limits are in [SCALE.md](SCALE.md), and the
comparison table is repeated in the README.

## What not to build

- No connector API.
- No shared database.
- No cross-repository imports.
- No Apsis SIEM, no Penumbra graph engine.
