/**
 * Check-in online: se hace en la web de la aerolínea. Antes de salir de la app se avisa al usuario
 * y se le dan los datos que le van a pedir (código de la aerolínea y apellido).
 * En el mockup NO se abre la web: "Continuar" solo muestra un aviso de simulación.
 *
 *   checkinBox(t)           → bloque para el detalle del viaje (estado + botón)
 *   openCheckin(t)          → hoja "Vas a salir de la app"
 */
import { icon } from '../js/icons.js';
import { fmtTime } from '../js/flights.js';
import { openSheet, toast } from './sheet.js';
import { AIRLINE_WEB, checkin, city, shortDate } from '../js/trips.js';

const logo = (code) => `
  <span class="airline-badge">
    <img src="${new URL(`img/logos/${code}.png`, document.baseURI).href}" alt="" width="55" height="55" onerror="this.replaceWith(document.createTextNode('${code}'))" />
  </span>`;

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const when = (d) => `${shortDate(keyOf(d))} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Texto corto del estado del check-in (para tarjetas y detalle) */
export function checkinStatus(t) {
  const c = checkin(t);
  if (c.open) return { open: true, text: 'Check-in abierto' };
  if (c.closed) return { open: false, text: 'Check-in cerrado' };
  return { open: false, text: `Check-in desde el ${when(c.opens)}` };
}

export function checkinBox(t) {
  const c = checkin(t);
  const s = t.legs[0].segments[0];
  const web = AIRLINE_WEB[t.airline];
  if (c.open)
    return `
    <div class="ck-box is-open">
      <div class="ck-box__text">
        <span class="ck-dot"></span>
        <div><strong>El check-in está abierto</strong><span>Vuelo ${s.flight} · ${city(s.from)} → ${city(s.to)} · ${fmtTime(s.dep)}</span></div>
      </div>
      <button type="button" class="btn btn--block" data-checkin>${icon('external')}Hacer check-in en ${web}</button>
    </div>`;
  return `
    <div class="ck-box">
      <div class="ck-box__text">
        ${icon('clock')}
        <div><strong>${c.closed ? 'El check-in ya cerró' : `Check-in online desde el ${when(c.opens)}`}</strong>
        <span>${c.closed ? 'Acércate al counter de la aerolínea.' : `Abre 48 horas antes, en ${web}. Te avisaremos.`}</span></div>
      </div>
      ${c.closed ? '' : `<button type="button" class="btn btn--block ck-remind" data-remind>${icon('bell')}Recordarme</button>`}
    </div>`;
}

export function openCheckin(t) {
  const s = t.legs[0].segments[0];
  exitSheet(t, `El check-in se hace en la web de <b>${t.airlineName}</b>. Te llevaremos a <b>${AIRLINE_WEB[t.airline]}</b> para tu vuelo <b>${s.flight}</b>, ${city(s.from)} → ${city(s.to)}, ${shortDate(t.legs[0].date)}.`);
}

/** Aviso "Vas a salir de la app" con los datos que pide la aerolínea (check-in y asientos) */
export function exitSheet(t, text) {
  const web = AIRLINE_WEB[t.airline];
  const last = t.passengers[0].name.split(' ').slice(1).join(' ').toUpperCase();
  openSheet({
    title: 'Vas a salir de la app',
    body: `
      <div class="ck-exit">
        <div class="ck-exit__route">
          <span class="ck-exit__app">${icon('plane')}</span>
          <span class="ck-exit__arrow">${icon('chevron')}${icon('chevron')}</span>
          ${logo(t.airline)}
        </div>
        <p>${text}</p>
        <div class="ck-data">
          <span class="ck-data__title">Ten a mano estos datos</span>
          <div class="ck-data__row">
            <span>Código de reserva de ${t.airlineName}</span>
            <button type="button" class="ck-copy" data-copy="${t.pnr}"><b>${t.pnr}</b>${icon('copy')}</button>
          </div>
          <div class="ck-data__row">
            <span>Apellido</span>
            <b>${last}</b>
          </div>
        </div>
        <p class="ck-exit__note">${icon('info')}No usamos el código ${t.code} en la web de la aerolínea: usa el de arriba. Cuando termines, vuelve a la app: tu viaje sigue aquí.</p>
      </div>`,
    footer: `
      <button type="button" class="btn btn--block btn--lg" data-go>Continuar a ${web}${icon('external')}</button>
      <button type="button" class="btn btn--block ck-stay" data-sheet-close>Quedarme en la app</button>`,
    onMount(el, api) {
      el.addEventListener('click', async (e) => {
        const copy = e.target.closest('[data-copy]');
        if (copy) {
          try {
            await navigator.clipboard.writeText(copy.dataset.copy);
          } catch {
            /* sin permiso: igual se avisa */
          }
          toast(`Código ${copy.dataset.copy} copiado`);
        }
        if (e.target.closest('[data-go]')) {
          // Mockup: no se sale de la app
          api.close();
          toast(`Simulación: aquí se abriría ${web} en el navegador`);
        }
      });
    },
  });
}

/** Enlaza los botones de check-in / recordatorio dentro de un contenedor */
export function bindCheckin(root, getTripFor) {
  root.addEventListener('click', (e) => {
    const go = e.target.closest('[data-checkin]');
    const remind = e.target.closest('[data-remind]');
    if (!go && !remind) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // que no abra también el detalle de la tarjeta
    const t = getTripFor(go || remind);
    if (go) openCheckin(t);
    if (remind) {
      remind.disabled = true;
      remind.innerHTML = `${icon('check')}Te avisaremos`;
      toast('Te enviaremos una notificación cuando abra el check-in');
    }
  });
}
