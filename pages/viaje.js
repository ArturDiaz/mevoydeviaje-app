import { formatPrice } from '../js/data.js';
import { icon } from '../js/icons.js';
import { aiButton, bindAssistant, openAssistant } from '../components/assistant.js';
import { checkinBox, bindCheckin } from '../components/checkin.js';
import { seatBox, bindSeats } from '../components/seats.js';
import { legCard } from '../components/itinerary.js';
import {
  getTrip, upcomingTrips, destOf, tripDates, countdown, BAG_PRICE,
} from '../js/trips.js';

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
        <div><dt>Asientos</dt><dd class="is-nowrap">${t.seats || 'No asignado'}</dd></div>
      </dl>
    </article>

    ${checkinBox(t)}
    ${seatBox(t)}

    <h2 class="section-title">Vuelos</h2>
    ${t.legs.map((l, i) => legCard(t, l, i)).join('')}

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
  bindSeats(view.querySelector('#tv'), t);
  bindCheckin(view.querySelector('#tv'), () => t);
  // "Agregar maleta": el asistente ya arranca con esa pregunta
  view.querySelectorAll('[data-addbag]').forEach((b) =>
    b.addEventListener('click', () => openAssistant(t, 'Quiero agregar una maleta')),
  );
}
