import { icon } from '../js/icons.js';
import { formatPrice, money } from '../js/data.js';
import { toast } from '../components/sheet.js';
import { city } from '../js/trips.js';
import { alerts, saveAlerts, removeAlert, notifs, saveNotifs, alertSearchHash } from '../js/alerts.js';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const day = (iso) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
};
const TYPE = {
  price: { icon: 'tag', c: 'var(--c-green)' },
  checkin: { icon: 'plane', c: 'var(--brand)' },
  coupon: { icon: 'offer', c: '#f59e0b' },
  points: { icon: 'star', c: 'var(--c-violet)' },
};

/** Mini gráfico del precio de los últimos días */
function spark(h) {
  if (h.length < 2) return '<span class="al-spark al-spark--new">Recién creada</span>';
  const w = 92, ht = 30, min = Math.min(...h), max = Math.max(...h), span = max - min || 1;
  const pts = h.map((v, i) => `${((i / (h.length - 1)) * w).toFixed(1)},${(ht - 3 - ((v - min) / span) * (ht - 6)).toFixed(1)}`).join(' ');
  const down = h.at(-1) <= h[0];
  return `<svg class="al-spark ${down ? 'is-down' : 'is-up'}" viewBox="0 0 ${w} ${ht}" width="${w}" height="${ht}" aria-hidden="true">
    <polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${w}" cy="${pts.split(' ').at(-1).split(',')[1]}" r="3" fill="currentColor"/></svg>`;
}

export function init(view, params) {
  const body = view.querySelector('#al-body');
  let tab = params.get('tab') === 'alertas' ? 'alertas' : 'avisos';

  const paintTabs = () => {
    view.querySelectorAll('#al-tabs [data-al]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.al === tab)));
    const n = notifs().filter((x) => x.unread).length;
    const badge = view.querySelector('#al-unread');
    badge.hidden = !n;
    badge.textContent = n;
  };

  const renderNotifs = () => {
    const list = notifs();
    body.innerHTML = `
      ${list.some((n) => n.unread) ? '<button type="button" class="al-readall" data-readall>Marcar todo como leído</button>' : ''}
      <ul class="al-notifs">
        ${list.map((n) => `
        <li>
          <a class="al-notif${n.unread ? ' is-unread' : ''}" href="${n.href}" data-notif="${n.id}">
            <span class="al-notif__icon" style="--c:${TYPE[n.type].c}">${icon(TYPE[n.type].icon)}</span>
            <div>
              <strong>${n.title}</strong>
              <p>${money(n.body)}</p>
              <small>${n.when}</small>
            </div>
          </a>
        </li>`).join('')}
      </ul>`;
  };

  const renderAlerts = () => {
    const list = alerts();
    body.innerHTML = `
      <p class="al-lead">Te avisamos cuando baje el precio de los vuelos que sigues. Revisamos los precios varias veces al día.</p>
      ${list.length ? `<ul class="al-list">
        ${list.map((a) => {
          const h = a.history, now = h.at(-1), diff = now - h[0], pct = Math.round((diff / h[0]) * 100);
          return `
          <li class="al-card${a.on ? '' : ' is-off'}">
            <div class="al-card__top">
              <div>
                <strong>${city(a.from)} → ${city(a.to)}</strong>
                <span>${a.d2 ? 'Ida y vuelta' : 'Solo ida'} · ${day(a.d1)}${a.d2 ? ` – ${day(a.d2)}` : ''} · ${a.adults} ${a.adults === 1 ? 'adulto' : 'adultos'}</span>
              </div>
              <label class="switch" aria-label="Alerta activa"><input type="checkbox" data-toggle="${a.id}" ${a.on ? 'checked' : ''} /><span></span></label>
            </div>
            <div class="al-card__price">
              <div>
                <small>Precio más bajo hoy</small>
                <b>${formatPrice(now)}</b>
                ${h.length > 1 && diff !== 0 ? `<em class="${diff < 0 ? 'is-down' : 'is-up'}">${diff < 0 ? '↓' : '↑'} ${Math.abs(pct)}% · ${diff < 0 ? 'bajó' : 'subió'} ${formatPrice(Math.abs(diff))}</em>` : '<em>Sin cambios aún</em>'}
              </div>
              ${spark(h)}
            </div>
            <div class="al-card__actions">
              <a class="btn btn--sm" href="${alertSearchHash(a)}">${icon('search')}Ver vuelos</a>
              <button type="button" class="btn btn--sm btn--ghost" data-remove="${a.id}">Eliminar</button>
            </div>
          </li>`;
        }).join('')}
      </ul>` : '<div class="al-empty">Aún no sigues ningún vuelo.</div>'}
      <div class="al-how">
        <span>${icon('bell')}</span>
        <p><strong>¿Cómo creo una alerta?</strong>Busca un vuelo y en los resultados toca <b>“Avísame si baja”</b>.</p>
      </div>
      <a class="btn btn--block btn--ghost" href="#/vuelos">${icon('plane')}Buscar un vuelo</a>`;
  };

  const render = () => {
    paintTabs();
    tab === 'avisos' ? renderNotifs() : renderAlerts();
  };
  render();

  view.querySelector('#al-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-al]');
    if (!b) return;
    tab = b.dataset.al;
    history.replaceState(null, '', tab === 'alertas' ? '#/alertas?tab=alertas' : '#/alertas');
    render();
  });

  body.addEventListener('click', (e) => {
    if (e.target.closest('[data-readall]')) {
      saveNotifs(notifs().map((n) => ({ ...n, unread: false })));
      render();
      return;
    }
    const n = e.target.closest('[data-notif]');
    if (n) {
      saveNotifs(notifs().map((x) => (x.id === n.dataset.notif ? { ...x, unread: false } : x)));
      // la alerta de precio abre la otra pestaña en esta misma página
      if (n.getAttribute('href') === '#/alertas?tab=alertas') {
        e.preventDefault();
        tab = 'alertas';
        history.replaceState(null, '', '#/alertas?tab=alertas');
        render();
      }
      return;
    }
    const r = e.target.closest('[data-remove]');
    if (r) {
      removeAlert(r.dataset.remove);
      render();
      toast('Alerta eliminada');
    }
  });
  body.addEventListener('change', (e) => {
    const t = e.target.closest('[data-toggle]');
    if (!t) return;
    saveAlerts(alerts().map((a) => (a.id === t.dataset.toggle ? { ...a, on: t.checked } : a)));
    t.closest('.al-card').classList.toggle('is-off', !t.checked);
    toast(t.checked ? 'Alerta activada' : 'Alerta en pausa');
  });
}
