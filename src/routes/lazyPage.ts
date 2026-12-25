import type { ComponentType } from 'react';
import { RouteLoading } from './routeLoading';

/** Route fields for a page whose code is downloaded only when its address is opened. */
export function lazyPage(load: () => Promise<ComponentType>) {
  return { HydrateFallback: RouteLoading, lazy: { Component: load } };
}
