# @eldrin-project/eldrin-app-svelte

Svelte adapter for Eldrin apps providing single-spa lifecycle and database stores.

## Installation

```bash
npm install @eldrin-project/eldrin-app-svelte
```

## Usage

```ts
import { createApp } from '@eldrin-project/eldrin-app-svelte';
import App from './App.svelte';
import migrations from 'virtual:eldrin/migrations';

export const { bootstrap, mount, unmount } = createApp({
  name: 'my-svelte-app',
  root: App,
  migrations,
});
```

## Exports

- `createApp(options)` - Factory returning single-spa lifecycle
- `database` - Readable store for D1 database
- `migrationsComplete` - Readable store for migration status
- `authHeaders` - Readable store for auth headers
- `getAuthHeaders()` - Function to get auth headers
