import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

function initOptionalVerificationAndTagManager() {
  if (typeof document === 'undefined') return;

  const gscToken = (import.meta.env.VITE_GSC_VERIFICATION as string | undefined)?.trim();
  if (gscToken && /^[a-zA-Z0-9_-]{10,120}$/.test(gscToken)) {
    const meta = document.createElement('meta');
    meta.name = 'google-site-verification';
    meta.content = gscToken;
    document.head.appendChild(meta);
  }

  const gtmId = (import.meta.env.VITE_GTM_ID as string | undefined)?.trim();
  if (gtmId && /^GTM-[A-Z0-9]{4,12}$/i.test(gtmId)) {
    const win = window as unknown as { dataLayer?: Record<string, unknown>[] };
    win.dataLayer = win.dataLayer || [];
    win.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    document.head.appendChild(script);
  }
}

initOptionalVerificationAndTagManager();

createRoot(document.getElementById('root')!).render(<App />);
