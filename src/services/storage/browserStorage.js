import { createRepository } from "./repository.js";

export const createBrowserRepository = () =>
  createRepository({
    getItem: (key) => globalThis.localStorage.getItem(key),
    setItem: (key, value) => globalThis.localStorage.setItem(key, value),
  });

const roleKey = "lf.role";
export function readDemoRole() {
  try {
    return globalThis.sessionStorage.getItem(roleKey) === "Staff"
      ? "Staff"
      : "Admin";
  } catch {
    return "Admin";
  }
}

export function writeDemoRole(role) {
  try {
    globalThis.sessionStorage.setItem(roleKey, role);
  } catch {
    // The role still works for the current session when storage is blocked.
  }
}
