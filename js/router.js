/**
 * router.js — Navegación entre páginas sin recargar (rutas con #).
 *
 *   #/inicio            → pages/inicio.html  (+ pages/inicio.js si existe)
 *   #/destino?id=cusco  → pages/destino.html (+ pages/destino.js recibe los parámetros)
 *
 * Para crear una página nueva basta con agregar pages/<nombre>.html
 * (y opcionalmente pages/<nombre>.js con `export function init(view, params) {}`).
 *
 * Atributos útiles en la raíz de cada página (<section class="page" ...>):
 *   data-tab="explorar"  → pestaña que queda marcada
 *   data-title="..."     → título de la pestaña del navegador
 *   data-flush           → sin márgenes (imagen a sangre bajo la barra de estado)
 */
import { hydrateIcons } from './icons.js';

const pages = import.meta.glob('../pages/*.html', { query: '?raw', import: 'default' });
const scripts = import.meta.glob('../pages/*.js');

const DEFAULT_PAGE = 'inicio';

export function startRouter(view, onRoute) {
  let renderId = 0;

  async function render() {
    const current = ++renderId;
    const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');

    let name = path || DEFAULT_PAGE;
    if (!pages[`../pages/${name}.html`]) name = DEFAULT_PAGE;

    const [html, mod] = await Promise.all([
      pages[`../pages/${name}.html`](),
      scripts[`../pages/${name}.js`]?.(),
    ]);
    if (current !== renderId) return; // el usuario ya navegó a otra página

    view.innerHTML = html;
    const page = view.firstElementChild;
    view.classList.toggle('view--flush', Boolean(page?.hasAttribute('data-flush')));
    hydrateIcons(view);
    mod?.init?.(view, new URLSearchParams(query));

    view.scrollTop = 0;
    view.classList.remove('view--enter');
    void view.offsetWidth; // reinicia la animación de entrada
    view.classList.add('view--enter');

    document.title = `${page?.dataset.title || 'Mevoydeviaje'} · Mockup`;
    onRoute?.(page?.dataset.tab || name);
  }

  window.addEventListener('hashchange', render);
  return render();
}
