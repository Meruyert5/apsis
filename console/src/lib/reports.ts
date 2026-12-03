import raw from "../data/reports.json";
import type { ReportPack } from "./types";

export const reportPack = raw as unknown as ReportPack;
