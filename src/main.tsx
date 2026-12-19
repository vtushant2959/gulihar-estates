import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initializeMarketingIntegrations } from './lib/analytics';

// Sets consent defaults and cookie-less verification metas safely on public routes only
initializeMarketingIntegrations(null);

createRoot(document.getElementById('root')!).render(<App />);
