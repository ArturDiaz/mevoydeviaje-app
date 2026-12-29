/**
 * Asientos: no se eligen en la app. Después de pagar, el pasajero lo elige en la web de la aerolínea
 * o se lo pide a un asesor por el chat. Aquí vive ese mensaje para que diga lo mismo en todo el flujo.
 *
 *   seatNote(fare, airline, { paid }) → { title, text } para el resumen del checkout y la confirmación
 *   seatBox(t)                        → bloque del detalle del viaje cuando el asiento no está asignado
 *   bindSeats(root, t)                → enlaza sus dos botones
 * En el mockup NO se abre la web: solo se avisa.
 */
import { icon } from '../js/icons.js';
import { AIRLINE_WEB } from '../js/trips.js';
import { openAssistant } from './assistant.js';
import { exitSheet } from './checkin.js';

export function seatNote(fare, airline, { paid = false } = {}) {
  if (!fare.seat) return { title: 'Se asigna en el check-in', text: 'Para elegirlo, escoge la tarifa Light o una superior' };
  return {
    title: paid ? 'No asignado' : 'Lo eliges después de pagar',
    text: `En ${AIRLINE_WEB[airline] || 'la web de la aerolínea'} o con un asesor`,
  };
}

export function seatBox(t) {
  if (t.seats) return '';
  return `
    <div class="ck-box">
      <div class="ck-box__text seat-box__text">
        ${icon('seat')}
        <div><strong>${t.pax > 1 ? 'Asientos no asignados' : 'Asiento no asignado'}</strong>
        <span>Elígelo en la web o con un asesor.</span></div>
      </div>
      <div class="seat-box__actions">
        <button type="button" class="btn" data-seat-web>${AIRLINE_WEB[t.airline]}${icon('external')}</button>
        <button type="button" class="btn" data-seat-chat>${icon('headset')}Ir al chat</button>
      </div>
    </div>`;
}

export function bindSeats(root, t) {
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-seat-web]')) exitSheet(t, `Los asientos se eligen en la web de <b>${t.airlineName}</b>. Te llevaremos a <b>${AIRLINE_WEB[t.airline]}</b>.`);
    if (e.target.closest('[data-seat-chat]')) openAssistant(t, 'Quiero elegir mi asiento');
  });
}
