import { categories, destinations } from '../js/data.js';
import { destinationCard } from '../components/cards.js';
import { icon } from '../js/icons.js';
import { cartButton, bindCartBadge } from '../js/cart.js';
import { aiButton, bindAssistant } from '../components/assistant.js';

export function init(view, params) {
  view.querySelector('[data-cart-slot]').outerHTML = cartButton();
  bindCartBadge(view);
  const chipsEl = view.querySelector('#chips');
  const resultsEl = view.querySelector('#results');
  const emptyEl = view.querySelector('#empty');
  const input = view.querySelector('#q');

  let active = categories.includes(params.get('cat')) ? params.get('cat') : 'Todos';

  // Si llega desde el botón "Paquetes" de Inicio, la página se titula Paquetes
  if (params.get('de') === 'paquetes') {
    view.querySelector('.page').dataset.title = 'Paquetes';
    view.querySelector('.page-title').textContent = 'Paquetes';
    view.querySelector('.page-header .eyebrow').textContent = 'Vuelo + hotel + traslados, todo en uno desde Lima';
  }

  const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function renderChips() {
    chipsEl.innerHTML = categories
      .map((c) => {
        const on = c === active;
        return `<button type="button" class="chip${on ? ' is-active' : ''}" role="tab" aria-selected="${on}" data-cat="${c}">
          ${on ? icon('check', 'chip__check') : ''}${c}</button>`;
      })
      .join('');
  }

  function renderResults() {
    const q = normalize(input.value.trim());
    const list = destinations.filter(
      (d) =>
        (active === 'Todos' || d.tag === active) &&
        (!q || normalize(`${d.name} ${d.country} ${d.summary}`).includes(q)),
    );
    resultsEl.innerHTML = list.map((d) => destinationCard(d, 'grid')).join('');
    emptyEl.hidden = list.length > 0;
  }

  chipsEl.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-cat]');
    if (!chip) return;
    active = chip.dataset.cat;
    renderChips();
    renderResults();
  });
  input.addEventListener('input', renderResults);

  renderChips();
  renderResults();

  view.querySelector('#float-actions').innerHTML = aiButton('¿Buscas una oferta? Pregúntame');
  bindAssistant(view, { mode: 'offers' });
}
