import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { AppProvider, readInitialMessages } from './context';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider initialMessages={readInitialMessages()}>
      <App />
    </AppProvider>
  </StrictMode>,
);
