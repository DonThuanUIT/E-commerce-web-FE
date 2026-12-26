import { useEffect, type RefObject } from 'react';
import { msg } from '../i18n/language.ts';

/**
 * Names the browser tab after the heading of the page, which may arrive with the page data.
 * A heading that is only read out, as on the home page, keeps the store name.
 */
export function usePageTitle(content: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = content.current;
    if (!element) return;
    const store = msg('ATELIER – Online store');
    const update = () => {
      const heading = element.querySelector('h1:not(.sr-only)')?.textContent;
      const title = heading ? `${heading.trim()} | ATELIER` : store;
      if (document.title !== title) document.title = title;
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(element, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    return () => {
      observer.disconnect();
      document.title = store;
    };
  }, [content]);
}
