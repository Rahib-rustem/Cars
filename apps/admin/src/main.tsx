import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './store';
import App from './App';
import './index.css';

/**
 * Canonicalize away from the raw *.amplifyapp.com domain to admin.avtoline.az.
 * Reaching the app via the Amplify default domain isn't just a cosmetic URL issue —
 * the auth cookie is scoped to whichever host is visited, so logging in there and later
 * switching to admin.avtoline.az silently drops the session.
 */
const CANONICAL_HOST = 'admin.avtoline.az';

if (window.location.hostname.endsWith('.amplifyapp.com')) {
  window.location.replace(
    `https://${CANONICAL_HOST}${window.location.pathname}${window.location.search}${window.location.hash}`,
  );
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Provider store={store}>
        <App />
      </Provider>
    </StrictMode>,
  );
}
