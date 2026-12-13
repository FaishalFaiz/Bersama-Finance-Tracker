import { existsSync } from "node:fs";

/** Load .env.local (and .env) into process.env when running Node scripts. */
export function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file) && typeof process.loadEnvFile === "function") {
      try {
        process.loadEnvFile(file);
      } catch {
        // Ignore malformed files; the script validates required vars itself.
      }
    }
  }
}
