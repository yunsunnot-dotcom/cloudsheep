import React from 'react';
import { createRoot } from 'react-dom/client';
import './i18n.js';          // react-i18next init (RU/EN)
import App from './App.jsx';
import './styles.css';
import { useSheepStore } from './store.js';
import i18n from './i18n.js';

// apply persisted language before first paint
i18n.changeLanguage(useSheepStore.getState().language || 'ru');

// BUG-4 / Feature-1: mark the document when this renderer is the
// standalone settings window so CSS can give it an opaque background.
if (new URLSearchParams(window.location.search).get('settings') === '1') {
  document.body.classList.add('settings-page');
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
