import { user, currency, currencyIsAuto, setCurrency, detectCountry, CURRENCIES } from '../js/data.js';
import { openSheet } from '../components/sheet.js';
import { icon } from '../js/icons.js';
import { openAssistant } from '../components/assistant.js';
import { alerts } from '../js/alerts.js';
import { memberCard } from './puntos.js';
import { upcomingTrips } from '../js/trips.js';
import { isLoggedIn, setLoggedIn } from '../js/session.js';
import { openLogin } from '../components/login.js';
import { toast } from '../components/sheet.js';
import { openCallCenter } from '../components/callcenter.js';
import { openClaimsBook, openDeleteAccount } from '../components/legal.js';

export function init(view) {
  const set = (id, value) => (view.querySelector(id).textContent = value);

  // Sesión: con cuenta se ven los datos del usuario (js/data.js → user); como invitado, la invitación
  const paintSession = () => {
    const on = isLoggedIn();
    view.querySelectorAll('[data-auth]').forEach((el) => (el.hidden = !on));
    view.querySelectorAll('[data-guest]').forEach((el) => (el.hidden = on));
    view.querySelector('.profile__login').hidden = on;
    const avatar = view.querySelector('#p-initials');
    avatar.classList.toggle('is-guest', !on);
    if (on) avatar.textContent = user.initials;
    else avatar.innerHTML = icon('user');
    set('#p-name', on ? user.name : 'Hola, viajero');
    set('#p-email', on ? user.email : 'Estás navegando como invitado');
  };
  paintSession();
  view.querySelector('.page').addEventListener('click', (e) => {
    if (e.target.closest('[data-login]')) openLogin({ onDone: (ok) => ok && paintSession() });
    if (e.target.closest('[data-delete-account]')) openDeleteAccount();
    if (e.target.closest('[data-claims]')) {
      e.preventDefault();
      openClaimsBook();
    }
    if (e.target.closest('[data-logout]')) {
      // Al cerrar sesión se vuelve al inicio (como invitado)
      setLoggedIn(false);
      location.hash = '#/inicio';
      toast('Cerraste sesión');
    }
  });
  set('#p-trips', user.stats.trips);
  set('#p-countries', user.stats.countries);
  set('#p-next', upcomingTrips.length); // viajes por venir (abre Mis viajes)
  view.querySelector('#p-card').innerHTML = memberCard({ compact: true });
  const on = alerts().filter((a) => a.on).length;
  set('#p-alerts', on ? `${on} activas` : '');

  // Moneda: automática según la ubicación (Perú → soles; otro país → dólares) o elegida a mano
  // Con sesión está en Cuenta; como invitado, en Preferencias
  const cur = CURRENCIES[currency()];
  view.querySelectorAll('[data-currency-value]').forEach((el) => (el.textContent = `${cur.name} (${cur.symbol})`));
  const openCurrency = (e) => {
    e.preventDefault();
    const peru = detectCountry() === 'PE';
    const auto = currencyIsAuto();
    const opt = (id, title, sub, on) => `
      <button type="button" class="cur-opt${on ? ' is-on' : ''}" data-cur="${id}">
        <span class="cur-opt__sym">${id === 'auto' ? icon('pin') : CURRENCIES[id].symbol}</span>
        <span class="cur-opt__text"><strong>${title}</strong><small>${sub}</small></span>
        ${on ? icon('check') : ''}
      </button>`;
    openSheet({
      title: 'Moneda',
      body: `
        <div class="cur">
          ${opt('auto', 'Automática', `Según tu ubicación: ${peru ? 'Perú → soles (S/)' : 'fuera de Perú → dólares (US$)'}`, auto)}
          ${opt('PEN', 'Soles (S/)', 'Precios en soles peruanos', !auto && currency() === 'PEN')}
          ${opt('USD', 'Dólares (US$)', 'Precios en dólares americanos', !auto && currency() === 'USD')}
          <p class="cur-note">${icon('info')}Se cobra en la moneda que ves al pagar.</p>
          <p class="cur-lang">${icon('globe')}Idioma: Español</p>
        </div>`,
      onMount(el) {
        el.addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-cur]');
          if (b) setCurrency(b.dataset.cur);
        });
      },
    });
  };
  view.querySelectorAll('[data-currency]').forEach((el) => el.addEventListener('click', openCurrency));

  // Call center: horario y canales (simulado: no se hace la llamada)
  view.querySelector('[data-callcenter]').addEventListener('click', (e) => {
    e.preventDefault();
    openCallCenter();
  });

  // El asistente con IA también responde desde el perfil (sin un viaje elegido: pregunta cuál)
  view.querySelector('[data-assistant]').addEventListener('click', (e) => {
    e.preventDefault();
    openAssistant();
  });
}
