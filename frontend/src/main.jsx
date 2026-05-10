import React from 'react';
import ReactDOM from 'react-dom/client';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import App from './App';
import en from './i18n/en';
import am from './i18n/am';
import './index.css';

// Initialize i18next
i18n.use(initReactI18next).init({
  resources: {
    en,
    am,
  },
  lng: localStorage.getItem('opims_lang') || 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
