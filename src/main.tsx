import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {loadLanguage, readStoredLanguage} from './utils/translations';
import './index.css';

// The dictionaries are split per language, so the chosen one is fetched before the first
// paint: rendering ahead of it would show one frame of untranslated key names. Written as
// a `.then` rather than top-level await, which the build target does not allow.
void loadLanguage(readStoredLanguage()).then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
