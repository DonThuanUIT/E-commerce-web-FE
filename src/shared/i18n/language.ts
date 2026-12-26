import { vietnamese } from './messages.ts';

export type Language = 'vi' | 'en';
export const languageKey = 'atelier.language';
export function readLanguage(): Language {
  try {
    return localStorage.getItem(languageKey) === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
}

// Module-level menus and validators share one locale for the life of the page.
export const language = readLanguage();
export const uiLocale = language === 'en' ? 'en-US' : 'vi-VN';
export function msg(
  key: keyof typeof vietnamese,
  ...values: unknown[]
): string {
  const template = language === 'vi' ? vietnamese[key] : key;
  return template.replace(/\{(\d+)\}/g, (_, i) => String(values[Number(i)]));
}

/** Saves the choice and reloads the page. Returns false when the browser blocks storage. */
export function switchLanguage(next: Language): boolean {
  try {
    localStorage.setItem(languageKey, next);
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/** Whether something was typed in a form, search boxes aside. */
export function hasUnsavedForm(): boolean {
  return (
    document.querySelector('form[data-language-dirty]:not([role="search"])') !==
    null
  );
}
