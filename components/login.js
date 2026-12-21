/**
 * login.js — Modal de inicio de sesión (simulado, no se envía nada).
 *
 *   openLogin({ reason, onDone, onCancel })
 *     reason: texto de por qué conviene iniciar sesión (p. ej. antes de pagar)
 *     onDone(loggedIn): se llama al iniciar sesión (true) o al seguir como invitado (false)
 *     onCancel(): se cerró el modal sin elegir (X o deslizar): se queda donde estaba
 *
 * Opciones: Continuar con Google, con correo, o "Continuar como invitado" (es opcional).
 */
import { openSheet, toast } from './sheet.js';
import { icon } from '../js/icons.js';
import { user } from '../js/data.js';
import { setLoggedIn } from '../js/session.js';

// Logo "G" de Google para el botón de acceso (como lo indican sus pautas de marca)
const GOOGLE_G = `<svg class="lg-google__g" viewBox="0 0 48 48" aria-hidden="true">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
</svg>`;

export function openLogin({ reason = '', onDone, onCancel } = {}) {
  let finished = false;
  const finish = (sheet, loggedIn) => {
    finished = true;
    sheet.close();
    onDone?.(loggedIn);
  };
  openSheet({
    title: 'Inicia sesión',
    body: `
      <div class="lg">
        <p class="lg__intro">${reason || 'Guarda tus datos y viajes en un solo lugar.'}</p>
        <ul class="lg__perks">
          <li>${icon('star')}Suma puntos con esta compra</li>
          <li>${icon('user')}Tus datos de pasajero ya completos</li>
          <li>${icon('suitcase')}Tu viaje aparece en Mis viajes</li>
        </ul>
        <button type="button" class="btn btn--block lg-google" data-google>${GOOGLE_G}Continuar con Google</button>
        <div class="lg__or"><span>o con tu correo</span></div>
        <!-- Mismo campo que el checkout (etiqueta arriba, texto abajo, borde redondeado) -->
        <div class="co-f lg__field" data-f="lg-email">
          <label class="field field--input co-field">
            <span class="field__text">
              <span class="field__label">Correo electrónico</span>
              <span class="co-field__row"><input type="email" name="lg-email" inputmode="email" autocomplete="email" placeholder="tucorreo@ejemplo.com" /></span>
            </span>
          </label>
          <small class="co-msg"></small>
        </div>
        <button type="button" class="btn btn--block" data-email>Continuar con correo</button>
        <button type="button" class="lg__guest" data-guest>Continuar como invitado${icon('chevron')}</button>
        <p class="lg__note">Es opcional: puedes comprar sin cuenta. Es una simulación, no se envía nada.</p>
      </div>`,
    onClose: () => {
      // Cerrar el modal (X o deslizar) = no decidir todavía
      if (!finished) onCancel?.();
      finished = true;
    },
    onMount: (el, sheet) => {
      const login = (btn, label) => {
        btn.classList.add('is-loading');
        btn.disabled = true;
        setTimeout(() => {
          setLoggedIn(true);
          toast(`¡Hola, ${user.firstName}! Sesión iniciada${label}`);
          finish(sheet, true);
        }, 900);
      };
      el.querySelector('[data-google]').addEventListener('click', (e) => login(e.currentTarget, ' con Google'));
      el.querySelector('[data-email]').addEventListener('click', (e) => {
        const input = el.querySelector('[name="lg-email"]');
        if (!/^\S+@\S+\.\S+$/.test(input.value.trim())) {
          const f = input.closest('.co-f');
          f.classList.add('is-error');
          f.querySelector('.co-msg').textContent = 'Escribe un correo válido, por ejemplo nombre@correo.com';
          input.focus();
          return;
        }
        login(e.currentTarget, '');
      });
      // Al escribir se quita el error
      el.querySelector('[name="lg-email"]').addEventListener('input', (ev) => {
        const f = ev.target.closest('.co-f');
        f.classList.remove('is-error');
        f.querySelector('.co-msg').textContent = '';
      });
      el.querySelector('[data-guest]').addEventListener('click', () => finish(sheet, false));
    },
  });
}
