/**
 * payroll-sync-tools — a reusable, provider-agnostic sync engine for
 * business back-office APIs (accounting, payroll, and beyond).
 *
 * This is the public entry point of the package: everything a consumer
 * can import lives behind this one file. Nothing outside of `src/index.ts`
 * is part of the public API unless it's re-exported from here.
 */

/**
 * The current version of payroll-sync-tools, kept in sync with `package.json`.
 *
 * @remarks
 * This is just a scaffolding placeholder for now — real exports
 * (the `Adapter` interface, the engine, the QuickBooks adapter) will
 * get added here as we build them.
 */
export const VERSION = "0.0.1";
export { AuthProvider, ReauthorizationRequiredError } from "./core/auth";
export { StoredTokens, TokenStore, TokenRefresher, InMemoryTokenStore, TokenNotFoundError } from "./core/token-store";
