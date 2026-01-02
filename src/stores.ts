/**
 * Svelte stores for Eldrin apps
 */

import { writable, derived, type Readable, type Writable } from 'svelte/store';
import type { MigrationResult } from '@eldrin-project/eldrin-app-core';
import type { DatabaseContext, EldrinGlobal } from './types';

/**
 * Internal writable store for database context
 * Updated by createApp during bootstrap
 */
export const databaseContextStore: Writable<DatabaseContext> = writable({
  db: null,
  migrationsComplete: false,
  migrationResult: null,
});

/**
 * Readable store for the D1 database instance
 *
 * @example
 * ```svelte
 * <script>
 *   import { database } from '@eldrin-project/app-svelte';
 *
 *   let items = [];
 *
 *   async function loadItems() {
 *     const result = await $database?.prepare('SELECT * FROM items').all();
 *     items = result?.results ?? [];
 *   }
 * </script>
 * ```
 */
export const database: Readable<D1Database | null> = derived(
  databaseContextStore,
  ($ctx) => $ctx.db
);

/**
 * Readable store for migrations completion status
 *
 * @example
 * ```svelte
 * <script>
 *   import { migrationsComplete } from '@eldrin-project/app-svelte';
 * </script>
 *
 * {#if $migrationsComplete}
 *   <MyApp />
 * {:else}
 *   <p>Loading...</p>
 * {/if}
 * ```
 */
export const migrationsComplete: Readable<boolean> = derived(
  databaseContextStore,
  ($ctx) => $ctx.migrationsComplete
);

/**
 * Readable store for migration result
 */
export const migrationResult: Readable<MigrationResult | null> = derived(
  databaseContextStore,
  ($ctx) => $ctx.migrationResult
);

/**
 * Get the global Eldrin context from the shell
 *
 * @example
 * ```svelte
 * <script>
 *   import { getEldrinGlobal } from '@eldrin-project/app-svelte';
 *
 *   const eldrin = getEldrinGlobal();
 *   const user = eldrin?.user;
 * </script>
 * ```
 */
export function getEldrinGlobal(): EldrinGlobal | null {
  const win = window as unknown as { __ELDRIN__?: EldrinGlobal };
  return win.__ELDRIN__ ?? null;
}

/**
 * Get auth headers from the shell
 *
 * @example
 * ```svelte
 * <script>
 *   import { getAuthHeaders } from '@eldrin-project/app-svelte';
 *
 *   async function fetchItems() {
 *     const response = await fetch('/api/items', {
 *       headers: getAuthHeaders(),
 *     });
 *     return response.json();
 *   }
 * </script>
 * ```
 */
export function getAuthHeaders(): Record<string, string> {
  const eldrin = getEldrinGlobal();
  return eldrin?.getAuthHeaders?.() ?? {};
}

/**
 * Readable store for auth headers (reactive)
 * Note: This creates a new object reference on each read
 */
export const authHeaders: Readable<Record<string, string>> = {
  subscribe(run) {
    // Initial value
    run(getAuthHeaders());
    // No updates needed as headers are fetched fresh each time
    return () => {};
  },
};

/**
 * Update the database context (called by createApp)
 * @internal
 */
export function _setDatabaseContext(context: DatabaseContext): void {
  databaseContextStore.set(context);
}
