import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/poppins/600.css';
import './styles/index.css';
import { AppBackground } from './components/ui/AppBackground';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Élément #root introuvable');

createRoot(rootElement).render(
  <StrictMode>
    <AppBackground />
    <div className="glass m-6 p-6">
      <h1 className="text-2xl font-semibold">Iwadu Focus</h1>
      <p className="text-fg-muted">Fond et verre</p>
    </div>
  </StrictMode>,
);
