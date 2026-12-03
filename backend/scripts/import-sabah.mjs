import { isDeepStrictEqual } from "node:util";
import { loadConfig } from "../src/config.mjs";
import { openStore } from "../src/store.mjs";
import { makeInitialState } from "../src/seed.mjs";
import { sabahPlaces } from "../src/sabah-catalog.mjs";

const config = loadConfig();
const store = await openStore(config, makeInitialState(config.demoMode, config.demoPassword));
try {
  const result = await store.transact((state) => {
    const counts = { added: 0, updated: 0, unchanged: 0 };
    for (const place of sabahPlaces) {
      const index = state.places.findIndex((current) => current.id === place.id);
      if (index < 0) {
        state.places.push(place);
        counts.added++;
        continue;
      }
      const current = state.places[index];
      if (current.ownerId || current.editorial?.publisher !== place.editorial.publisher) {
        throw new Error(`Cannot import ${place.id}. Its ID belongs to another listing.`);
      }
      const updated = { ...current, ...place, status: current.status, createdAt: current.createdAt };
      if (isDeepStrictEqual(updated, current)) counts.unchanged++;
      else {
        state.places[index] = updated;
        counts.updated++;
      }
    }
    return counts;
  });
  console.log(`Sabah listings in ${config.databaseDriver}: ${result.added} added, ${result.updated} updated, ${result.unchanged} unchanged.`);
} finally {
  await store.close();
}
