/** Página do celular de quem comanda. Sem vozes e sem sons dentro: eles saem na TV. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Remoto } from './Remoto';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Remoto />
  </StrictMode>,
);
