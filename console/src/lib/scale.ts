import raw from "../data/scale.json";

export interface ScaleAccount {
  key: string;
  accountId: string;
  region: string;
  identities: number;
  resources: number;
  nodes: number;
  edges: number;
  routes: number;
  cut: number;
  density: number;
  observedEdges: number;
  observedRoutes: number;
}

export interface ScaleRun {
  generated: string;
  engine: { name: string; version: string };
  fixture: { name: string; label: string; accounts: number; seed: number; cloudtrail: string | null };
  totals: {
    accounts: number;
    identities: number;
    resources: number;
    nodes: number;
    edges: number;
    routes: number;
    cut: number;
    primitives: number;
  };
  density: { perAccount: number; fleet: number };
  runtime: { seconds: number; buildSeconds: number; overlaySeconds: number; peakMemoryMb: number };
  overlay: {
    events: number;
    observedEdges: number;
    observedRoutes: number;
    unmatched: number;
    throughput?: number;
    unknownAccounts?: number;
  };
  accounts: ScaleAccount[];
}

export const scale = raw as unknown as ScaleRun;
