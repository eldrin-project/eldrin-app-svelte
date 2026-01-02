/**
 * Type declarations for single-spa-svelte
 */

declare module 'single-spa-svelte' {
  import type { ComponentType, SvelteComponent } from 'svelte';

  interface SingleSpaSvelteOptions {
    /** The Svelte component to render */
    component: ComponentType<SvelteComponent>;
    /** Function that returns the DOM element to mount into */
    domElementGetter?: () => HTMLElement;
    /** Props to pass to the component */
    props?: Record<string, unknown>;
  }

  interface SingleSpaSvelteLifecycles {
    bootstrap: (props: Record<string, unknown>) => Promise<void>;
    mount: (props: Record<string, unknown>) => Promise<void>;
    unmount: (props: Record<string, unknown>) => Promise<void>;
  }

  export default function singleSpaSvelte(
    options: SingleSpaSvelteOptions
  ): SingleSpaSvelteLifecycles;
}
