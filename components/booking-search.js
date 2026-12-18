/**
 * Buscador de reservas: código de reserva (MVD-… o el de la aerolínea) + apellido.
 * Sirve para reservas hechas por web o por teléfono que aún no están en Mis viajes:
 * se encuentran, se ven, se agregan a la lista y, si el check-in está abierto, se hace desde aquí.
 *
 *   openBookingSearch({ onAdded })   → onAdded() se llama al agregar una reserva a Mis viajes
 */
import { icon } from '../js/icons.js';
import { openSheet } from './sheet.js';
import { openCheckin, checkinStatus } from './checkin.js';
import { findBooking, addTrip, isListed, destOf, tripDates, city } from '../js/trips.js';

export function openBookingSearch({ onAdded } = {}) {
  openSheet({
    title: 'Buscar una reserva',
    body: `
      <form class="bk" data-form novalidate>
        <p class="bk__lead">¿Compraste por la web o por teléfono? Encuentra tu reserva para verla y hacer el check-in.</p>
        <label class="field field--input bk__field">
          <span class="field__text"><span class="field__label">Código de reserva</span><input name="code" autocomplete="off" autocapitalize="characters" placeholder="MVD-48291 o código de la aerolínea" /></span>
        </label>
        <label class="field field--input bk__field">
          <span class="field__text"><span class="field__label">Apellido del pasajero</span><input name="last" autocomplete="family-name" placeholder="Como figura en el boleto" /></span>
        </label>
        <p class="bk__error" data-error hidden>${icon('info')}No encontramos una reserva con esos datos. Revisa el código y el apellido.</p>
        <button type="submit" class="btn btn--block btn--lg" data-submit>${icon('search')}Buscar reserva</button>
        <p class="bk__hint">El código está en el correo de confirmación. Ejemplo para el mockup: <b>MVD-52904</b> · <b>Diaz</b></p>
      </form>
      <div class="bk-result" data-result hidden></div>`,
    onMount(el, api) {
      const form = el.querySelector('[data-form]');
      const result = el.querySelector('[data-result]');
      const btn = form.querySelector('[data-submit]');
      const error = form.querySelector('[data-error]');

      const show = (t) => {
        const d = destOf(t);
        const img = d.image ? `style="--img:url('${new URL(d.image, document.baseURI).href}')"` : '';
        const listed = isListed(t.code);
        const ck = checkinStatus(t);
        const a = t.legs[0].segments[0];
        const b = t.legs[0].segments.at(-1);
        result.innerHTML = `
          <p class="bk-result__found">${icon('check')}Encontramos tu reserva</p>
          <article class="bk-card">
            <span class="bk-card__img${d.image ? ' has-img' : ''}" ${img}></span>
            <div class="bk-card__body">
              <strong>${t.title}</strong>
              <span>${city(a.from)} → ${city(b.to)} · ${tripDates(t)}</span>
              <span>${t.airlineName} · ${t.pax} pasajero${t.pax > 1 ? 's' : ''}</span>
            </div>
          </article>
          <dl class="bk-codes">
            <div><dt>Reserva</dt><dd>${t.code}</dd></div>
            <div><dt>Código ${t.airlineName}</dt><dd>${t.pnr}</dd></div>
            <div><dt>Check-in</dt><dd class="${ck.open ? 'is-open' : ''}">${ck.open ? 'Abierto' : ck.text.replace('Check-in ', '')}</dd></div>
          </dl>
          <div class="bk-actions">
            ${ck.open ? `<button type="button" class="btn btn--block btn--lg" data-go-checkin>${icon('external')}Hacer check-in</button>` : ''}
            ${listed
              ? `<a class="btn btn--block bk-secondary" href="#/viaje?code=${t.code}">Ver viaje${icon('chevron')}</a>`
              : `<button type="button" class="btn btn--block ${ck.open ? 'bk-secondary' : 'btn--lg'}" data-add>${icon('plus')}Agregar a Mis viajes</button>`}
            <button type="button" class="bk-again" data-again>Buscar otra reserva</button>
          </div>`;
        form.hidden = true;
        result.hidden = false;

        result.querySelector('[data-go-checkin]')?.addEventListener('click', () => openCheckin(t));
        result.querySelector('[data-add]')?.addEventListener('click', (e) => {
          addTrip(t);
          onAdded?.();
          e.currentTarget.outerHTML = `<a class="btn btn--block bk-secondary" href="#/viaje?code=${t.code}">${icon('check')}Agregado · Ver viaje</a>`;
        });
        result.querySelector('[data-again]').addEventListener('click', () => {
          result.hidden = true;
          form.hidden = false;
          form.reset();
          form.elements.code.focus();
        });
      };

      form.addEventListener('input', () => (error.hidden = true));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = form.elements.code.value;
        const last = form.elements.last.value;
        btn.disabled = true;
        btn.innerHTML = '<span class="bk-spin"></span>Buscando…';
        setTimeout(() => {
          btn.disabled = false;
          btn.innerHTML = `${icon('search')}Buscar reserva`;
          const t = findBooking(code, last);
          if (t) show(t);
          else error.hidden = false;
          api.body.scrollTop = 0;
        }, 900);
      });
    },
  });
}
