/** Tarjetas reutilizables de destinos. */
import { icon } from '../js/icons.js';
import { formatPrice } from '../js/data.js';
import { isFavorite } from '../js/store.js';

/** Ilustración simple según el tipo de destino (se oculta si hay foto). */
const ART = {
  Playa:
    '<svg class="media__art" viewBox="0 0 200 80" preserveAspectRatio="xMidYMax slice"><circle cx="160" cy="24" r="12" fill="rgba(255,255,255,.4)"/><path d="M0 48 Q25 38 50 48 T100 48 T150 48 T200 48 V80 H0Z" fill="rgba(255,255,255,.2)"/><path d="M0 60 Q25 52 50 60 T100 60 T150 60 T200 60 V80 H0Z" fill="rgba(255,255,255,.22)"/></svg>',
  Ciudad:
    '<svg class="media__art" viewBox="0 0 200 80" preserveAspectRatio="xMidYMax slice"><path d="M0 80V52h14V40h12v12h10V28h16v52zM52 80V46h12V34h10v46zM74 80V18h18v62zM92 80V44h16v36zM108 80V30h8V16h6v14h8v50zM130 80V48h20v32zM150 80V34h14v46zM164 80V54h36v26z" fill="rgba(255,255,255,.2)"/></svg>',
  Aventura:
    '<svg class="media__art" viewBox="0 0 200 80" preserveAspectRatio="xMidYMax slice"><circle cx="40" cy="22" r="10" fill="rgba(255,255,255,.35)"/><path d="M0 80V56l38-34 30 26 36-38 44 44 24-18 28 20v24z" fill="rgba(255,255,255,.2)"/><path d="M0 80V66l50-24 40 22 42-24 68 30v10z" fill="rgba(255,255,255,.18)"/></svg>',
  Naturaleza:
    '<svg class="media__art" viewBox="0 0 200 80" preserveAspectRatio="xMidYMax slice"><path d="M0 80V50l30-22 26 18 30-32 34 30 22-14 30 20 28-12v42z" fill="rgba(255,255,255,.22)"/><path d="M0 80V70q50-14 100 0t100 0v10z" fill="rgba(255,255,255,.2)"/></svg>',
};

/** Atributos de estilo para el área de imagen (foto o degradado). */
export function mediaStyle(d) {
  // Ruta absoluta: dentro de una variable CSS, url() se resolvería respecto a la hoja de estilos
  const img = d.image ? `;--img:url('${new URL(d.image, document.baseURI).href}')` : '';
  return `style="--c1:${d.colors[0]};--c2:${d.colors[1]}${img}"`;
}

export function mediaArt(d) {
  return d.image ? '' : ART[d.tag] || ART.Aventura;
}

// "Me gusta": listo pero sin usar por ahora (se quitó de las tarjetas y del detalle)
export function favButton(d) {
  const on = isFavorite(d.id);
  return `<button type="button" class="fav${on ? ' is-on' : ''}" data-fav="${d.id}"
    aria-pressed="${on}" aria-label="Guardar ${d.name} en favoritos">${icon('heart')}</button>`;
}

/** Fecha corta "15 ene" a partir de una clave AAAA-MM-DD. */
const shortDate = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace('.', '');
};

/**
 * Tarjeta de oferta de vuelo (copiada de mevoydeviaje.com con el look de la app):
 * foto, "Vuelos baratos", ciudad, salida desde Lima, aerolínea, precio ida y vuelta
 * y fechas de referencia. Lanza la búsqueda directo (Lima ⇄ destino, fechas de la oferta, 1 adulto).
 */
export function flightCard(o, variant = 'scroll') {
  return `
    <article class="dest-card dest-card--${variant} flight-card">
      <div class="media has-img" style="--img:url('${new URL(o.img, document.baseURI).href}')">
        <span class="tag tag--glass">Vuelos baratos</span>
      </div>
      <div class="dest-card__body">
        <h3><a class="stretched" href="#/resultados?trip=round&legs=LIM-${o.code}-${o.depart}_${o.code}-LIM-${o.return}&adt=1&chd=0&inf=0&cabin=economy">${o.city}</a></h3>
        <p class="muted with-icon">${icon('plane', 'flight-card__plane')}Saliendo de Lima</p>
        <p class="flight-card__airline">
          <span class="airline-badge flight-card__logo"><img src="${new URL(`img/logos/${o.airline}.png`, document.baseURI).href}" alt="" width="55" height="55" loading="lazy" onerror="this.parentNode.textContent='${o.airline}'" /></span>
          ${o.airlineName}
        </p>
        <div class="dest-card__foot">
          <p class="price"><small>Ida y vuelta desde</small>${formatPrice(o.price)}</p>
        </div>
        <p class="flight-card__dates">${icon('calendar')}${shortDate(o.depart)} – ${shortDate(o.return)}</p>
      </div>
    </article>`;
}

/**
 * Tarjeta de paquete (datos como en mevoydeviaje.com, con el look de la app):
 * foto con etiqueta, destino, noches y salida, qué incluye, precio desde,
 * precio antes tachado y % de descuento.
 */
export function destinationCard(d, variant = 'scroll') {
  const discount = d.oldPrice ? Math.round((1 - d.price / d.oldPrice) * 100) : 0;
  return `
    <article class="dest-card dest-card--${variant} package-card">
      <div class="media${d.image ? ' has-img' : ''}" ${mediaStyle(d)}>
        ${mediaArt(d)}
        <span class="tag tag--glass">${d.badge || 'Paquete'}</span>
      </div>
      <div class="dest-card__body">
        <h3><a class="stretched" href="#/destino?id=${d.id}">${d.name}</a></h3>
        <p class="package-card__meta">${d.nights} noches · Saliendo de Lima</p>
        ${d.includes ? `<p class="package-card__includes">${d.includes.join(' + ')}</p>` : ''}
        <div class="package-card__foot">
          <p class="price"><small>Precio desde</small>${formatPrice(d.price)}</p>
          ${discount > 0 ? `<span class="deal">-${discount}%</span>` : ''}
        </div>
        ${d.oldPrice ? `<p class="package-card__old">Antes: <s>${formatPrice(d.oldPrice)}</s></p>` : ''}
      </div>
    </article>`;
}
