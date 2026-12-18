/** main.js — Punto de entrada: arma el entorno y arranca la navegación. */

// Tipografía de la marca (la misma de mevoydeviaje.com), incluida en el proyecto
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';

import { initDevice } from './device.js';
import { startRouter } from './router.js';
import { toggleFavorite } from './store.js';
import { enableTouchSimulation } from './touch-sim.js';
import { renderStatusBar } from '../components/status-bar.js';
import { renderTabBar, setActiveTab } from '../components/tab-bar.js';
import { renderSimToolbar } from '../components/sim-toolbar.js';
import { showSplash } from '../components/splash.js';

const device = initDevice();

renderStatusBar(document.getElementById('status-bar'));
renderTabBar(document.getElementById('tab-bar'));

if (device.mode === 'framed') {
  renderSimToolbar(document.getElementById('sim-toolbar'), device);
  enableTouchSimulation(document.getElementById('screen'));
}

// Pantalla de arranque (una vez por sesión); la app carga detrás mientras tanto
showSplash(document.getElementById('screen'));
startRouter(document.getElementById('view'), setActiveTab);

// ---------------------------------------------------------------- Acciones globales
document.addEventListener('click', (e) => {
  // Botón "atrás": sube a la pantalla padre (data-back), sin dar vueltas entre pantallas
  const back = e.target.closest('[data-back]');
  if (back) {
    e.preventDefault();
    goBack(back.dataset.back || '#/inicio');
    return;
  }

  // X de los buscadores: limpia el texto y deja el cursor listo para escribir
  const clear = e.target.closest('[data-clear]');
  if (clear) {
    e.preventDefault();
    const input = clear.closest('.search-field')?.querySelector('input');
    if (input) {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus({ preventScroll: true });
    }
    return;
  }

  // Favoritos (corazón)
  const fav = e.target.closest('[data-fav]');
  if (fav) {
    e.preventDefault();
    const on = toggleFavorite(fav.dataset.fav);
    fav.classList.toggle('is-on', on);
    fav.setAttribute('aria-pressed', String(on));
  }
});

// ---------------------------------------------------------------- Historial de la app
// Pila con las pantallas visitadas (en el mismo orden que el historial del navegador).
// Sirve para que "atrás" vuelva a la pantalla padre aunque en el camino se haya ido y
// vuelto varias veces (p. ej. Buscador ⇄ Resultados), en vez de quedar en un bucle.
const routeOf = (hash) => (hash || '').replace(/^#\/?/, '').split('?')[0] || 'inicio';
const stack = [location.hash || '#/inicio'];
let jumping = false; // history.go() en curso: su hashchange no se apila

window.addEventListener('hashchange', () => {
  const now = location.hash;
  if (jumping) {
    jumping = false;
    return;
  }
  if (stack.length > 1 && stack.at(-2) === now) stack.pop(); // fue un "atrás"
  else stack.push(now);
});

function goBack(parent) {
  const target = routeOf(parent);
  // Última vez que se pasó por la pantalla padre (sin contar la actual)
  let i = -1;
  for (let k = stack.length - 2; k >= 0; k--) {
    if (routeOf(stack[k]) === target) {
      i = k;
      break;
    }
  }
  if (i === -1) {
    // Se entró directo (enlace o recarga): se va al padre reemplazando la pantalla actual
    stack.pop();
    location.replace(parent);
    return;
  }
  const steps = stack.length - 1 - i;
  stack.length = i + 1; // descarta lo que queda en medio
  jumping = true;
  history.go(-steps);
}
