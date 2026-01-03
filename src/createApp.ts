/**
 * Svelte single-spa lifecycle factory for Eldrin apps
 */

import singleSpaSvelte from 'single-spa-svelte';
import { runMigrations } from '@eldrin-project/eldrin-app-core';
import { _setDatabaseContext } from './stores';
import type {
  CreateAppOptions,
  AppLifecycle,
  AppState,
  LifecycleProps,
  LifecycleFn,
} from './types';

/**
 * Creates a single-spa compatible Svelte app with Eldrin integration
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
 *   onMigrationsComplete: (result) => {
 *     console.log(`Ran ${result.executed} migrations`);
 *   },
 * });
 * ```
 *
 * @example
 * ```svelte
 * <!-- App.svelte -->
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
 *     const result = await $database.prepare('SELECT * FROM items').all();
 *     items = result.results;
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
export function createApp(options: CreateAppOptions): AppLifecycle {
  const {
    name,
    root: RootComponent,
    migrations = [],
    onMigrationsComplete,
    onMigrationError,
    domElementGetter,
  } = options;

  // App state persists across mount/unmount cycles
  const state: AppState = {
    db: null,
    migrationsComplete: false,
    migrationResult: null,
  };

  /**
   * Bootstrap - runs once when app is first loaded
   * Runs migrations before the app mounts
   */
  async function bootstrap(props: LifecycleProps): Promise<void> {
    const db = props.db;

    if (!db) {
      console.warn(`[${name}] No database provided in lifecycle props`);
      state.migrationsComplete = true;
      _setDatabaseContext({
        db: null,
        migrationsComplete: true,
        migrationResult: null,
      });
      return;
    }

    state.db = db;

    // Run migrations if provided
    if (migrations.length > 0) {
      try {
        const result = await runMigrations(db, { migrations });
        state.migrationResult = result;
        state.migrationsComplete = result.success;

        // Update the store
        _setDatabaseContext({
          db,
          migrationsComplete: result.success,
          migrationResult: result,
        });

        if (result.success) {
          onMigrationsComplete?.(result);
        } else if (result.error) {
          const error = new Error(result.error.message);
          onMigrationError?.(error);
        }
      } catch (error) {
        console.error(`[${name}] Migration failed:`, error);
        state.migrationsComplete = false;
        _setDatabaseContext({
          db,
          migrationsComplete: false,
          migrationResult: null,
        });
        onMigrationError?.(error instanceof Error ? error : new Error(String(error)));
      }
    } else {
      state.migrationsComplete = true;
      _setDatabaseContext({
        db,
        migrationsComplete: true,
        migrationResult: null,
      });
    }
  }

  // Create the single-spa-svelte lifecycle
  const svelteLifecycles = singleSpaSvelte({
    component: RootComponent,
    domElementGetter: domElementGetter ?? (() => {
      const containerId = `single-spa-application:${name}`;
      let container = document.getElementById(containerId);
      if (!container) {
        container = document.createElement('div');
        container.id = containerId;
        const mainContent = document.querySelector('main .p-6') || document.body;
        mainContent.appendChild(container);
      }
      return container;
    }),
    props: {
      db: state.db,
      migrationsComplete: state.migrationsComplete,
      migrationResult: state.migrationResult,
    },
  });

  return {
    bootstrap,
    mount: svelteLifecycles.mount,
    unmount: svelteLifecycles.unmount,
  };
}

/**
 * Helper to run a lifecycle function (handles both single functions and arrays)
 */
async function runLifecycleFn<T>(
  fn: LifecycleFn<T> | LifecycleFn<T>[],
  props: T
): Promise<void> {
  if (Array.isArray(fn)) {
    for (const f of fn) {
      await f(props);
    }
  } else {
    await fn(props);
  }
}

/**
 * Helper to combine Eldrin lifecycle with another single-spa lifecycle
 *
 * This is useful when you need more control over the Svelte app setup,
 * or when integrating with other single-spa wrappers.
 *
 * @example
 * ```ts
 * import { createApp, combineLifecycles } from '@eldrin-project/eldrin-app-svelte';
 * import singleSpaSvelte from 'single-spa-svelte';
 * import App from './App.svelte';
 * import migrations from './migrations';
 *
 * // Eldrin lifecycle for migrations
 * const eldrinLifecycle = createApp({
 *   name: 'my-app',
 *   root: App,
 *   migrations,
 * });
 *
 * // Or combine with a custom Svelte lifecycle
 * const customSvelteLifecycle = singleSpaSvelte({
 *   component: App,
 *   domElementGetter: () => document.getElementById('my-app'),
 * });
 *
 * export const { bootstrap, mount, unmount } = combineLifecycles(
 *   eldrinLifecycle,
 *   customSvelteLifecycle
 * );
 * ```
 */
export function combineLifecycles<T = LifecycleProps>(
  eldrinLifecycle: AppLifecycle<T>,
  svelteLifecycle: AppLifecycle<T>
): AppLifecycle<T> {
  return {
    bootstrap: async (props: T) => {
      // Run Eldrin bootstrap first (migrations)
      await runLifecycleFn(eldrinLifecycle.bootstrap, props);
      // Then Svelte bootstrap
      await runLifecycleFn(svelteLifecycle.bootstrap, props);
    },
    mount: async (props: T) => {
      // Svelte handles mounting
      await runLifecycleFn(svelteLifecycle.mount, props);
    },
    unmount: async (props: T) => {
      // Svelte handles unmounting
      await runLifecycleFn(svelteLifecycle.unmount, props);
    },
  };
}
