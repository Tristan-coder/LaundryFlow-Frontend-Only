import { seed } from "../../data/seed.js";
import { isDemoSnapshot } from "./snapshot.js";

const storageKey = "laundryflow.v1";
const inaccessible = "Browser storage is unavailable. Changes may not persist.";
const invalid =
  "Saved demo data could not be read. Sample records are shown. Saving changes or resetting demo data will replace the unreadable copy.";

export function createRepository(store, createSeed = seed) {
  function save(state) {
    try {
      store.setItem(storageKey, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }
  function load() {
    let raw;
    try {
      raw = store.getItem(storageKey);
    } catch {
      return { state: createSeed(), warning: inaccessible };
    }
    if (raw != null) {
      try {
        const state = JSON.parse(raw);
        if (isDemoSnapshot(state)) return { state, warning: "" };
      } catch {
        // Fall back without writing over an unreadable snapshot during startup.
      }
      return { state: createSeed(), warning: invalid };
    }
    const state = createSeed();
    return { state, warning: save(state) ? "" : inaccessible };
  }

  return { load, save };
}
