/** Whether the shopper asked the system for less motion. CSS handles this on its own. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** A short jump that confirms an action, such as saving a product. */
export function bump(element: Element | null) {
  if (!element || prefersReducedMotion()) return;
  element.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 1 }], {
    duration: 300,
    easing: 'ease-out',
  });
}
