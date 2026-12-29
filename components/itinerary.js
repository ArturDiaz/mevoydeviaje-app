/** Tramo de vuelo con su línea de tiempo: lo usan Mi viaje y el detalle de un paquete. */
import { icon } from '../js/icons.js';
import { fmtTime, fmtDuration, findAirport } from '../js/flights.js';
import { shortDate, city, legStops, legDuration, segDuration, layovers } from '../js/trips.js';

const logo = (code) => `
  <span class="airline-badge">
    <img src="${new URL(`img/logos/${code}.png`, document.baseURI).href}" alt="" width="55" height="55" onerror="this.replaceWith(document.createTextNode('${code}'))" />
  </span>`;
const day = (m) => (Math.floor(m / 1440) ? `<sup>+${Math.floor(m / 1440)}</sup>` : '');

// Un tramo: resumen (ruta, fecha, escalas, duración total) y la línea de tiempo vuelo a vuelo.
// Entre dos vuelos va la escala: dónde, cuánto se espera y que hay cambio de avión.
// t: { airline, airlineName }. Sin l.date (paquetes) solo dice "Ida" / "Vuelta".
export function legCard(t, l, i) {
  const a = l.segments[0];
  const b = l.segments.at(-1);
  const stops = legStops(l);
  const lays = layovers(l);
  return `
  <section class="itin tv-leg">
    <header class="tv-leg__head">
      ${logo(t.airline)}
      <div class="itin__head">
        <span class="itin__label">${i === 0 ? 'Ida' : 'Vuelta'}${l.date ? ` · ${shortDate(l.date)}` : ''}</span>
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
            <span>${s.aircraft} · ${fmtDuration(segDuration(s))}</span>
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
