/** Página leve só com a cartela do convidado, sem voz nem os outros jogos. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Convidado } from './Cartela';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Convidado />
  </StrictMode>,
);
