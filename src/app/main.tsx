import { language, msg } from '../shared/i18n/language.ts';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app.tsx';
import './app.css';

// A language change reloads module-level translations. Warn before discarding a draft.
document.addEventListener('input', (event) => {
  const field = event.target;
  if (
    field instanceof HTMLElement &&
    !field.hasAttribute('data-language-picker')
  ) {
    field.closest('form')?.setAttribute('data-language-dirty', '');
  }
});
document.documentElement.lang = language;
document.title = msg('ATELIER – Online store');
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
