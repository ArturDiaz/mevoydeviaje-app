import { getDestination } from '../js/data.js';
import { mediaStyle, mediaArt } from '../components/cards.js';
import { icon } from '../js/icons.js';
import { cartButton, bindCartBadge } from '../js/cart.js';
import { paintBell } from '../js/alerts.js';
import { isLoggedIn } from '../js/session.js';
import { openLogin } from '../components/login.js';
import { aiButton, bindAssistant } from '../components/assistant.js';
import { fmtTime } from '../js/flights.js';
import { upcomingTrips, destOf, tripDates, countdown, shortDate, stopsText, AIRLINE_WEB, getTrip } from '../js/trips.js';
import { checkinStatus, bindCheckin } from '../components/checkin.js';
import { openBookingSearch } from '../components/booking-search.js';

// Viajes ya hechos: destino (foto y colores salen de js/data.js), cuándo y cuántos días
const PAST = [
  { id: 'cartagena', when: 'Jul 2026', days: 5 },
  { id: 'buenos-aires', when: 'Mar 2026', days: 4 },
  { id: 'madrid', when: 'Oct 2025', days: 7 },
];

const imgVar = (src) => (src ? `style="--img:url('${new URL(src, document.baseURI).href}')"` : '');

// Una fila por tramo: IDA / VUELTA, horas, y "Directo" o "1 escala · PTY"
const legRow = (l, i) => {
  const a = l.segments[0];
  const b = l.segments.at(-1);
  const plus = Math.floor(b.arr / 1440);
  return `
    <div class="trip-leg">
      <div class="trip-leg__top">
        <span class="trip-leg__label">${i === 0 ? 'Ida' : 'Vuelta'}</span>
        <span class="trip-leg__date">${shortDate(l.date)}</span>
      </div>
      <div class="trip-leg__route">
        <span class="trip-pt"><strong>${fmtTime(a.dep)}</strong><small>${a.from}</small></span>
        <span class="trip-line${l.segments.length > 1 ? ' has-stops' : ''}"><em>${stopsText(l)}</em></span>
        <span class="trip-pt trip-pt--end"><strong>${fmtTime(b.arr)}${plus ? `<sup>+${plus}</sup>` : ''}</strong><small>${b.to}</small></span>
      </div>
    </div>`;
};

// Tarjeta del viaje (toda la tarjeta abre el detalle). Si el check-in está abierto, el pie lo ofrece:
// es lo más urgente que el usuario puede hacer con ese viaje.
const tripCard = (t) => {
  const d = destOf(t);
  const ck = checkinStatus(t);
  return `
  <article class="trip-card${ck.open ? ' is-checkin' : ''}" data-href="#/viaje?code=${t.code}" data-code="${t.code}" role="link" tabindex="0" aria-label="Ver viaje a ${t.title}">
    <div class="trip-card__head${d.image ? ' has-img' : ''}" ${imgVar(d.image)}>
      <div>
        <p class="trip-card__status">${icon('check')}Confirmado</p>
        <h2 class="trip-card__title">${t.title}</h2>
        <p class="trip-card__sub">${tripDates(t)} · ${t.pax} pasajero${t.pax > 1 ? 's' : ''}</p>
      </div>
      <span class="pill pill--glass">${countdown(t)}</span>
    </div>
    <div class="trip-card__legs">${t.legs.map(legRow).join('')}</div>
    ${ck.open
      ? `<div class="trip-card__checkin">
          <span><span class="ck-dot"></span><b>Check-in abierto</b><small>Reserva ${t.code}</small></span>
          <button type="button" class="btn btn--block" data-checkin>${icon('external')}Hacer check-in en ${AIRLINE_WEB[t.airline]}</button>
        </div>`
      : `<div class="trip-card__foot">
          <span>Reserva <b>${t.code}</b></span>
          <span class="trip-card__more">Ver detalle${icon('chevron')}</span>
        </div>`}
  </article>`;
};

// Acceso al buscador de reservas (arriba de la lista de próximos)
const searchRow = () => `
  <button type="button" class="bk-row" data-booking>
    <span class="bk-row__icon">${icon('search')}</span>
    <span class="bk-row__text"><strong>Buscar una reserva</strong><span>¿Compraste por web o teléfono? Encuéntrala y haz tu check-in</span></span>
    ${icon('chevron', 'bk-row__chevron')}
  </button>`;

export function init(view) {
  view.querySelector('[data-cart-slot]').outerHTML = cartButton();
  bindCartBadge(view);
  paintBell(view); // punto rojo solo si hay avisos sin leer

  // Invitado: en lugar de los viajes, una invitación a iniciar sesión.
  // Igual puede buscar una reserva hecha sin cuenta (por web o teléfono) con su código.
  if (!isLoggedIn()) {
    view.querySelector('.segmented').hidden = true;
    view.querySelectorAll('[data-panel-id], #float-actions').forEach((el) => (el.hidden = true));
    const guest = view.querySelector('#guest');
    guest.hidden = false;
    guest.innerHTML = `
      <div class="trips-guest__card">
        <span class="trips-guest__icon">${icon('suitcase')}</span>
        <strong>Inicia sesión para ver tus reservas</strong>
        <p>Aquí verás tus próximos viajes, el check-in y los viajes que ya hiciste.</p>
        <button type="button" class="btn btn--block" data-login>Iniciar sesión</button>
      </div>
      ${searchRow()}`;
    guest.addEventListener('click', (e) => {
      if (e.target.closest('[data-login]')) openLogin({ reason: 'Inicia sesión para ver tus viajes y reservas.', onDone: (ok) => ok && location.reload() });
      if (e.target.closest('[data-booking]')) openBookingSearch();
    });
    return;
  }
  const upcoming = view.querySelector('#upcoming');
  const renderUpcoming = () => (upcoming.innerHTML = searchRow() + upcomingTrips.map(tripCard).join(''));
  renderUpcoming();

  bindCheckin(upcoming, (btn) => getTrip(btn.closest('[data-code]').dataset.code));
  upcoming.addEventListener('click', (e) => {
    if (e.target.closest('[data-booking]')) return openBookingSearch({ onAdded: renderUpcoming });
    const card = e.target.closest('[data-href]');
    if (card) location.hash = card.dataset.href;
  });
  upcoming.addEventListener('keydown', (e) => {
    const card = e.target.closest('[data-href]');
    if (card && e.key === 'Enter') location.hash = card.dataset.href;
  });

  view.querySelector('#past').innerHTML = PAST.map((t) => {
    const d = getDestination(t.id);
    return `
    <a class="list-card" href="#/destino?id=${d.id}">
      <span class="list-card__media media${d.image ? ' has-img' : ''}" ${mediaStyle(d)}>${mediaArt(d)}</span>
      <span class="list-card__body">
        <strong>${d.name}</strong>
        <span class="muted with-icon">${icon('calendar')}${t.when} · ${t.days} días</span>
      </span>
      ${icon('chevron', 'list-card__chevron')}
    </a>`;
  }).join('');

  // Asistente con IA: con varias reservas pregunta por cuál viaje cuando hace falta
  view.querySelector('#float-actions').insertAdjacentHTML('afterbegin', aiButton());
  bindAssistant(view);

  const tabs = view.querySelectorAll('.segmented [data-panel]');
  tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      view.querySelectorAll('[data-panel-id]').forEach((panel) => {
        panel.hidden = panel.dataset.panelId !== tab.dataset.panel;
      });
    }),
  );
}
