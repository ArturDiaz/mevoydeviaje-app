import { user, currency, currencyIsAuto, setCurrency, detectCountry, CURRENCIES } from '../js/data.js';
import { openSheet } from '../components/sheet.js';
import { icon } from '../js/icons.js';
import { openAssistant } from '../components/assistant.js';
import { points, levelOf, fmtPts } from '../js/loyalty.js';
import { alerts } from '../js/alerts.js';
import { memberCard } from './puntos.js';

export function init(view) {
  const set = (id, value) => (view.querySelector(id).textContent = value);
  set('#p-initials', user.initials);
  set('#p-name', user.name);
  set('#p-email', user.email);
  // Nivel y saldo salen del programa de puntos (cambian al comprar o canjear)
  set('#p-level', levelOf().level.name);
  set('#p-trips', user.stats.trips);
  set('#p-countries', user.stats.countries);
  set('#p-points', fmtPts(points().balance));
  view.querySelector('#p-card').innerHTML = memberCard({ compact: true });
  const on = alerts().filter((a) => a.on).length;
  set('#p-alerts', on ? `${on} activas` : '');

  // Moneda: automática según la ubicación (Perú → soles; otro país → dólares) o elegida a mano
  set('#p-currency', `Español · ${currency()}`);
  view.querySelector('[data-currency]').addEventListener('click', (e) => {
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
          ${opt('PEN', 'Soles (S/)', `Ej.: US$ 100 se ve como S/ 375`, !auto && currency() === 'PEN')}
          ${opt('USD', 'Dólares (US$)', 'Precios en dólares americanos', !auto && currency() === 'USD')}
          <p class="cur-note">${icon('info')}Tipo de cambio referencial: S/ 3.75 por US$ 1. Se cobra en la moneda que ves al pagar.</p>
          <p class="cur-lang">${icon('globe')}Idioma: Español</p>
        </div>`,
      onMount(el) {
        el.addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-cur]');
          if (b) setCurrency(b.dataset.cur);
        });
      },
    });
  });

  // El asistente con IA también responde desde el perfil (sin un viaje elegido: pregunta cuál)
  view.querySelector('[data-assistant]').addEventListener('click', (e) => {
    e.preventDefault();
    openAssistant();
  });
}
