/**
 * Hojas legales del Perfil (simuladas):
 *   openClaimsBook()     → Libro de Reclamaciones: se registra en la web; aquí se explica cómo
 *   openDeleteAccount()  → eliminar la cuenta: qué se borra, qué se conserva y confirmación
 */
import { openSheet, toast } from './sheet.js';
import { icon } from '../js/icons.js';
import { points } from '../js/loyalty.js';
import { upcomingTrips } from '../js/trips.js';
import { setLoggedIn } from '../js/session.js';

export function openClaimsBook() {
  openSheet({
    title: 'Libro de Reclamaciones',
    body: `
      <div class="lg">
        <p>Tu reclamo o queja se registra en nuestra web, <b>mevoydeviaje.com</b>. Es gratis y no necesitas una cuenta.</p>
        <ol class="lg-steps">
          <li>Entra a <b>mevoydeviaje.com</b> y baja hasta el final de la página.</li>
          <li>Toca el logo del <b>Libro de Reclamaciones</b>.</li>
          <li>Completa el formulario con tus datos y tu código de reserva (lo ves en Mis viajes).</li>
        </ol>
        <dl class="lg-list">
          <div><dt>Reclamo</dt><dd>No estás conforme con el servicio que compraste.</dd></div>
          <div><dt>Queja</dt><dd>Tu malestar es por la atención que recibiste.</dd></div>
        </dl>
        <p class="lg-note">${icon('clock')}Te respondemos en un máximo de 15 días hábiles.</p>
      </div>`,
    footer: `
      <button type="button" class="btn btn--block btn--lg" data-go>Ir a la web${icon('external')}</button>
      <button type="button" class="btn btn--block ck-stay" data-sheet-close>Quedarme en la app</button>`,
    onMount(el, sheet) {
      // En el mockup NO se sale de la app: solo se avisa
      el.querySelector('[data-go]').addEventListener('click', () => {
        sheet.close();
        toast('Simulación: aquí se abriría mevoydeviaje.com', { type: 'info' });
      });
    },
  });
}

export function openDeleteAccount() {
  const n = upcomingTrips.length;
  const row = (title, text) => `<div><dt>${title}</dt><dd>${text}</dd></div>`;
  openSheet({
    title: 'Eliminar mi cuenta',
    body: `
      <div class="lg">
        <p>Se borra para siempre y no se puede recuperar.</p>
        <h3>Lo que pierdes</h3>
        <dl class="lg-list">
          ${row('Tus puntos', `${points().balance.toLocaleString('en-US')} puntos y tu nivel de viajero`)}
          ${row('Tus datos', 'Datos personales, pasajeros frecuentes y métodos de pago')}
          ${row('Tus alertas', 'Alertas de precio y notificaciones')}
        </dl>
        <h3>Lo que se mantiene</h3>
        <dl class="lg-list">
          ${n ? row(`Tus ${n} próximos viajes`, 'Siguen confirmados. Los encuentras con el código de reserva, en Buscar reserva') : ''}
          ${row('Tus comprobantes', 'Boletas y facturas, por el plazo que exige la ley')}
        </dl>
        <label class="lg-check"><input type="checkbox" data-ok /><span>Entiendo que perderé mis puntos y mis datos</span></label>
      </div>`,
    footer: `
      <button type="button" class="btn btn--block btn--lg btn--danger" data-delete disabled>Eliminar mi cuenta</button>
      <button type="button" class="btn btn--block ck-stay" data-sheet-close>Conservar mi cuenta</button>`,
    onMount(el, sheet) {
      const del = el.querySelector('[data-delete]');
      el.querySelector('[data-ok]').addEventListener('change', (e) => (del.disabled = !e.target.checked));
      // Simulado: solo se cierra la sesión; los datos de ejemplo no se tocan
      del.addEventListener('click', () => {
        sheet.close();
        setLoggedIn(false);
        location.hash = '#/inicio';
        toast('Tu cuenta fue eliminada (simulación)');
      });
    },
  });
}
