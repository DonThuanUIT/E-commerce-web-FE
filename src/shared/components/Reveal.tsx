import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { prefersReducedMotion } from '../utils/motion.ts';

/** Lets a section rise into place the first time it is scrolled to. */
export function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box || prefersReducedMotion()) return;
    // What is on screen from the start stays as it is.
    if (box.getBoundingClientRect().top < window.innerHeight) return;
    box.dataset.reveal = 'wait';
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        box.dataset.reveal = 'in';
        observer.disconnect();
      },
      { rootMargin: '0px 0px -48px' },
    );
    observer.observe(box);
    return () => {
      observer.disconnect();
      delete box.dataset.reveal;
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
