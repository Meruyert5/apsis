# Apsis

**Every route reaches its apsis.**

[![CI](https://github.com/Meruyert5/apsis/actions/workflows/ci.yml/badge.svg)](https://github.com/Meruyert5/apsis/actions/workflows/ci.yml)
[![Pages](https://github.com/Meruyert5/apsis/actions/workflows/pages.yml/badge.svg)](https://github.com/Meruyert5/apsis/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2ea043)](LICENSE)
[![Engine: Python 3.9+](https://img.shields.io/badge/engine-Python%203.9%2B-1f6feb)](pyproject.toml)
[![Workbench: React + Vite](https://img.shields.io/badge/workbench-React%20%2B%20Vite-1f6feb)](console/package.json)
[![Data: synthetic](https://img.shields.io/badge/data-synthetic%20fixtures-6f42c1)](docs/RESEARCH.md)
[![Tests 137 + 19](https://img.shields.io/badge/tests-137%20Python%20%2B%2019%20logic-2ea043)](tests)

![Apsis workbench: the fleet display, KPI strip and Fleet orb](docs/img/dashboard.png)

Apsis is a cloud identity workbench that reads an AWS account as a permission system,
finds every route from a low-privilege principal to administrator, and computes the
smallest set of grants to revoke so that no route remains. The workbench lets you
inspect every hop, step the route, apply the cut, and open the full-screen case file.

> **Project status: portfolio workbench, not a production cloud-security product.** The fleet
> is synthetic. No customer data, credentials, or live account exports are in this
> repository. The evidence boundary is documented in [SCALE.md](docs/SCALE.md).

## Reviewer path

| Time | Open | Why it matters |
| --- | --- | --- |
| 2 minutes | [Overview](https://meruyert5.github.io/apsis/#/overview) | Read the six fleet figures and the orbit: 64 accounts, 1,024 identities, 512 routes, 128 cut edges, 500,000 events, 0 writes |
| 2 minutes | [Survey](https://meruyert5.github.io/apsis/#/survey) | Rank the accounts, replay the scan, then download the route ledger as CSV |
| 3 minutes | [Path map](https://meruyert5.github.io/apsis/#/path) | Press play, watch the hops advance, then **Apply cut**; the route closes and the star collapses |
| 3 minutes | [Atlas](https://meruyert5.github.io/apsis/#/atlas) | Switch account, click a node in the 3D constellation, then inspect its trust and routes |
| 2 minutes | [Drift](https://meruyert5.github.io/apsis/#/drift) | Compare the CI/CD baseline with the after snapshot; two new routes and one new edge are called out |
| 3 minutes | [Extensions](https://meruyert5.github.io/apsis/#/extensions) | Open the 288-cell coverage field, the alert/evidence contracts and the observed-path case |
| 5 minutes | [Blueprint](https://meruyert5.github.io/apsis/#/blueprint) | Read the pipeline, architecture, scope, release state and scale run |
| 5 minutes | [Case file](https://meruyert5.github.io/apsis/) | Open the full-screen case workspace from the topbar: read the argument, click a citation, triage it, scrub the timeline, remove cut edges and export the case pack |
| 2 minutes | [Live collection](docs/live-collection.md) | Read how `apsis collect` reads a real account with one paginated read-only IAM call, or use `--input` / `--dry-run` |

The full architecture and interaction inventory are in
[docs/DASHBOARD.md](docs/DASHBOARD.md). The release gate is
[docs/RELEASE.md](docs/RELEASE.md).

## At a glance

| | |
| --- | --- |
| **Fleet** | 64 accounts, 1,024 identities, 1,664 graph edges |
| **Routes** | 512 routes, 128 cut edges, 18 escalation primitives |
| **Telemetry** | 500,000 CloudTrail events |
| **Coverage** | 288-cell coverage field across the primitives and the fleet |
| **Reports** | Eight-view workbench, full-screen case file, observed-path case and case pack |
| **Tests** | 137 Python + 19 logic tests (1 opt-in LocalStack test) |
| **Frontend** | React + Vite, eight-view workbench, 2D fallback for the 3D scenes |
| **Writes** | 0; read-only by construction |
| **Lighthouse** | Accessibility, best-practice and SEO gates pass on every view |

## Portfolio scale

The three deliveries lead with different units. They are not ranked by raw event
count.

| Project | Primary scale | Depth |
| --- | --- | --- |
| [Penumbra](https://meruyert5.github.io/penumbra/) | 494,254 total events (494,004 baseline + 250 scenario events); 1,381 real validation events | 50 Sigma rules, 8 correlations, 4 hunts, 3 IR cases, 80 tests |
| **Apsis** | 64 accounts / 1,024 identities / 512 routes / 128 cut edges / 500,000 CloudTrail events | 18 escalation primitives, eight-view workbench, full-screen case file, 137 + 19 tests |
| [Limen](https://meruyert5.github.io/limen/) | 35 captures / 493,620 normalized events / 12 rules / 188 tests | 5 hunts, 29 findings, nine views, capture provenance |

## What this is

A policy linter reads one statement and asks whether it is reasonable. Apsis
asks a different question: **what do all those statements add up to?**

- **Routes, not findings.** Every path is a chain of IAM actions, and every step
  keeps the statement that allowed it.
- **Minimum cut.** A max-flow pass identifies the exact edges to remove; a
  second pass groups them into IAM actions a human can approve.
- **Recorded evidence.** The workbench is a static export. The commands you see are
  the engine's recorded output for the included fixtures.
- **Read-only by construction.** The engine has no AWS SDK and never writes. It
  parses an export and prints a report. The optional import shells out to the
  AWS CLI for a read-only IAM dump.

> The included fleet is synthetic. No customer data, credentials, or live
> account exports are in this repository.

## Live demo

GitHub Pages serves the workbench from this repository:

**https://meruyert5.github.io/apsis/**

The `pages` workflow rebuilds the site from `console/dist` on every push to
`main`. The build uses relative paths, so it also works from a project subpath or a
custom domain. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

The workbench is served at `/`. The architecture and interaction inventory are
in [docs/DASHBOARD.md](docs/DASHBOARD.md).

## Why routes

The unit of risk is not a single policy; it is a reachable authority. A principal
with `iam:PassRole` and `lambda:CreateFunction` is not obviously dangerous until
you see that it can hand a role to a function and invoke it. Apsis composes
those steps into edges and searches for the shortest walk to an administrator.

The workbench is an explanatory layer over that graph:

- the **Overview orb** carries the fleet totals, the seven-hop orbit and the live
  evidence feed;
- the **Path map** threads one route through the account constellation, with a
  gate for each hop and a cut that fractures the ascent;
- the **Atlas** turns the same identities into a directed trust graph you can
  click and inspect;
- applying the cut closes the route and the guardrails keep it closed.

The **Extensions coverage field** is a second view of the same export: 18
primitives by 64 accounts. A lit cell is an edge in that account; exact counts
stay in the tooltip and the ledger.

## How it works

1. **Ingest.** A scenario is JSON: identities, policies, trust, and resources that
   carry a role. It has the same shape a live account export produces.
2. **Compose.** The 18 escalation primitives run against the account. Each one
   answers one question, and each edge records the permission that created it.
3. **Find routes.** A bounded depth-first search enumerates short simple paths
   from each identity to the nearest administrator.
4. **Sever.** Dinic max-flow gives the exact minimum edge cut; a greedy pass maps
   it to revocable IAM actions.
5. **Render.** Terminal, Markdown, SARIF, Mermaid, and the JSON bundle the site
   reads. `apsis export` generates the bundle; the site does not invent data.

## Repository map

```text
apsis/                engine: model, policy matcher, techniques, paths, cut, diff, renderers, cli
scenarios/            fleet-scale tier, plus the sixteen curated regression fixtures
schema/               penumbra.alert/v1 and penumbra.evidence/v1 contracts
cases/                observed-path case, validated alert, evidence, guardrails
scripts/              export_fleet.py, export_commands.py, scale checks
tests/                engine tests, import/live collector tests and contract tests
console/              React site: eight-view workbench, generated data, audit tooling
docs/                 design, research, assumptions, live collection, policy JSON, screenshots
```

## Quickstart

### Engine

Requirements: Python 3.9+ and no third-party packages for the core engine. Live
collection (`apsis collect`) is optional and needs `pip install -e ".[aws]"`.

```bash
git clone https://github.com/Meruyert5/apsis.git
cd apsis
python -m apsis scan --scenario startup
python -m apsis sever --scenario startup
python -m apsis check --scenario ci-cd
python -m apsis collect --dry-run          # no boto3, credentials or network
python -m apsis policy                     # least-privilege policy for live collection
python -m unittest discover -s tests
```

Useful outputs:

```bash
python -m apsis scan -s enterprise \
  --markdown report.md --sarif apsis.sarif --mermaid graph.mmd
```

| Command | Purpose |
| --- | --- |
| `apsis scan -s <fixture>` | Survey an account and print the routes |
| `apsis sever -s <fixture>` | Compute the minimum cut and the revocations |
| `apsis diff --before <fixture> --after <fixture>` | Compare two snapshots, route aware |
| `apsis check -s <fixture> --sarif out.sarif` | CI gate; exits 1 when a route remains |
| `apsis overlay -s <fixture> --cloudtrail events.json` | Mark observed edges and routes from CloudTrail |
| `apsis ledger -s <fixture> -o ledger.csv` | One CSV row per route edge |
| `apsis collect --dry-run` | Print the single read-only API call and least-privilege policy; no AWS calls |
| `apsis collect -o account.json --profile P` | Live read-only IAM collection through optional boto3; add `--endpoint-url` for LocalStack |
| `apsis policy` | Print the exact read-only IAM policy JSON for `apsis collect` |
| `apsis import --input dump.json -o account.json` | Convert a saved authorization dump to a scenario |
| `apsis export -s <fixture> -o bundle.json` | Write the JSON bundle for the workbench |
| `apsis scale --out scale.json` | Run the 64-account fleet and the 500,000-event overlay |
| `apsis reports --write` | Generate the four analyst reports and `reports.json` |
| `apsis reports --check` | Fail when a report or citation is stale |
| `apsis techniques` | List the 18 modelled techniques |

`scan` and `export` also accept `--cloudtrail` to carry observation fields into
the bundle. `collect` merges every page of `iam:GetAccountAuthorizationDetails`,
then runs the same converter as `import --input`; it never calls a mutating API.
`scan` and `check` print importer warnings (permission boundaries, trust
conditions, missing policies) to stderr. The full contract and LocalStack
commands are in [docs/live-collection.md](docs/live-collection.md).

A live collection followed by a scan is two commands:

```bash
pip install -e ".[aws]"
apsis collect -o account.json --profile audit --region us-east-1
apsis scan -s account.json --markdown report.md --sarif apsis.sarif
```

Live import is IAM-only; compute resources (Lambda, EC2, ECS, Glue, SageMaker)
are not in the authorization-details API and stay out of the imported scenario.

The site job in CI runs the accessibility audit across all eight
views and the case-file workspace, plus Lighthouse with accessibility,
best-practice and SEO assertions.


### Console

Requirements: Node 22+.

```bash
cd console
npm ci
npm run dev
```

The local site is served by Vite. To regenerate its data from the engine:

```bash
python -m apsis export --all -o console/src/data
python scripts/export_commands.py console/src/data/commands.json
cd console && npm run build
```

### Checks

```bash
cd console
npm run build
npm run test:logic  # graph, depth and route-placement tests
npm run audit       # contrast, headings, names, target size
npm run budget      # JS/CSS/font size ceilings
```

`audit` drives a local Chrome over the DevTools protocol; set
`CHROME_PATH` if Chrome is not in the default Windows location.

## The workbench

`/` is the workbench: eight views over the same static export. Each view has its
own 3D instrument and a wireframe mode. The **case file** opens full-screen over
any view and pairs the argument with selected evidence. One Vite entry, one
shell, no legacy console. Every figure carries a `Planets` / `Wire` switch.

The identity is the **Deep Field** edition: an immersive orbital cockpit on a
deep-ink field with a glowing planet limb, orbit arcs, CSS star layers and a
shooting star, all tinted by the per-view accent. A compact glass rail indexes
the eight views; a slim telemetry ticker runs under the command bar; and each
view opens on a full-bleed, glossy planet viewport with banded procedural
surfaces, atmospheric rims, rings, moons and overlay HUD tags. Planets are
rendered by the restored orrery engine with richer shaders; KPI cells, panels,
tickets and the case file share one glass instrumentation language. Every
loop is lightweight CSS/DOM motion paused by the Motion toggle and reduced
motion — there is no canvas animation loop.

- **Overview** - fleet globe; glass sphere with data-dot continents, measuring
  band, beacon and seven satellites on three orbits; fleet figures, module map,
  fleet pulse, evidence.
- **Survey** - survey dish; parabolic reflector on a radar deck whose sweep wakes
  sixteen contacts; severity, ranking, coverage, searchable ledger.
- **Path map** - ascent ramp; a helix of eight numbered beacons round a small
  sun; autoplay, step, speed, cut/restore, clickable hops, hop detail, route
  ledger. The cut turns the sun into a black hole.
- **Atlas** - account system; faceted core in a sixteen-node constellation cage,
  plus a full-width identity-graph workbench with a 64-account strip, search,
  kind filters, distinct node shapes, straight/curved edges and an inspector.
- **Drift** - split pair; two faceted bodies joined by a seven-node seam of
  changes and drifting shards; route-aware diff, new and closed routes, edge
  changes, the same comparator as `apsis diff`.
- **Commands** - command core; a hexagonal glass crystal split by an incoming
  beam into four spectral rays, one per verb; 114 recorded runs, typewriter
  output, replay, copy.
- **Extensions** - primitive bloom; an eighteen-petal phyllotaxis flower with a
  seed head and rising pollen; 18 primitives, 288-cell coverage matrix, seven
  contracts including the handoff, alert sample and the observed-path case.
- **Blueprint** - five floating hexagonal slabs around a beam, plus the
  event-horizon plate; pipeline, architecture, modules, scope, verification and
  release state.

Global: `Cmd/Ctrl+K` command palette, motion toggle, fullscreen on every figure,
a `Planets` / `Wire` switch on every instrument, ink field with a per-view
accent and planet-limb background, orbital ticker, glass command bar, telescope
plates with reticles and live telemetry, pill actions with sheen sweeps, hover
dials on KPIs, automatic 2D fallback when WebGL is unavailable, clickable hops,
Atlas nodes and bloom petals, and the same read-only export. Every loop sits
behind the Motion toggle and `prefers-reduced-motion`. The architecture and
interaction inventory are in
[docs/DASHBOARD.md](docs/DASHBOARD.md) and the visual system in
[docs/DESIGN.md](docs/DESIGN.md).

### Workbench screenshots

![Overview: the fleet globe, satellites and KPI strip](docs/img/dashboard.png)

![Path map: the ascent ramp, numbered beacons and the hop rail](docs/img/dashboard-path.png)

![Atlas: the account system, fitted 940 x 500 identity graph and visible inspector](docs/img/dashboard-atlas.png)

![Identity graph full screen: the dialog over a scrim with the graph and inspector docked right](docs/img/dashboard-graph-full.png)

![Drift: two faceted bodies, the changed seam, the route-aware diff and the new walks](docs/img/dashboard-drift.png)

![Blueprint: the hexagonal layer stack, pipeline, architecture and release state](docs/img/dashboard-blueprint.png)

![Scale: 64 accounts, 1,024 identities and 500,000 overlay events](docs/img/dashboard-scale.png)

![Case file: the full-screen report workspace, citation lattice, triage and case pack](docs/img/dashboard-reports.png)

![Event horizon: the black hole, accretion disk and infalling stream on the Blueprint page](docs/img/dashboard-horizon.png)

A cinematic 16:9 walkthrough deck with speaker notes is in
[`docs/apsis-deck.pptx`](docs/apsis-deck.pptx) (11 slides).

The workbench replaces every earlier console and design-lab iteration.

## Data and scope

**The curated fleet is a reading fixture, not a benchmark.** The 16 fixtures
contain 194 identities, 163 escalation edges, and 144 routes. They are
deliberately small enough to read and varied enough to exercise composition,
depth, trust rewriting, and clean-account cases. A separate scale tier covers
shape at 64 accounts. Both are synthetic.

| Fixture | Account | What it exercises |
| --- | --- | --- |
| `startup` | Series A SaaS | Short, dense routes through a CI role |
| `enterprise` | Enterprise, inherited | Deep role chains across inherited policies |
| `fintech` | Fintech ledger | Regulated data paths and a break-glass user |
| `healthcare` | Health network | Claims pipeline with a writable policy step |
| `games-studio` | Games studio, live services | Player data, multiple resources, live ops |
| `gov-contractor` | Federal contractor | Benefits portal, vendor shell, batch host |
| `ml-platform` | ML platform | Outsourced labelling role and model access |
| `legacy` | Legacy account | A small account with almost no guardrails |
| `multi-account` | Multi-account platform | Cross-trust vendor audit and break-glass |
| `ci-cd` | Delivery pipeline, before | Pipeline role before a hardening PR |
| `ci-cd-after` | Delivery pipeline, after | The same account after the cut |
| `retail` | Retail marketplace | Merged platforms with an onboarding leftover |
| `media` | Media network | Release pipeline that can publish policy |
| `research` | Research lab | Grant-funded warehouse write path |
| `logistics` | Logistics network | 24/7 ops with vendor and break-glass roles |
| `platform` | Platform group | Regulated workloads and a self-rewriting role |

The console models **18 escalation primitives**. Public IAM research documents
more (Rhino Security Labs lists 21; PMapper's rule set is broader). The 18 are a
curated, tested subset. A clean result means "no route in the modelled graph",
not "no possible escalation in AWS".

## Scale tier

The main console now opens on the **combined fleet**: 64 accounts, 1,024
identities, 1,664 graph edges, 512 routes, 128 cut edges and all 18 primitives.
The corpus is generated from the scale tier, exported to
`console/src/data/fleet.json` plus one compact bundle per account, and the hero
reads the combined totals. The sixteen-account fixture stays in `scenarios/` and
`console/src/data/index.json` as the regression boundary, not the main story.

`scenarios/fleet-scale/cloudtrail-scale.ndjson.gz` carries **500,000 synthetic
CloudTrail events** across the 64 accounts. One account contains a known observed
walk (low role → mid role → administrator); the overlay streams the file, groups
events by account and marks the route without loading the whole event list into
memory.

| Reference run | Value |
| --- | --- |
| Accounts / identities | 64 / 1,024 |
| Edges / routes / cut | 1,664 / 512 / 128 |
| Overlay events | 500,000 |
| Graph density | 9.56% per account · 0.14% fleet-wide |
| Runtime | 16.2 s (5.2 s survey / 11.0 s overlay) |
| Peak memory | 4.7 MB (tracemalloc) |
| Overlay throughput | ~45,300 events/s |

```bash
python -m apsis scale --out scale.json
python scripts/check_scale.py scale.json
```

The `scale` job in CI runs the same fixture. Runtime is reference-hardware
dependent; the committed metrics are a snapshot, not a promise. Shape, counts and
the observed route are asserted in `tests/test_combined.py`, `tests/test_scale.py`
and `scripts/check_scale.py`; the Python suite is **137 tests** (1 LocalStack test is opt-in), and the workbench
logic suite is **19**. The full method and limits are in
[docs/SCALE.md](docs/SCALE.md).

### Case file

The full-screen case workspace is the argument layer: **Fleet posture**,
**Fleet 01 — account deep dive**, **The observed path** and **Cut
verification**. Each report follows question → method → findings → citations →
limits. Every citation is an `eNN` edge in the account bundle. The workspace also
carries triage status, an analyst note, saved investigations, a CloudTrail
timeline scrubber, a cut simulator, Markdown export, a JSON case pack and print.

```bash
python -m apsis reports --write   # regenerate reports/ and reports.json
python -m apsis reports --check   # fail when the argument is stale
```

The generated Markdown lives in [`reports/`](reports/), the console pack in
`console/src/data/reports.json`, and the CI scale job checks both. The workspace
opens from the topbar `Case file` button on every view.

### Scale is not one number

| Project | Scale | Unit |
| --- | --- | --- |
| [Penumbra](https://github.com/Meruyert5/penumbra) | 494,254 total events (494,004 baseline + 250 scenario) | detection events |
| **Apsis** | 1,024 identities / 512 routes / 500,000 CloudTrail events | graph identities, routes, raw events |
| [Limen](https://github.com/Meruyert5/limen) | 493,620 normalized events | normalized log events |

A Penumbra event is a detection record, an Apsis route is a graph walk, and a
Limen event is a normalized log record. **These are different units, not a
ranking.** The public sites are
[meruyert5.github.io/penumbra](https://meruyert5.github.io/penumbra/) and
[meruyert5.github.io/limen](https://meruyert5.github.io/limen/).

The engine does not evaluate every IAM condition, service control policy, or
resource policy. The full boundary list is in
[docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md); the comparison with PMapper,
Cloudsplaining, Pacu and IAM-Deescalate is in [docs/RESEARCH.md](docs/RESEARCH.md).

To use it against a real account, either run the optional read-only collector
(`apsis collect -o account.json`, documented in
[docs/live-collection.md](docs/live-collection.md)) or convert a saved export
with `apsis import --input dump.json -o account.json`, then scan the scenario
with no credentials. `apsis collect --dry-run` shows the only API call and the
least-privilege policy before anything touches AWS. Do not commit the export;
`.gitignore` excludes authorization dumps.

## Tests and CI

The engine suite is standard-library only: `python -m unittest discover -s tests`
(137 tests, with 1 opt-in LocalStack test). The workbench logic suite is `npm --prefix console run test:logic`
(19 tests). CI also runs the console build, the accessibility audit on every view,
Lighthouse, the contract checks, and the scale gate. See
[docs/RELEASE.md](docs/RELEASE.md).

## Security

- Read-only: the core engine has no AWS SDK and never calls a mutating API. The
  optional `apsis collect` path uses boto3 for exactly one read-only IAM call
  (`iam:GetAccountAuthorizationDetails`); `apsis import --from-aws` shells out
  to the read-only AWS CLI equivalent.
- The site is static: no analytics, no cookies, no third-party scripts, no runtime
  data fetching.
- The build injects a restrictive CSP; `script-src 'self'` and `connect-src
  'self'` are part of it.
- Fixtures and exported bundles are synthetic; the repository contains no
  credentials, secrets, or customer data.
- Dependency and static-analysis workflows are in `.github/workflows`.

Report a vulnerability through a private GitHub security advisory. See
[SECURITY.md](SECURITY.md).

## Deployment

The included `.github/workflows/pages.yml` builds `console` and deploys
`console/dist` to GitHub Pages on pushes to `main`. Enable **Settings → Pages →
Source: GitHub Actions**. The site uses relative assets and needs no environment
variables.

Details, custom domains, and the CLI steps are in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Evidence and limits

The static/demo scope is delivered: combined fleet, 500,000-event overlay, 18
primitives, survey and minimum cut, eight views, the full-screen case workspace,
drift, CSV, Penumbra/Limen integration, CI scale/report gates and Pages.

There is no open “next / later” promise in this repository. The boundaries are
explicit:

- **PMapper comparison** is an external third-party tool and is not shipped here.
- **Real-account condition context** requires an authorized export; it is not
  fabricated from a fixture.
- **Wider service coverage** is outside the 18 modelled primitives and is listed
  in [docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md).
- **Network threat-hunting** belongs to [Limen](https://github.com/Meruyert5/limen), not Apsis.
- **Multi-user review** needs a backend; the static console exports case packs
  and keeps review state locally.

- **[docs/RELEASE.md](docs/RELEASE.md)** - preflight, GitHub Pages setup, upload
  gate and post-deploy checks.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Keep new behaviour test-first, keep
fixtures synthetic, never commit an authorization export, and run `npm run
test:logic` / `npm run audit` before a UI change.

## Author

Designed and built by **Meruyert Oshayeva**.

This is an independent security research project. It is not affiliated with,
endorsed by, or sponsored by Amazon Web Services.

## License and credits

The engine and functional source code are released under the [MIT License](LICENSE).
The **Apsis name, wordmark, visual design, and screenshots are © 2026 Meruyert
Oshayeva; all rights reserved.** The MIT grant does not grant permission to
reproduce the distinctive visual identity as a product.

Syne, Space Grotesk and IBM Plex Mono are licensed under the SIL Open Font
License. Three.js, React and Vite retain their upstream licences. The full
attribution is in [NOTICE.md](NOTICE.md).
