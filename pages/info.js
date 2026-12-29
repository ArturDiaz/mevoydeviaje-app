/**
 * Preguntas frecuentes, promociones vigentes, términos y condiciones y política de privacidad.
 * Textos de ejemplo para el mockup (no son los documentos legales reales).
 */
import { icon } from '../js/icons.js';
import { animateDetails } from '../js/collapse.js';
import { getDestination, money } from '../js/data.js';
import { openAssistant } from '../components/assistant.js';
import { openClaimsBook } from '../components/legal.js';

const UPDATED = 'Última actualización: 1 de diciembre de 2026';

// ---------------------------------------------------------------- Preguntas frecuentes
const FAQ = [
  {
    group: 'Reservas y pagos',
    items: [
      ['¿Cómo sé que mi reserva está confirmada?', 'Cuando pagas con tarjeta o Yape la reserva queda confirmada al instante: la verás en Mis viajes con su código (por ejemplo MVD-48291) y te llega un correo con el boleto.'],
      ['¿Puedo pagar en efectivo?', 'Sí. Elige "Efectivo o banca móvil" al pagar y te damos un código de pago. Tienes 2 horas para pagarlo en agentes, bodegas o en la app de tu banco; si no, la reserva se libera.'],
      ['¿Puedo pagar en cuotas?', 'Con tarjetas de crédito puedes pagar hasta en 12 cuotas. Algunos bancos ofrecen cuotas sin intereses: revisa las Promociones vigentes.'],
      ['¿Por qué cambió el precio mientras reservaba?', 'Las aerolíneas actualizan sus tarifas constantemente. Por eso, al entrar al pago, el precio queda reservado 12 minutos.'],
    ],
  },
  {
    group: 'Equipaje',
    items: [
      ['¿Qué equipaje incluye mi pasaje?', 'Depende de la tarifa. Todas incluyen un artículo personal; la mayoría, equipaje de mano de 10 kg. En el detalle de cada viaje, sección Equipaje, ves qué tiene cada pasajero.'],
      ['¿Dónde veo las maletas que compré?', 'En Mis viajes → toca el viaje → sección Equipaje. Las maletas compradas aparecen marcadas como "Comprada", por pasajero y por tramo.'],
      ['¿Puedo agregar una maleta después de comprar?', 'Sí, hasta 24 horas antes del vuelo. Es más barato que pagarla en el aeropuerto. Pídeselo al asistente o a un asesor.'],
    ],
  },
  {
    group: 'Cambios y cancelaciones',
    items: [
      ['¿Puedo cambiar la fecha de mi vuelo?', 'Sí, según las condiciones de tu tarifa. Se paga una penalidad más la diferencia de tarifa, si la hay. Un asesor lo gestiona por ti.'],
      ['¿Cómo cancelo y cuánto me devuelven?', 'El reembolso depende de la tarifa: Smart se reembolsa; las demás, normalmente, solo devuelven impuestos.'],
    ],
  },
  {
    group: 'Check-in y documentos',
    items: [
      ['¿Cuándo puedo hacer el check-in?', 'El check-in online abre 48 horas antes del vuelo (24 h en algunas aerolíneas). Te avisamos con una notificación.'],
      ['¿Qué documentos necesito?', 'En vuelos nacionales, tu DNI. En vuelos internacionales, pasaporte vigente durante todo el viaje y, según el destino y tu nacionalidad, visa.'],
      ['¿Qué pasa en una escala?', 'Cambias de avión pero no recoges tu maleta: va directo a tu destino. Sigue los letreros de "Conexiones".'],
    ],
  },
];

function faq(el) {
  el.innerHTML = `
    <label class="search-field info-search">
      ${icon('search')}
      <input type="search" placeholder="Buscar en preguntas frecuentes" data-search aria-label="Buscar" />
    </label>
    ${FAQ.map(
      (g) => `
      <section class="info-group" data-group>
        <h2 class="group__title">${g.group}</h2>
        <div class="info-faq">
          ${g.items
            .map(
              ([q, a]) => `
            <details class="info-q">
              <summary>${q}${icon('chevron')}</summary>
              <p>${a}</p>
            </details>`,
            )
            .join('')}
        </div>
      </section>`,
    ).join('')}
    <p class="info-empty" data-empty hidden>No encontramos esa pregunta. Prueba con el asistente.</p>
    <div class="info-cta">
      <span class="ai-avatar">${icon('sparkle')}</span>
      <div><strong>¿No encontraste tu respuesta?</strong><span>El asistente con IA responde sobre tus viajes al instante.</span></div>
      <button type="button" class="btn" data-ask>Preguntar</button>
    </div>`;

  // Filtro: muestra solo las preguntas que contienen el texto (y abre las que coinciden)
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  el.querySelector('[data-search]').addEventListener('input', (e) => {
    const q = norm(e.target.value.trim());
    let any = false;
    el.querySelectorAll('[data-group]').forEach((g) => {
      let shown = 0;
      g.querySelectorAll('.info-q').forEach((d) => {
        const ok = !q || norm(d.textContent).includes(q);
        d.hidden = !ok;
        d.open = Boolean(q) && ok;
        shown += ok;
      });
      g.hidden = !shown;
      any ||= shown > 0;
    });
    el.querySelector('[data-empty]').hidden = any;
  });
  el.querySelector('[data-ask]').addEventListener('click', () => openAssistant());
  animateDetails(el); // las preguntas se abren y cierran con animación
}

// ---------------------------------------------------------------- Promociones vigentes
const bank = (b) => new URL(`img/bancos/${b}.svg`, document.baseURI).href;
const PROMOS = [
  { app: true, title: '5% extra solo en la app', text: 'En vuelos y paquetes comprando desde la app. Tope {$30}. Ya viene aplicado al pagar.', until: '31 mar 2027', code: 'APPVIAJA' },
  { app: true, title: '{$20} en tu primera compra en la app', text: 'En compras desde {$300}. Además, sumas puntos en todo lo que compres en la app.', until: '31 mar 2027', code: 'PRIMERAAPP', link: '#/puntos' },
  { bank: 'bcp', title: 'Hasta 12 cuotas sin intereses', text: 'En vuelos y paquetes pagando con tarjetas de crédito BCP.', until: '31 ene 2027', code: null },
  { bank: 'interbank', title: '10% de descuento', text: 'En paquetes internacionales con tarjetas Interbank. Tope de descuento {$150}.', until: '15 feb 2027', code: 'IBK10' },
  { dest: 'cartagena', title: 'Venta nocturna: Cartagena', text: 'Paquete 5D/4N con vuelo, hotel y traslados desde {$549} por persona.', until: '22 dic 2026', code: null, link: '#/destino?id=cartagena' },
  { bank: 'diners', title: '{$50} de descuento', text: 'En compras desde {$800} con tarjetas Diners Club.', until: '28 feb 2027', code: 'DINERS50' },
  { bank: 'bbva', title: 'Doble de millas', text: 'Acumula el doble de millas en vuelos pagando con tarjetas BBVA.', until: '31 mar 2027', code: null },
];

function promos(el) {
  el.innerHTML = `
    <p class="info-lead">Promociones activas para compras en la app. Se aplican al pagar con el medio de pago indicado.</p>
    <div class="info-promos">
      ${PROMOS.map((p) => {
        const d = p.dest && getDestination(p.dest);
        const media = p.app
          ? `<span class="offer-card__media offer-card__media--app"><img src="${new URL('img/icon-mvdv-180.png', document.baseURI).href}" alt="App" /><em>Solo app</em></span>`
          : d
          ? `<span class="offer-card__media has-img" style="--img:url('${new URL(d.image, document.baseURI).href}')"></span>`
          : `<span class="offer-card__media offer-card__media--bank"><img src="${bank(p.bank)}" alt="${p.bank.toUpperCase()}" /></span>`;
        return `
        <article class="offer-card">
          ${media}
          <div class="offer-card__body">
            <strong>${money(p.title)}</strong>
            <p>${money(p.text)}</p>
            <div class="offer-card__foot">
              <span class="offer-card__until">${icon('clock')}Hasta el ${p.until}</span>
              ${p.code ? `<button type="button" class="offer-card__code" data-code="${p.code}">${p.code}</button>` : ''}
              ${p.link ? `<a class="offer-card__link" href="${p.link}">Ver${icon('chevron')}</a>` : ''}
            </div>
          </div>
        </article>`;
      }).join('')}
    </div>
    <p class="info-small">Promociones sujetas a disponibilidad y a las condiciones de cada banco o proveedor. No acumulables entre sí.</p>
    <a class="btn btn--block" href="#/explorar">${icon('offer')}Ver todas las ofertas</a>`;

  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-code]');
    if (!b) return;
    try {
      await navigator.clipboard.writeText(b.dataset.code);
    } catch {
      /* sin permiso de portapapeles: igual se muestra el aviso */
    }
    b.classList.add('is-copied');
    b.textContent = 'Copiado';
    setTimeout(() => {
      b.classList.remove('is-copied');
      b.textContent = b.dataset.code;
    }, 1600);
  });
}

// ---------------------------------------------------------------- Textos legales
const TERMS = [
  ['1. Sobre el servicio', 'Mevoydeviaje.com, marca de Continental Travel, actúa como intermediario entre el usuario y las aerolíneas, hoteles y operadores turísticos. Cada servicio se rige además por las condiciones del proveedor que lo presta.'],
  ['2. Reservas y precios', 'Los precios se muestran en soles si estás en Perú y en dólares americanos en otros países (puedes cambiarlo en Perfil), e incluyen impuestos y tasas salvo que se indique lo contrario. La reserva se confirma cuando se recibe el pago. El precio puede variar hasta ese momento.'],
  ['3. Pagos', 'Aceptamos tarjetas de crédito y débito, Yape y pagos en efectivo o banca móvil mediante código de pago. Los códigos de pago vencen a las 2 horas.'],
  ['4. Cambios y cancelaciones', 'Los cambios y cancelaciones están sujetos a las condiciones de la tarifa adquirida y pueden tener penalidades y diferencias de tarifa.'],
  ['5. Documentos de viaje', 'Es responsabilidad del pasajero contar con los documentos vigentes (DNI, pasaporte, visas, permisos de menores) exigidos por las autoridades de origen, escala y destino.'],
  ['6. Libro de reclamaciones', 'Puedes registrar un reclamo o queja en el Libro de Reclamaciones virtual de nuestra web, mevoydeviaje.com (enlace al pie de la página), conforme al Código de Protección y Defensa del Consumidor.'],
];
const PRIVACY = [
  ['¿Qué datos recopilamos?', 'Datos de contacto (nombre, correo, teléfono), datos de los pasajeros (documento, fecha de nacimiento, nacionalidad) y datos de pago, procesados por pasarelas certificadas. No guardamos el código de seguridad de tu tarjeta.'],
  ['¿Para qué los usamos?', 'Para emitir tus reservas, enviarte tus boletos y avisos del viaje, darte atención al cliente y, solo si lo aceptas, enviarte ofertas.'],
  ['¿Con quién los compartimos?', 'Solo con las aerolíneas, hoteles y operadores necesarios para tu viaje, y con las autoridades cuando la ley lo exige.'],
  ['Asistente con IA', 'Las conversaciones con el asistente se usan para responder tus consultas y mejorar el servicio. Si pides hablar con un asesor, le compartimos el resumen de la conversación.'],
  ['Tus derechos', 'Puedes acceder, rectificar, cancelar u oponerte al uso de tus datos (derechos ARCO) escribiéndonos desde Perfil → Datos personales, conforme a la Ley N.° 29733 de Protección de Datos Personales.'],
];

// Datos publicados en mevoydeviaje.com. null = falta el dato oficial (no está en la web)
const COMPANY = [
  ['Razón social', 'CONTINENTAL TRAVEL S.A.C.'],
  ['Nombre comercial', 'Mevoydeviaje.com'],
  ['RUC', null],
  ['Registro MINCETUR', null],
  ['Dirección', 'Av. Canaval y Moreyra 285, Lima, Perú'],
  ['Teléfono', '+51 1 616 9080'],
  ['Correo', 'miviaje@mevoydeviaje.com'],
];
const company = (el) => {
  el.innerHTML = `
    <dl class="info-company">
      ${COMPANY.map(([k, v]) => `<div><dt>${k}</dt><dd${v ? '' : ' class="is-pending"'}>${v || 'Por completar'}</dd></div>`).join('')}
    </dl>
    <button type="button" class="btn btn--block btn--ghost" data-claims>${icon('doc')}Libro de Reclamaciones</button>`;
  el.querySelector('[data-claims]').addEventListener('click', openClaimsBook);
};

const legal = (el, sections) => {
  el.innerHTML = `
    <p class="info-updated">${icon('calendar')}${UPDATED}</p>
    ${sections.map(([h, p]) => `<section class="info-legal"><h2>${h}</h2><p>${p}</p></section>`).join('')}
    <p class="info-small">Texto de ejemplo para el mockup.</p>`;
};

const DOCS = {
  faq: { title: 'Preguntas frecuentes', render: faq },
  promos: { title: 'Promociones vigentes', render: promos },
  terminos: { title: 'Términos y condiciones', render: (el) => legal(el, TERMS) },
  empresa: { title: 'Datos de la empresa', render: company },
  privacidad: { title: 'Política de privacidad', render: (el) => legal(el, PRIVACY) },
};

export function init(view, params) {
  const doc = DOCS[params.get('doc')] || DOCS.faq;
  view.querySelector('#in-title').textContent = doc.title;
  document.title = `${doc.title} · Mockup`;
  doc.render(view.querySelector('#info'));
}
