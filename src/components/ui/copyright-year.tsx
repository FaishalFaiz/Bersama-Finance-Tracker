import { cacheLife } from "next/cache";

/**
 * Current year rendered from a cached scope so `cacheComponents` can
 * prerender pages without treating `new Date()` as unstable.
 */
export async function CopyrightYear() {
  "use cache";
  cacheLife("days");

  return <>{new Date().getFullYear()}</>;
}
