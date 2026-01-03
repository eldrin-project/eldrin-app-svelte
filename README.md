# @eldrin-project/eldrin-app-svelte

Svelte adapter for building Eldrin marketplace apps with single-spa micro-frontend architecture and Cloudflare D1 database support.

## Overview

This package is the **Svelte adapter layer** in the Eldrin ecosystem:

```
┌─────────────────────────────────────────────────────────────┐
│                     Your Svelte App                         │
├─────────────────────────────────────────────────────────────┤
│              @eldrin-project/eldrin-app-svelte              │
│  • single-spa lifecycle management                          │
│  • Svelte stores for database access                        │
│  • Shell communication (auth, user context)                 │
├─────────────────────────────────────────────────────────────┤
│              @eldrin-project/eldrin-app-core                │
│  • Database migrations with checksum verification           │
│  • Auth utilities (JWT, permissions)                        │
│  • Event communication                                      │
├─────────────────────────────────────────────────────────────┤
│                    Eldrin Shell                             │
│  • Micro-frontend orchestration                             │
│  • User authentication                                      │
│  • D1 database provisioning                                 │
└─────────────────────────────────────────────────────────────┘
```

## Installation

```bash
npm install @eldrin-project/eldrin-app-svelte
```

**Peer dependencies:**
- `svelte` ^4.0.0 || ^5.0.0

## Quick Start

### 1. Set up single-spa entry point (`main.ts`)

```ts
import { createApp } from '@eldrin-project/eldrin-app-svelte';
import App from './App.svelte';
import migrations from './migrations';

export const { bootstrap, mount, unmount } = createApp({
  name: 'my-svelte-app',
  root: App,
  migrations,
  onMigrationsComplete: (result) => {
    console.log(`Executed ${result.executed} migrations`);
  },
});
```

### 2. Use stores in components

```svelte
<script>
  import {
    database,
    migrationsComplete,
    getAuthHeaders,
    getEldrinGlobal,
  } from '@eldrin-project/eldrin-app-svelte';

  let items = [];

  $: if ($migrationsComplete && $database) {
    loadItems();
  }

  async function loadItems() {
    // Option 1: Direct D1 query
    const result = await $database.prepare('SELECT * FROM items').all();
    items = result.results;

    // Option 2: API call with auth
    const response = await fetch('/api/items', {
      headers: getAuthHeaders(),
    });
    items = await response.json();
  }

  const eldrin = getEldrinGlobal();
</script>

{#if $migrationsComplete}
  <p>Welcome, {eldrin?.user?.name}</p>
  <ul>
    {#each items as item}
      <li>{item.name}</li>
    {/each}
  </ul>
{:else}
  <p>Loading...</p>
{/if}
```

## API Reference

### Lifecycle Functions

#### `createApp(options: CreateAppOptions): AppLifecycle`

Creates a single-spa compatible Svelte app with Eldrin integration.

```ts
interface CreateAppOptions {
  name: string;                                      // App name (for logging)
  root: ComponentType<SvelteComponent>;              // Root Svelte component
  migrations?: MigrationFile[];                      // SQL migrations to run
  onMigrationsComplete?: (result: MigrationResult) => void;
  onMigrationError?: (error: Error) => void;
  domElementGetter?: () => HTMLElement;              // Custom DOM element getter
}
```

#### `combineLifecycles(eldrinLifecycle, svelteLifecycle): AppLifecycle`

Combines Eldrin lifecycle with another single-spa lifecycle. Useful for advanced scenarios.

```ts
import { createApp, combineLifecycles } from '@eldrin-project/eldrin-app-svelte';
import singleSpaSvelte from 'single-spa-svelte';

const eldrinLifecycle = createApp({ name: 'my-app', root: App, migrations });
const customLifecycle = singleSpaSvelte({ /* custom config */ });

export const { bootstrap, mount, unmount } = combineLifecycles(
  eldrinLifecycle,
  customLifecycle
);
```

### Stores

| Store | Type | Description |
|-------|------|-------------|
| `database` | `Readable<D1Database \| null>` | D1 database instance |
| `migrationsComplete` | `Readable<boolean>` | Migration completion status |
| `migrationResult` | `Readable<MigrationResult \| null>` | Migration result details |
| `authHeaders` | `Readable<Record<string, string>>` | Auth headers for API calls |
| `databaseContextStore` | `Writable<DatabaseContext>` | Internal context store |

### Helper Functions

#### `getEldrinGlobal(): EldrinGlobal | null`

Get the shell context directly.

```ts
import { getEldrinGlobal } from '@eldrin-project/eldrin-app-svelte';

const eldrin = getEldrinGlobal();
const user = eldrin?.user;
```

#### `getAuthHeaders(): Record<string, string>`

Get auth headers for API calls.

```ts
import { getAuthHeaders } from '@eldrin-project/eldrin-app-svelte';

const response = await fetch('/api/items', {
  headers: getAuthHeaders(),
});
```

### Types

```ts
// Global context exposed by the Eldrin shell
interface EldrinGlobal {
  getAuthHeaders?: () => Record<string, string>;
  user?: {
    id: string;
    email: string;
    name?: string;
  };
}

// Database context with migration status
interface DatabaseContext {
  db: D1Database | null;
  migrationsComplete: boolean;
  migrationResult: MigrationResult | null;
}

// Single-spa lifecycle props
interface LifecycleProps {
  name: string;
  singleSpa: unknown;
  mountParcel: unknown;
  db?: D1Database;
  manifest?: { baseUrl?: string; [key: string]: unknown };
}
```

## Migration System

Migrations run automatically during the single-spa bootstrap phase, before your Svelte app mounts.

```ts
// migrations.ts (auto-generated by Vite plugin)
import type { MigrationFile } from '@eldrin-project/eldrin-app-core';

const migrations: MigrationFile[] = [
  {
    name: '20240101120000-create-items.sql',
    content: 'CREATE TABLE IF NOT EXISTS items (id TEXT PRIMARY KEY, name TEXT);',
  },
];

export default migrations;
```

Migrations are tracked in `_eldrin_migrations` table with SHA-256 checksums.

## Shell Integration

The Eldrin shell provides:

- **Authentication**: Access via `getAuthHeaders()` or `authHeaders` store
- **User context**: Current user via `getEldrinGlobal()?.user`
- **Database**: D1 instance available through `database` store

## Svelte 5 Runes (Preview)

For Svelte 5 with runes:

```svelte
<script>
  import { database, migrationsComplete, getAuthHeaders } from '@eldrin-project/eldrin-app-svelte';

  let items = $state([]);

  $effect(() => {
    if ($migrationsComplete && $database) {
      loadItems();
    }
  });

  async function loadItems() {
    const result = await $database.prepare('SELECT * FROM items').all();
    items = result.results;
  }
</script>
```

## Related Packages

- [`@eldrin-project/eldrin-app-core`](https://www.npmjs.com/package/@eldrin-project/eldrin-app-core) - Core library
- [`@eldrin-project/eldrin-app-angular`](https://www.npmjs.com/package/@eldrin-project/eldrin-app-angular) - Angular adapter
- [`@eldrin-project/eldrin-app-react`](https://www.npmjs.com/package/@eldrin-project/eldrin-app-react) - React adapter
- [`@eldrin-project/eldrin-app-vue`](https://www.npmjs.com/package/@eldrin-project/eldrin-app-vue) - Vue adapter
- [`create-eldrin-project`](https://www.npmjs.com/package/create-eldrin-project) - Project scaffolding CLI

## License

MIT
