import fleetRaw from "../data/fleet.json";
import rawIndex from "../data/index.json";
import type { Bundle, FleetIndex, GraphEdge, GraphNode, Route } from "./types";

const fleetModules = import.meta.glob<Bundle>("../data/fleet/*.json", {
  eager: true,
  import: "default",
});

const curatedModules = import.meta.glob<Bundle>(
  ["../data/ci-cd.json", "../data/ci-cd-after.json"],
  { eager: true, import: "default" },
);

export const fleetIndex = fleetRaw as unknown as FleetIndex;
export const index = rawIndex as unknown as {
  generated: string;
  engine: { name: string; version: string };
  scenarios: Array<{
    key: string;
    title: string;
    stats: Bundle["stats"];
    sever: { routesBefore: number; routesAfter: number; closed: boolean };
  }>;
  totals: { identities: number; edges: number; routes: number; fixtures: number };
};

/** Route steps are rebuilt from the compact edge list. */
function hydrate(bundle: Bundle): Bundle {
  if (!bundle.paths) return bundle;
  const edges = new Map(bundle.edges.map((edge) => [edge.id, edge]));
  for (const group of Object.values(bundle.paths)) {
    for (const route of group) {
      if (!route.steps) {
        route.steps = route.edges
          .map((id) => edges.get(id))
          .filter((edge): edge is GraphEdge => Boolean(edge))
          .map((edge) => ({
            edge: edge.id,
            technique: edge.technique,
            name: edge.name,
            narration: edge.narration,
            actions: edge.actions,
            mitre: edge.mitre,
            evidence: edge.evidence,
            conditional: edge.conditional,
            observed: edge.observed,
            firstSeen: edge.firstSeen,
            lastSeen: edge.lastSeen,
          }));
      }
    }
  }
  bundle.registry = fleetIndex.registry;
  return bundle;
}

/** Every combined-fleet account, ordered by exposure. */
export const bundles: { key: string; bundle: Bundle }[] = Object.entries(fleetModules)
  .map(([path, bundle]) => ({
    key: path.replace("../data/fleet/", "").replace(".json", ""),
    bundle: hydrate(bundle),
  }))
  .sort((a, b) => {
    const exposure = b.bundle.stats.sourcesWithPath - a.bundle.stats.sourcesWithPath;
    if (exposure !== 0) return exposure;
    return b.bundle.stats.routes - a.bundle.stats.routes;
  });

const curated = Object.entries(curatedModules).map(([path, bundle]) => ({
  key: path.replace("../data/", "").replace(".json", ""),
  bundle: hydrate(bundle),
}));

/** Detail lookup. The two curated drift bundles are samples, not fleet totals. */
export const byKey = new Map(
  [...bundles, ...curated].map((entry) => [entry.key, entry.bundle] as const),
);

export function accountTitle(key: string): string {
  return byKey.get(key)?.scenario.title ?? key;
}

/** Column-head label. Two accounts can share a title stem, so the key wins. */
export function accountShort(key: string): string {
  const title = accountTitle(key).split(/[,:]/)[0].split(" ").slice(0, 2).join(" ");
  return title || key;
}

export function nodeById(bundle: Bundle): Map<string, GraphNode> {
  return new Map(bundle.nodes.map((node) => [node.id, node]));
}

export function edgeById(bundle: Bundle): Map<string, GraphEdge> {
  return new Map(bundle.edges.map((edge) => [edge.id, edge]));
}

/** The registry arrives once in fleet.json. */
export const techniques = [...fleetIndex.registry].sort(
  (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
);

export const categoryOrder = ["identity", "compute", "trust"] as const;
export type Category = (typeof categoryOrder)[number] | "all";

export const categoryLabel: Record<string, string> = {
  all: "Everything",
  identity: "Identity",
  compute: "Compute",
  trust: "Trust",
};

/** Count of escalation edges that use each technique, per account key. */
export function coverage(): Map<string, Map<string, number>> {
  const table = new Map<string, Map<string, number>>();
  for (const { key, bundle } of bundles) {
    const row = new Map<string, number>();
    for (const edge of bundle.edges) {
      row.set(edge.technique, (row.get(edge.technique) ?? 0) + 1);
    }
    table.set(key, row);
  }
  return table;
}

export function signatureRoute(bundle: Bundle): Route | null {
  return bundle.signature ?? Object.values(bundle.paths)[0]?.[0] ?? null;
}

export const totals = {
  accounts: fleetIndex.totals.accounts,
  identities: fleetIndex.totals.identities,
  edges: fleetIndex.totals.edges,
  routes: fleetIndex.totals.routes,
  cut: fleetIndex.totals.cut,
  events: fleetIndex.totals.events,
  observedEdges: fleetIndex.totals.observedEdges,
  observedRoutes: fleetIndex.totals.observedRoutes,
  techniques: techniques.length,
  deepest: Math.max(
    0,
    ...bundles.flatMap((entry) =>
      Object.values(entry.bundle.paths).flatMap((group) => group.map((route) => route.hops)),
    ),
  ),
};
