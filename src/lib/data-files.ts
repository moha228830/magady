import { readFileSync } from "node:fs";
import path from "node:path";

/** Reads a catalog file from ./data. A host without room for them hands them over in memory instead (scripts/tapnova). */
export function readDataFile<T>(file: string): T {
  const loaded = (globalThis as { svData?: Map<string, string> }).svData;
  return JSON.parse(loaded?.get(file) ?? readFileSync(path.join(process.cwd(), "data", file), "utf8")) as T;
}
