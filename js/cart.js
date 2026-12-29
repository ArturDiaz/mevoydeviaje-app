/**
 * cart.js — Carrito: reservas que se empezaron en el checkout y no se terminaron de pagar.
 *
 *  · Al entrar al checkout se guarda (o se sube al primer lugar) la reserva: solo su enlace.
 *  · Al confirmar la compra se quita del carrito.
 *  · Los datos (ruta, fechas, precio) se calculan desde el enlace con el mismo motor del checkout,
 *    así el carrito siempre muestra lo mismo que verá el usuario al continuar.
 *
 * Una reserva se mantiene 24 horas; después pasa a "Vencidas" (hay que buscar de nuevo).
 * Para la demo, la primera vez se cargan dos ejemplos: una pendiente y una vencida.
 * Se guarda en localStorage (mvdv.carrito).
 */
import { decodeSearch, encodeSearch, faresFor, findAirport, searchFlights, totalFor } from './flights.js';
import { packageBooking } from './packages.js';

const KEY = 'mvdv.carrito';
export const HOLD_MS = 24 * 3600 * 1000; // la reserva se mantiene 24 h
const DEMO = [
  {
    href: '#/checkout?trip=round&legs=LIM-MIA-2027-01-14_MIA-LIM-2027-01-21&adt=1&chd=0&inf=0&cabin=economy&f=CM1&o=0-0&fare=basic',
    savedAt: Date.now() - 25 * 60 * 1000,
  },
  {
    href: '#/checkout?trip=round&legs=LIM-CUZ-2027-02-12_CUZ-LIM-2027-02-15&adt=2&chd=0&inf=0&cabin=economy&f=LA0&o=0-0&fare=basic',
    savedAt: Date.now() - 3 * 24 * 3600 * 1000,
  },
];

// Versión de los ejemplos: al subirla, los ejemplos que falten se agregan una vez más
// (aunque el navegador ya tenga un carrito guardado de antes). ?carrito=reset vuelve a los ejemplos.
const DEMO_KEY = 'mvdv.carrito.demo';
const DEMO_VERSION = '2';
if (new URLSearchParams(location.search).get('carrito') === 'reset') {
  localStorage.removeItem(KEY);
  localStorage.removeItem(DEMO_KEY);
}

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) {
      localStorage.setItem(DEMO_KEY, DEMO_VERSION); // primera vez: ejemplos para la presentación
      return DEMO;
    }
    const list = JSON.parse(raw) || [];
    if (localStorage.getItem(DEMO_KEY) !== DEMO_VERSION) {
      localStorage.setItem(DEMO_KEY, DEMO_VERSION);
      const missing = DEMO.filter((d) => !list.some((it) => it.href === d.href));
      if (missing.length) {
        const merged = [...list, ...missing];
        localStorage.setItem(KEY, JSON.stringify(merged));
        return merged;
      }
    }
    return list;
  } catch {
    return [];
  }
}
const write = (list) => {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent('mvdv:cart'));
};

/** Enlace canónico de una reserva (sin parámetros de prueba como ?ttl) */
const clean = (href) => {
  const [path, q = ''] = href.split('?');
  const p = new URLSearchParams(q);
  p.delete('ttl');
  return `${path}?${p.toString()}`;
};

/** Reservas sin terminar (las que ya no existen en el buscador se omiten).
 *  Cada una trae expiresAt y expired (más de 24 h guardada). */
export const cartItems = () =>
  read()
    .map((it) => ({ ...it, ...describe(it.href), expiresAt: it.savedAt + HOLD_MS, expired: Date.now() > it.savedAt + HOLD_MS }))
    .filter((it) => it.ok);
/** Solo las vigentes cuentan para el número del botón */
export const cartCount = () => cartItems().filter((it) => !it.expired).length;

// Un paquete al que se le cambian los tours sigue siendo la misma reserva: se reemplaza, no se duplica
const baseOf = (href) => {
  const [path, q = ''] = href.split('?');
  const p = new URLSearchParams(q);
  if (p.has('paquete')) p.delete('tours');
  return `${path}?${p}`;
};
export function saveToCart(href) {
  const h = clean(href);
  write([{ href: h, savedAt: Date.now() }, ...read().filter((it) => baseOf(it.href) !== baseOf(h))]);
}
export function removeFromCart(href) {
  const h = clean(href);
  write(read().filter((it) => it.href !== h));
}

const city = (code) => findAirport(code)?.city || code;

/** Lo mismo que describe(), para un paquete */
function describePackage(params) {
  const b = packageBooking(params);
  if (!b) return { ok: false };
  const { dest, search } = b;
  const people = new URLSearchParams({ adt: search.adults, chd: search.children, inf: search.infants });
  return {
    ok: true,
    airline: b.found.airline,
    package: dest,
    title: dest.name,
    trip: dest.duration,
    pax: search.adults + search.children + search.infants,
    detail: b.tours.length ? `Paquete + ${b.tours.length} tour${b.tours.length > 1 ? 's' : ''}` : dest.includes.join(' + '),
    from: search.legs[0].date,
    to: search.legs.at(-1).date,
    total: totalFor(search, dest.price) + b.toursTotal,
    // Vencida: a la página del paquete con las mismas personas; solo se eligen fechas nuevas
    searchHref: `#/destino?id=${dest.id}&reservar=1&${people}`,
  };
}

/** Ruta, fechas, pasajeros y precio de una reserva a partir de su enlace */
function describe(href) {
  const params = new URLSearchParams(href.split('?')[1] || '');
  if (params.has('paquete')) return describePackage(params);
  const search = decodeSearch(params);
  const found = search && searchFlights(search).results.find((r) => r.id === params.get('f'));
  if (!found) return { ok: false };
  const fare = faresFor(found).find((t) => t.id === params.get('fare')) || faresFor(found)[0];
  const pax = search.adults + search.children + search.infants;
  const multi = search.trip === 'multi';
  return {
    ok: true,
    airline: found.airline,
    title: multi
      ? [search.legs[0].from, ...search.legs.map((l) => l.to)].map(city).join(' → ')
      : `${city(search.legs[0].from)} → ${city(search.legs[0].to)}`,
    trip: search.trip === 'round' ? 'Ida y vuelta' : multi ? 'Multidestino' : 'Solo ida',
    pax,
    detail: `Tarifa ${fare.name}`,
    from: search.legs[0].date,
    to: search.trip === 'oneway' ? null : search.legs.at(-1).date,
    total: totalFor(search, found.price + fare.extra),
    resultsHref: `#/resultados?${encodeSearch(search)}`,
    // Vencida: al buscador con la misma ruta, pasajeros y cabina, pero SIN fechas (se eligen de nuevo)
    searchHref: `#/vuelos?repetir=${encodeURIComponent(encodeSearch(search))}`,
  };
}

/** Botón del carrito de una cabecera: pinta el número de reservas pendientes y se actualiza solo */
export const cartButton = (extra = '') => `
  <a class="icon-btn cart-btn ${extra}" href="#/carrito" aria-label="Carrito">
    <svg class="i i-cart" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.1"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>
    <span class="cart-btn__count" data-cart-count hidden></span>
  </a>`;
export function bindCartBadge(view) {
  const badges = [...view.querySelectorAll('[data-cart-count]')];
  const paint = () => {
    // se salió de la página: deja de escuchar
    if (!badges.some((b) => b.isConnected)) return window.removeEventListener('mvdv:cart', paint);
    const n = cartCount();
    badges.forEach((b) => {
      b.hidden = !n;
      b.textContent = n;
    });
  };
  paint();
  window.addEventListener('mvdv:cart', paint);
}

/* De dónde se entró al carrito: al tocar cualquier enlace al carrito se recuerda la pantalla
   (para volver a ella con la flecha) y su pestaña (para dejarla marcada en la barra inferior). */
const FROM_KEY = 'mvdv.carrito.desde';
document.addEventListener(
  'click',
  (e) => {
    if (!e.target.closest('a[href^="#/carrito"]')) return;
    if (location.hash.startsWith('#/carrito')) return;
    const tab = document.querySelector('#view > .page')?.dataset.tab || 'inicio';
    sessionStorage.setItem(FROM_KEY, JSON.stringify({ hash: location.hash || '#/inicio', tab }));
  },
  true,
);
export function cartOrigin() {
  try {
    return JSON.parse(sessionStorage.getItem(FROM_KEY)) || { hash: '#/inicio', tab: 'inicio' };
  } catch {
    return { hash: '#/inicio', tab: 'inicio' };
  }
}
