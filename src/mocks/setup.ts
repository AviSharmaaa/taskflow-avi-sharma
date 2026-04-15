import { initDb, loadDb, saveDb } from "./db";
import { buildSeedDb } from "./seed";
import "./handlers";

export async function initMockApi(): Promise<void> {
  const existing = loadDb();
  if (existing) {
    initDb(existing);
    return;
  }
  const seeded = await buildSeedDb();
  initDb(seeded);
  saveDb(seeded);
}
