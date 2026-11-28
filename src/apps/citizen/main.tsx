import { createRoot } from 'react-dom/client';
import '../../index.css';
import { initPwa } from '../../pwa/registerPwa';
import { CitizenApp } from './CitizenApp';

initPwa();

createRoot(document.getElementById('root')!).render(<CitizenApp />);
