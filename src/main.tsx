/// <reference types="@profitstudio/restaurant-engine/vite-env" />
/// <reference types="vite/client" />
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Two self-hosted OFL families. Newsreader italic with its optical size (names of waters are always
// set in italics on a chart) sets the name, the headline, the depths and the dishes: the italic is
// the only cut loaded. Karla sets what people read at length, prices and controls.
import '@fontsource-variable/newsreader/opsz-italic.css';
import '@fontsource-variable/karla/wght.css';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root') as HTMLElement).render(<StrictMode><App /></StrictMode>);
