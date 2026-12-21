import { icon } from '../js/icons.js';
import { formatPrice, money } from '../js/data.js';
import { openSheet, toast } from '../components/sheet.js';
import {
  points, levelOf, LEVELS, REWARDS, fmtPts, ptsToUsd, spendPoints,
  EARN_PER_USD, APP_MULTIPLIER, PTS_PER_USD, MIN_REDEEM,
} from '../js/loyalty.js';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fmtDay = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

/** Tarjeta de socio (también la usa el Perfil) */
export function memberCard({ compact = false } = {}) {
  const s = points();
  const { level, next, missing, progress } = levelOf(s.year);
  return `
    <div class="pts-card${compact ? ' pts-card--compact' : ''}" style="--lv:${level.color}">
      <div class="pts-card__top">
        <span class="pts-card__level">${icon('star')}${level.name}</span>
        <span class="pts-card__brand">Viajeros MVDV</span>
      </div>
      <div class="pts-card__balance">
        <strong>${fmtPts(s.balance)}</strong><span>puntos</span>
      </div>
      <p class="pts-card__worth">Equivalen a <b>${ptsToUsd(s.balance)}</b> de descuento</p>
      ${next ? `
      <div class="pts-card__progress">
        <span class="pts-bar"><i style="width:${Math.round(progress * 100)}%"></i></span>
        <small>Te faltan <b>${fmtPts(missing)}</b> puntos para <b>${next.name}</b></small>
      </div>` : '<small class="pts-card__max">Tienes el nivel más alto</small>'}
    </div>`;
}

export function init(view) {
  const root = view.querySelector('#pts');

  const render = () => {
    const s = points();
    const { level } = levelOf(s.year);
    root.innerHTML = `
      ${memberCard()}

      <div class="pts-app">
        <span class="pts-app__x">${icon('smartphone')}</span>
        <div><strong>Puntos exclusivos de la app</strong><span>Ganas ${EARN_PER_USD * APP_MULTIPLIER} puntos por cada ${formatPrice(1)} en vuelos y paquetes que compres aquí.</span></div>
      </div>

      <section>
        <h2 class="pts-title">Canjea tus puntos</h2>
        <div class="pts-rewards">
          ${REWARDS.map((r) => {
            const ok = s.balance >= r.pts;
            return `
            <article class="pts-reward${ok ? '' : ' is-locked'}">
              <span class="pts-reward__icon" style="--c:${r.c}">${icon(r.icon)}</span>
              <div class="pts-reward__body">
                <strong>${r.title}</strong>
                <span>${r.sub}</span>
                <b>${fmtPts(r.pts)} pts</b>
              </div>
              <button type="button" class="btn btn--sm${ok ? '' : ' btn--ghost'}" data-reward="${r.id}" ${ok ? '' : 'disabled'}>
                ${ok ? 'Canjear' : `Faltan ${fmtPts(r.pts - s.balance)}`}
              </button>
            </article>`;
          }).join('')}
        </div>
        <p class="pts-note">${icon('info')}También puedes usar tus puntos al pagar: ${PTS_PER_USD} puntos = ${formatPrice(1)} (desde ${fmtPts(MIN_REDEEM)} puntos, hasta el 50% de la compra).</p>
      </section>

      <section>
        <h2 class="pts-title">Niveles</h2>
        <div class="pts-levels">
          ${LEVELS.map((l) => `
          <div class="pts-level${l.id === level.id ? ' is-current' : ''}" style="--lv:${l.color}">
            <div class="pts-level__head">
              <span>${icon('star')}</span>
              <strong>${l.name}</strong>
              <small>${l.from ? `Desde ${fmtPts(l.from)} pts al año` : 'Al registrarte'}</small>
              ${l.id === level.id ? '<em>Tu nivel</em>' : ''}
            </div>
            <ul>${l.perks.map((p) => `<li>${icon('check')}${p}</li>`).join('')}</ul>
          </div>`).join('')}
        </div>
      </section>

      <section>
        <h2 class="pts-title">Movimientos</h2>
        <ul class="pts-history">
          ${s.history.map((h) => `
          <li>
            <span class="pts-history__icon${h.pts < 0 ? ' is-out' : ''}">${icon(h.pts < 0 ? 'gift' : 'plane')}</span>
            <div>
              <strong>${money(h.label)}</strong>
              <span>${fmtDay(h.date)}</span>
            </div>
            <b class="${h.pts < 0 ? 'is-out' : 'is-in'}">${h.pts > 0 ? '+' : '−'}${fmtPts(Math.abs(h.pts))}</b>
          </li>`).join('')}
        </ul>
      </section>
      <p class="pts-legal">Programa de ejemplo para el mockup. Los puntos vencen a los 24 meses sin movimientos.</p>`;
  };
  render();

  // Canjear un premio: confirmación en una hoja; al canjear se descuentan los puntos
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-reward]');
    if (!b) return;
    const r = REWARDS.find((x) => x.id === b.dataset.reward);
    const s = points();
    openSheet({
      title: 'Canjear puntos',
      body: `
        <div class="pts-confirm">
          <span class="pts-reward__icon pts-reward__icon--lg" style="--c:${r.c}">${icon(r.icon)}</span>
          <strong>${r.title}</strong>
          <p>${r.sub}</p>
          <div class="pb">
            <div class="pb__row"><span>Tu saldo</span><span>${fmtPts(s.balance)} pts</span></div>
            <div class="pb__row"><span>Este premio</span><span>− ${fmtPts(r.pts)} pts</span></div>
            <div class="pb__row pb__row--total"><span>Te quedan</span><span>${fmtPts(s.balance - r.pts)} pts</span></div>
          </div>
          <p class="pts-note">${icon('mail')}Te enviaremos el cupón a tu correo y lo verás en tus promociones.</p>
        </div>`,
      footer: `
        <div class="sheet-actions">
          <button type="button" class="btn btn--ghost" data-cancel>Cancelar</button>
          <button type="button" class="btn" data-ok>Canjear ${fmtPts(r.pts)} pts</button>
        </div>`,
      onMount(el, api) {
        el.querySelector('[data-cancel]').addEventListener('click', () => api.close());
        el.querySelector('[data-ok]').addEventListener('click', () => {
          spendPoints(`Canje · ${r.title}`, r.pts);
          api.close();
          render();
          toast('¡Listo! Te enviamos el cupón a tu correo');
        });
      },
    });
  });
}
