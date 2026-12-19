import { formatPrice } from '../js/data.js';
import { icon } from '../js/icons.js';
import { aiButton, bindAssistant, openAssistant } from '../components/assistant.js';
import { checkinBox, bindCheckin } from '../components/checkin.js';
import { fmtTime, fmtDuration, findAirport } from '../js/flights.js';
import {
  getTrip, upcomingTrips, destOf, tripDates, countdown, shortDate, city,
  legStops, legDuration, layovers, BAG_PRICE,
} from '../js/trips.js';

const logo = (code) => `
  <span class="airline-badge">
    <img src="${new URL(`img/logos/${code}.png`, document.baseURI).href}" alt="" width="55" height="55" onerror="this.replaceWith(document.createTextNode('${code}'))" />
  </span>`;
const day = (m) => (Math.floor(m / 1440) ? `<sup>+${Math.floor(m / 1440)}</sup>` : '');

// Un tramo: resumen (ruta, fecha, escalas, duración total) y la línea de tiempo vuelo a vuelo.
// Entre dos vuelos va la escala: dónde, cuánto se espera y que hay cambio de avión.
function leg(t, l, i) {
  const a = l.segments[0];
  const b = l.segments.at(-1);
  const stops = legStops(l);
  const lays = layovers(l);
  return `
  <section class="itin tv-leg">
    <header class="tv-leg__head">
      ${logo(t.airline)}
      <div class="itin__head">
        <span class="itin__label">${i === 0 ? 'Ida' : 'Vuelta'} · ${shortDate(l.date)}</span>
        <strong>${city(a.from)} → ${city(b.to)}</strong>
        <span>${stops ? `${stops} escala${stops > 1 ? 's' : ''}` : 'Directo'} · ${fmtDuration(legDuration(l))} en total</span>
      </div>
    </header>
    <ol class="itin__steps">
      ${l.segments
        .map((s, k) => {
          const from = findAirport(s.from);
          const to = findAirport(s.to);
          const lay = lays[k];
          return `
          <li class="itin__stop">
            <strong>${fmtTime(s.dep)}${day(s.dep)}</strong>
            <div><b>${from.city} (${s.from})</b><span>${from.name}</span></div>
          </li>
          <li class="itin__flight">
            <span>${t.airlineName} · ${s.flight}</span>
            <span>${s.aircraft} · ${fmtDuration(s.arr - s.dep)}</span>
          </li>
          <li class="itin__stop">
            <strong>${fmtTime(s.arr)}${day(s.arr)}</strong>
            <div><b>${to.city} (${s.to})</b><span>${to.name}</span></div>
          </li>
          ${lay ? `
          <li class="itin__layover tv-lay">
            ${icon('clock')}
            <span><b>Escala en ${city(lay.at)} · ${fmtDuration(lay.minutes)}</b>
            <small>Cambias de avión · tu equipaje sigue hasta ${city(b.to)}</small></span>
          </li>` : ''}`;
        })
        .join('')}
    </ol>
  </section>`;
}

// Equipaje de cada pasajero (vale para todos los tramos): qué está incluido en la tarifa,
// qué maletas se compraron aparte y qué falta (con botón para agregar).
function bags(t) {
  const n = t.legs.length;
  const row = (ic, label, state, cls) => `
    <li class="tv-bag">
      <span class="tv-bag__icon">${icon(ic)}</span>
      <span class="tv-bag__label">${label}</span>
      <span class="tv-bag__state ${cls}">${state}</span>
    </li>`;
  return t.passengers
    .map((p) => {
      const total = p.checked + p.bought;
      return `
    <section class="tv-pax">
      <header class="tv-pax__head">
        <strong>${p.name}</strong>
        <span>${n > 1 ? 'Ida y vuelta' : 'Solo ida'}</span>
      </header>
      <ul class="tv-bags">
        ${row('backpack', 'Artículo personal<small>Bajo el asiento</small>', 'Incluido', 'is-in')}
        ${row('carryon', 'Equipaje de mano<small>Hasta 10 kg</small>', p.carry ? 'Incluido' : 'No incluido', p.carry ? 'is-in' : 'is-out')}
        ${p.checked ? row('luggage', `Maleta de 23 kg${p.checked > 1 ? ` × ${p.checked}` : ''}<small>En tu tarifa</small>`, 'Incluida', 'is-in') : ''}
        ${p.bought ? row('luggage', `Maleta de 23 kg${p.bought > 1 ? ` × ${p.bought}` : ''}<small>${formatPrice(BAG_PRICE * n * p.bought)} · ${n} tramo${n > 1 ? 's' : ''}</small>`, 'Comprada', 'is-bought') : ''}
        ${total ? '' : row('luggage', 'Maleta de 23 kg<small>No incluida en tu tarifa</small>', `<button type="button" class="tv-add" data-addbag>${icon('plus')}Agregar</button>`, '')}
      </ul>
    </section>`;
    })
    .join('');
}

export function init(view, params) {
  const t = getTrip(params.get('code')) || upcomingTrips[0];
  const d = destOf(t);
  view.querySelector('#tv-title').textContent = t.title;
  document.title = `${t.title} · Mockup`;

  const img = d.image ? `style="--img:url('${new URL(d.image, document.baseURI).href}')"` : '';
  view.querySelector('#tv').innerHTML = `
    <article class="ticket tv-ticket">
      <div class="ticket__head${d.image ? ' has-img' : ''}" ${img}>
        <div>
          <p class="ticket__eyebrow">Confirmado</p>
          <h2 class="ticket__title">${t.title}</h2>
          <p class="ticket__sub">${tripDates(t)} · ${t.pax} pasajero${t.pax > 1 ? 's' : ''}</p>
        </div>
        <span class="pill pill--glass">${countdown(t)}</span>
      </div>
      <dl class="ticket__meta">
        <div><dt>Reserva</dt><dd>${t.code}</dd></div>
        <div><dt>Código ${t.airlineName}</dt><dd>${t.pnr}</dd></div>
        <div><dt>Asientos</dt><dd>${t.seats}</dd></div>
      </dl>
    </article>

    ${checkinBox(t)}

    <h2 class="section-title">Vuelos</h2>
    ${t.legs.map((l, i) => leg(t, l, i)).join('')}

    <h2 class="section-title">Equipaje</h2>
    <div class="tv-bagsbox">${bags(t)}</div>

    <h2 class="section-title">En destino</h2>
    <ol class="timeline">
      ${t.plan
        .map((p) => `
        <li>
          <span class="timeline__dot">${icon(p.icon)}</span>
          <div><strong>${p.title}</strong><p class="muted">${p.when}</p></div>
        </li>`)
        .join('')}
    </ol>`;

  view.querySelector('#float-actions').innerHTML = aiButton();
  bindAssistant(view, { trip: t });
  bindCheckin(view.querySelector('#tv'), () => t);
  // "Agregar maleta": el asistente ya arranca con esa pregunta
  view.querySelectorAll('[data-addbag]').forEach((b) =>
    b.addEventListener('click', () => openAssistant(t, 'Quiero agregar una maleta')),
  );
}
