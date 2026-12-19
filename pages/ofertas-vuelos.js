import { formatPrice } from '../js/data.js';
import { offersByType } from '../js/offers.js';
import { flightCard } from '../components/cards.js';
import { icon } from '../js/icons.js';

export function init(view, params) {
  let type = params.get('tipo') === 'nacional' ? 'nacional' : 'internacional';
  let sort = 'price';

  const list = view.querySelector('#fo-list');
  const count = view.querySelector('#fo-count');
  const tabs = [...view.querySelectorAll('#fo-tabs [data-type]')];
  const sorts = [...view.querySelectorAll('#fo-sort [data-sort]')];

  function render() {
    const offers = offersByType(type).sort((a, b) =>
      sort === 'price' ? a.price - b.price : a.depart.localeCompare(b.depart),
    );
    tabs.forEach((t) => {
      const on = t.dataset.type === type;
      t.setAttribute('aria-selected', String(on));
    });
    sorts.forEach((s) => {
      const on = s.dataset.sort === sort;
      s.classList.toggle('is-active', on);
      s.innerHTML = `${on ? icon('check', 'chip__check') : ''}${s.textContent.trim()}`;
    });
    const cheapest = [...offers].sort((a, b) => a.price - b.price)[0];
    count.innerHTML = `<span>${offers.length} destinos · desde <b>${formatPrice(cheapest.price)}</b></span><small>Ida y vuelta por persona, impuestos incluidos</small>`;
    list.innerHTML = offers.map((o) => flightCard(o, 'grid')).join('');
    // La URL refleja la pestaña (al volver desde resultados se queda en la misma)
    history.replaceState(null, '', `#/ofertas-vuelos?tipo=${type}`);
  }

  tabs.forEach((t) =>
    t.addEventListener('click', () => {
      type = t.dataset.type;
      render();
    }),
  );
  sorts.forEach((s) =>
    s.addEventListener('click', () => {
      sort = s.dataset.sort;
      render();
    }),
  );
  render();
}
