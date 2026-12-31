import { useSyncExternalStore } from "react";

function subscribeHydrated(): () => void {
  return () => {};
}

function snapshotHydrated(): boolean {
  return true;
}

function snapshotServer(): boolean {
  return false;
}

/**
 * True once the component has hydrated. `useSyncExternalStore` replays the
 * server snapshot (`false`) during the hydration pass — SSR and hydration
 * render identical links — then flips to the client snapshot (`true`) with
 * no setState-in-effect.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribeHydrated, snapshotHydrated, snapshotServer);
}
