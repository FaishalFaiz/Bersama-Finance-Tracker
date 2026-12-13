type MaybePostgrestError = { code?: string; message?: string } | null | undefined;

/**
 * PostgREST returns PGRST205 when a table is absent from its schema cache and
 * Postgres returns 42P01 when the relation does not exist. Both mean
 * `supabase/schema.sql` has not been executed on the project yet.
 */
const SCHEMA_MISSING_CODES = new Set(["PGRST205", "42P01"]);

export function isSchemaMissing(error: MaybePostgrestError): boolean {
  if (!error) return false;
  if (typeof error.code === "string" && SCHEMA_MISSING_CODES.has(error.code)) {
    return true;
  }
  return /could not find the table|relation .* does not exist/i.test(error.message ?? "");
}
