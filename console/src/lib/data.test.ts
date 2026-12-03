import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const data = (name: string) =>
  JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
const repo = (path: string) =>
  JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"));

const index = data("index.json");
const fleet = data("fleet.json");
const scale = data("scale.json");
const games = data("games-studio.json");
const commands = data("commands.json");
const alert = repo("cases/01-observed-path/alert.json");
const evidence = repo("cases/01-observed-path/evidence.json");
const fleetDir = new URL("../data/fleet/", import.meta.url);
const fleetFiles = readdirSync(fleetDir).filter((name) => name.endsWith(".json"));
const fleetBundles = fleetFiles.map((name) => data(`fleet/${name}`));

test("fleet totals match the ship contract", () => {
  assert.equal(index.totals.fixtures, 16);
  assert.equal(index.totals.identities, 194);
  assert.equal(index.totals.edges, 163);
  assert.equal(index.totals.routes, 144);
  assert.equal(index.scenarios.length, 16);
  assert.equal(index.scenarios.reduce((sum, item) => sum + item.stats.routes, 0), 144);
});

test("the signature route is seven hops from Tools intern to the administrator", () => {
  const route = games.signature;
  assert.ok(route);
  assert.equal(route.hops, 7);
  assert.equal(route.labels[0], "Tools intern");
  assert.equal(route.labels.at(-1), "Administrator");
  assert.equal(route.edges.length, 7);
});

test("every fixture closes after the minimum cut", () => {
  for (const scenario of index.scenarios) {
    assert.equal(scenario.sever.routesAfter, 0, scenario.key);
    assert.equal(scenario.sever.closed, true, scenario.key);
  }
  assert.equal(index.scenarios.reduce((sum, item) => sum + item.sever.routesAfter, 0), 0);
});

test("the command library is complete and recorded", () => {
  assert.equal(commands.records.length, 114);
  assert.equal(new Set(commands.records.map((record: { verb: string }) => record.verb)).size, 4);
  assert.ok(commands.records.every((record: { output: string }) => record.output.length > 0));
});

test("the observed alert and evidence agree", () => {
  assert.equal(alert.schema, "penumbra.alert/v1");
  assert.equal(alert.kind, "path.opened");
  assert.equal(alert.account, "555566667777");
  assert.equal(alert.route.length, alert.edges.length + 1);
  assert.deepEqual(evidence.edges.map((edge: { id: string }) => edge.id), alert.edges);
  assert.ok(evidence.edges.every((edge: { observed: boolean }) => edge.observed));
});

test("the main console opens on the combined fleet", () => {
  assert.equal(fleet.fixture, "fleet-combined");
  assert.equal(fleet.totals.accounts, 64);
  assert.equal(fleet.totals.identities, 1024);
  assert.equal(fleet.totals.routes, 512);
  assert.equal(fleet.totals.cut, 128);
  assert.equal(fleet.totals.events, 500000);
  assert.equal(fleet.totals.observedEdges, 2);
  assert.equal(fleet.totals.primitives, 18);
  assert.equal(fleet.scenarios.length, 64);
});

test("every fleet account bundle is present and compact", () => {
  assert.equal(fleetFiles.length, 64);
  for (const [index, bundle] of fleetBundles.entries()) {
    assert.equal(bundle.stats.identities, 16, fleetFiles[index]);
    assert.equal(bundle.stats.routes, 8, fleetFiles[index]);
    assert.equal(bundle.sever.edgeCut.edges.length, 2, fleetFiles[index]);
    assert.equal(bundle.registry, undefined, fleetFiles[index]);
    assert.equal(bundle.signature, undefined, fleetFiles[index]);
    for (const group of Object.values(bundle.paths) as Array<Array<{ steps?: unknown }>>) {
      for (const route of group) assert.equal(route.steps, undefined);
    }
  }
});

test("fleet bundles reconcile to the hero totals", () => {
  const sum = (pick: (bundle: Record<string, any>) => number) =>
    fleetBundles.reduce((total, bundle) => total + pick(bundle), 0);
  assert.equal(sum((bundle) => bundle.stats.identities), fleet.totals.identities);
  assert.equal(sum((bundle) => bundle.edges.length), fleet.totals.edges);
  assert.equal(sum((bundle) => bundle.sever.edgeCut.edges.length), fleet.totals.cut);
  assert.equal(
    sum((bundle) => Object.values(bundle.paths).reduce((n: number, group: any) => n + group.length, 0)),
    fleet.totals.routes,
  );
});

test("all eighteen primitives are present in the combined fleet", () => {
  assert.equal(fleet.registry.length, 18);
  assert.equal(new Set(fleet.registry.map((row: { id: string }) => row.id)).size, 18);
  const seen = new Set(fleetBundles.flatMap((bundle) => bundle.edges.map((edge: { technique: string }) => edge.technique)));
  assert.equal(seen.size, 18);
});

test("the observed route is present in the first fleet account", () => {
  const observedEdges = fleetBundles[0].edges.filter((edge: { observed?: boolean }) => edge.observed);
  assert.equal(observedEdges.length, 2);
  assert.deepEqual(
    new Set(observedEdges.map((edge: { technique: string }) => edge.technique)),
    new Set(["assume_role", "iam_create_policy_version"]),
  );
  assert.ok(observedEdges.every((edge: { firstSeen?: string }) => Boolean(edge.firstSeen)));
});

test("every route in every bundle resolves to real nodes and edges", () => {
  for (const bundle of fleetBundles) {
    const nodes = new Set(bundle.nodes.map((node: { id: string }) => node.id));
    const edges = new Set(bundle.edges.map((edge: { id: string }) => edge.id));
    for (const group of Object.values(bundle.paths) as Array<Array<{ nodes: string[]; edges: string[]; hops: number }>>) {
      for (const route of group) {
        assert.equal(route.edges.length, route.hops);
        assert.ok(route.nodes.every((id) => nodes.has(id)));
        assert.ok(route.edges.every((id) => edges.has(id)));
        assert.equal(route.nodes.at(-1), "__admin__");
      }
    }
  }
});

test("fleet titles and account ids are unique", () => {
  assert.equal(new Set(fleet.scenarios.map((row: { title: string }) => row.title)).size, 64);
  assert.equal(new Set(fleet.scenarios.map((row: { accountId: string }) => row.accountId)).size, 64);
});

test("the scale snapshot agrees with the combined fleet", () => {
  assert.equal(scale.totals.identities, fleet.totals.identities);
  assert.equal(scale.totals.routes, fleet.totals.routes);
  assert.equal(scale.totals.cut, fleet.totals.cut);
  assert.equal(scale.overlay.events, fleet.totals.events);
  assert.ok(scale.runtime.seconds > 0);
});

test("the curated sixteen-account fixture remains the regression boundary", () => {
  assert.equal(index.totals.fixtures, 16);
  assert.equal(index.totals.identities, 194);
  assert.equal(index.totals.routes, 144);
  assert.equal(index.scenarios.length, 16);
});

const reports = data("reports.json");

test("the report pack is a four-report argument", () => {
  assert.equal(reports.totals.reports, 4);
  assert.deepEqual(
    new Set(reports.reports.map((report: { id: string }) => report.id)),
    new Set(["fleet-posture", "account-deep-dive", "observed-path", "cut-verification"]),
  );
  for (const report of reports.reports) {
    assert.ok(report.question);
    assert.ok(report.verdict);
    assert.ok(report.markdown.startsWith("# "));
    assert.ok(report.limits.length >= 3);
  }
});

test("every report citation resolves to an acct-01 edge", () => {
  const edges = new Set(fleetBundles[0].edges.map((edge: { id: string }) => edge.id));
  assert.ok(reports.totals.citations >= 12);
  for (const report of reports.reports) {
    for (const citation of report.citations) {
      assert.ok(edges.has(citation.edge), `${report.id}: ${citation.edge}`);
    }
  }
});

test("the report timeline has two observed events", () => {
  assert.ok(reports.timeline.length >= 100);
  assert.equal(reports.timeline.filter((event: { observed: boolean }) => event.observed).length, 2);
});

test("the report pack matches the fleet totals", () => {
  assert.equal(reports.totals.accounts, fleet.totals.accounts);
  assert.equal(reports.totals.identities, fleet.totals.identities);
  assert.equal(reports.totals.routes, fleet.totals.routes);
  assert.equal(reports.totals.cut, fleet.totals.cut);
  assert.equal(reports.totals.events, fleet.totals.events);
});

test("the report timeline is sampled across accounts and the run history is present", () => {
  assert.equal(new Set(reports.timeline.map((event: { account: string }) => event.account)).size, 4);
  assert.ok(reports.history.length >= 3);
  assert.deepEqual(
    new Set(reports.history.map((entry: { event: string }) => entry.event)),
    new Set(["Fleet export", "Reports generated", "Scale run"]),
  );
});
