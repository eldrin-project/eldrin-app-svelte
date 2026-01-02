/**
 * @eldrin-project/app-svelte
 *
 * Svelte adapter for Eldrin apps providing:
 * - createApp() factory for single-spa lifecycle with migration support
 * - Svelte stores for database access and auth
 *
 * @example
 * ```ts
 * // main.ts (single-spa entry point)
 * import { createApp } from '@eldrin-project/app-svelte';
 * import App from './App.svelte';
 * import migrations from 'virtual:eldrin/migrations';
 *
 * export const { bootstrap, mount, unmount } = createApp({
 *   name: 'my-svelte-app',
 *   root: App,
 *   migrations,
 * });
 * ```
 *
 * @example
 * ```svelte
 * <!-- Component using stores -->
 * <script>
 *   import { database, migrationsComplete, getAuthHeaders } from '@eldrin-project/app-svelte';
 *
 *   let items = [];
 *
 *   $: if ($migrationsComplete && $database) {
 *     loadItems();
 *   }
 *
 *   async function loadItems() {
 *     // Use D1 database directly
 *     const result = await $database.prepare('SELECT * FROM items').all();
 *     items = result.results;
 *
 *     // Or fetch from API with auth
 *     const response = await fetch('/api/items', {
 *       headers: getAuthHeaders(),
 *     });
 *     items = await response.json();
 *   }
 * </script>
 *
 * {#if $migrationsComplete}
 *   <ul>
 *     {#each items as item}
 *       <li>{item.name}</li>
 *     {/each}
 *   </ul>
 * {:else}
 *   <p>Loading...</p>
 * {/if}
 * ```
 */

// Lifecycle factory
export { createApp } from './createApp';

// Stores
export {
  database,
  migrationsComplete,
  migrationResult,
  authHeaders,
  databaseContextStore,
  getEldrinGlobal,
  getAuthHeaders,
} from './stores';

// Types
export type {
  CreateAppOptions,
  LifecycleProps,
  AppLifecycle,
  DatabaseContext,
  EldrinGlobal,
} from './types';

// Re-export migration types from core
export type { MigrationFile, MigrationResult } from '@eldrin-project/eldrin-app-core';
