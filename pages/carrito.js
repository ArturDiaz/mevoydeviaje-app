/**
 * Carrito (#/carrito): reservas sin terminar, en dos pestañas.
 *  · Pendientes: se mantienen 24 h desde que se guardaron → "Continuar reserva".
 *  · Vencidas: pasó el plazo, el precio ya no está garantizado → "Buscar de nuevo".
 * Cada tarjeta tiene un tachito para quitarla.
 */
import { formatPrice } from '../js/data.js';
import { icon } from '../js/icons.js';
import { toast } from '../components/sheet.js';
import { shortDate } from '../js/trips.js';
import { cartItems, removeFromCart, cartOrigin } from '../js/cart.js';
import { offersByType } from '../js/offers.js';
import { APP_COUPONS } from '../js/loyalty.js';

const logoUrl = (code) => new URL(`img/logos/${code}.png`, document.baseURI).href;

const ago = (ts) => {
  const min = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return `hace ${d} día${d > 1 ? 's' : ''}`;
};
const left = (ts) => {
  const min = Math.max(1, Math.round((ts - Date.now()) / 60000));
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
};

// Vuelo: logo de la aerolínea · Paquete: foto del destino
const cover = (it) => {
  const p = it.package;
  if (!p) return `<span class="airline-badge"><img src="${logoUrl(it.airline)}" alt="" width="40" height="40" onerror="this.replaceWith(document.createTextNode('${it.airline}'))" /></span>`;
  const img = p.image ? `;--img:url('${new URL(p.image, document.baseURI).href}')` : '';
  return `<span class="cart-item__photo media" style="--c1:${p.colors[0]};--c2:${p.colors[1]}${img}"></span>`;
};

const card = (it) => `
  <article class="cart-item${it.expired ? ' is-expired' : ''}" data-href="${it.href}">
    <div class="cart-item__head">
      ${cover(it)}
      <div class="cart-item__text">
        <strong>${it.package ? `Paquete ${it.title}` : it.title}</strong>
        <span>${shortDate(it.from)}${it.to ? ` – ${shortDate(it.to)}` : ''} · ${it.trip}</span>
        <span>${it.pax} pasajero${it.pax > 1 ? 's' : ''} · ${it.detail}</span>
      </div>
      <button type="button" class="cart-item__del" data-del aria-label="Quitar del carrito">${icon('trash')}</button>
    </div>
    <p class="cart-item__state">
      ${it.expired
        ? `${icon('clock')}<span>Venció ${ago(it.expiresAt)} · El precio ya no está garantizado</span>`
        : `${icon('clock')}<span>Se mantiene por <b>${left(it.expiresAt)}</b> · Guardada ${ago(it.savedAt)}</span>`}
    </p>
    <div class="cart-item__foot">
      <div class="cart-item__price"><small>${it.expired ? 'Precio anterior' : 'Total'}</small><strong>${formatPrice(it.total)}</strong></div>
      ${it.expired
        ? `<a class="btn btn--ghost cart-item__go" href="${it.searchHref}">${it.package ? `${icon('calendar')}Elegir fechas` : `${icon('search')}Buscar de nuevo`}</a>`
        : `<a class="btn cart-item__go" href="${it.href}">Continuar reserva${icon('chevron')}</a>`}
    </div>
  </article>`;

/* Carrito vacío (Pendientes): en vez de un "no hay nada", invita a buscar un destino.
   Recursos de UX/marketing, sin exagerar:
   · Encabezado positivo ("tu próximo viaje empieza aquí") y beneficio claro: te guardamos el precio 24 h.
   · Prueba social: cuántos viajeros reservaron esta semana.
   · Anclaje y urgencia: los precios más bajos de la semana, con días que faltan y "pocos asientos".
   · Exclusividad: el cupón que solo existe en la app.
   · Una acción principal (Buscar vuelos) y una secundaria (Ver ofertas). */
const fmtDay = (k) => shortDate(k);
const suggestion = (o, i) => `
  <a class="cart-sug" href="#/resultados?trip=round&legs=LIM-${o.code}-${o.depart}_${o.code}-LIM-${o.return}&adt=1&chd=0&inf=0&cabin=economy">
    <span class="cart-sug__img" style="--img:url('${new URL(o.img, document.baseURI).href}')"></span>
    <span class="cart-sug__text">
      <strong>${o.city}</strong>
      <small>${fmtDay(o.depart)} – ${fmtDay(o.return)} · ${o.airlineName}</small>
      ${i === 0 ? '<em class="cart-sug__tag">Quedan pocos asientos</em>' : ''}
    </span>
    <span class="cart-sug__price"><small>desde</small><b>${formatPrice(o.price)}</b></span>
  </a>`;

function emptyPending() {
  const picks = [...offersByType('internacional'), ...offersByType('nacional')]
    .sort((a, b) => a.price - b.price)
    .slice(0, 4);
  const coupon = APP_COUPONS[0];
  return `
    <div class="cart-zero">
      <div class="cart-zero__hero">
        <span class="cart-zero__icon">${icon('suitcase')}</span>
        <strong>Tu próximo viaje empieza aquí</strong>
        <p>Aún no tienes reservas en curso. Elige un destino y, si no terminas, <b>te guardamos el precio por 24 horas</b>.</p>
        <span class="cart-zero__proof"><i></i>1,248 viajeros reservaron esta semana</span>
      </div>

      <div class="cart-zero__head">
        <h2>Precios bajos de la semana</h2>
        <span class="cart-zero__ends">${icon('clock')}Terminan en 3 días</span>
      </div>
      <div class="cart-zero__list">${picks.map(suggestion).join('')}</div>

      <div class="cart-zero__coupon">
        <span>${icon('tag')}</span>
        <p><b>${coupon.code}</b> · ${coupon.title}. Se aplica solo al pagar.</p>
      </div>

      <a class="btn btn--block" href="#/vuelos?buscar=destino">${icon('search')}Buscar vuelos</a>
      <a class="btn btn--block btn--ghost" href="#/explorar">Ver ofertas de paquetes</a>
    </div>`;
}

const EMPTY = {
  pending: () => emptyPending(),
  expired: () => `<div class="cart-empty">${icon('clock')}<strong>Nada vencido</strong><span>Las reservas que pasen 24 horas sin pagarse aparecerán aquí.</span></div>`,
};

export function init(view) {
  const $ = (s) => view.querySelector(s);
  // Con la barra inferior visible: queda marcada la pestaña desde donde se entró, y la flecha vuelve ahí
  const from = cartOrigin();
  view.querySelector('.page').dataset.tab = from.tab;
  const back = $('.app-bar__back');
  back.href = from.hash;
  back.dataset.back = from.hash;
  let tab = 'pending';

  const render = () => {
    const all = cartItems();
    const pending = all.filter((it) => !it.expired);
    const expired = all.filter((it) => it.expired);
    $('#n-pending').textContent = pending.length || '';
    $('#n-expired').textContent = expired.length || '';
    const list = tab === 'pending' ? pending : expired;
    $('#cart-list').innerHTML = list.length
      ? `${tab === 'pending' ? '<p class="cart-intro">Continúa donde te quedaste. Tus datos no se guardan; el precio se confirma al continuar.</p>' : '<p class="cart-intro">Pasaron más de 24 horas. Busca de nuevo para ver precios y disponibilidad actuales.</p>'}
         <div class="cart-list">${list.map(card).join('')}</div>`
      : EMPTY[tab]();
  };

  view.querySelectorAll('[data-cart-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      tab = b.dataset.cartTab;
      view.querySelectorAll('[data-cart-tab]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      render();
    }),
  );

  // Tachito: la tarjeta se desliza y se va
  $('#cart-list').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (!del) return;
    const item = del.closest('.cart-item');
    const href = item.dataset.href;
    item.classList.add('is-removing');
    setTimeout(() => {
      removeFromCart(href);
      render();
    }, 260);
    toast('Reserva quitada del carrito');
  });

  render();
}
