/**
 * Solicitud de cotización por WhatsApp para hoteles y tours.
 * No se envía nada: al tocar "Enviar por WhatsApp" se simula el envío y se muestra
 * cómo llegaría el mensaje al asesor.
 */
import { icon } from '../js/icons.js';
import { user } from '../js/data.js';
import { openSheet, toast } from '../components/sheet.js';
import { pickPlace, pickDates, pickCounts, findPlace, fmtDate, nightsBetween, todayKey } from '../components/pickers.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const TOUR_TYPES = ['Cultural', 'Aventura', 'Gastronomía', 'Naturaleza', 'Full day'];

// Configuración de cada tipo de solicitud
const TYPES = {
  hotel: {
    title: 'Cotizar hotel',
    intro: 'Cuéntanos qué buscas y un asesor te enviará opciones por WhatsApp.',
    notes: 'Ej.: frente al mar, con desayuno, cerca al centro…',
    defaults: { place: null, start: null, end: null, rooms: 1, adults: 2, children: 0 },
  },
  tour: {
    title: 'Cotizar tour',
    intro: 'Elige destino y fecha; un asesor te enviará los tours disponibles por WhatsApp.',
    notes: 'Ej.: Machu Picchu en tren, tour privado, con guía en inglés…',
    defaults: { place: null, start: null, adults: 2, children: 0, kinds: [] },
  },
};

// Un campo "botón" con el mismo estilo del buscador de vuelos
const field = (pick, iconName, label, extra = '') => `
  <button type="button" class="field" data-pick="${pick}" ${extra}>
    <span class="field__icon">${icon(iconName)}</span>
    <span class="field__text">
      <span class="field__label">${label}</span>
      <span class="field__value" data-value="${pick}"></span>
      <span class="field__sub" data-sub="${pick}"></span>
    </span>
  </button>`;

export function init(view, params) {
  const tipo = TYPES[params.get('tipo')] ? params.get('tipo') : 'hotel';
  const cfg = TYPES[tipo];
  const isHotel = tipo === 'hotel';
  const STORE_KEY = `mvdv.solicitud.${tipo}`;
  const $ = (sel) => view.querySelector(sel);

  // Estado (se recuerda mientras la pestaña siga abierta)
  let state = { ...cfg.defaults };
  try {
    Object.assign(state, JSON.parse(sessionStorage.getItem(STORE_KEY)) || {});
  } catch {
    /* sin datos */
  }
  if (state.start && state.start < todayKey()) Object.assign(state, { start: null, end: null });
  const save = () => sessionStorage.setItem(STORE_KEY, JSON.stringify(state));

  // Título de la página y de la pestaña del navegador
  view.querySelector('.page').dataset.title = cfg.title;
  $('#req-title').textContent = cfg.title;
  $('#req-intro').textContent = cfg.intro;
  $('#req-notes').placeholder = cfg.notes;
  $('#req-notes').value = state.notes || '';
  // Nombre: el del perfil por defecto (menos que escribir), editable si viaja otra persona
  const nameInput = $('#req-name');
  nameInput.value = state.name ?? user.name;

  // ---------------------------------------------------------------- Campos
  $('#req-fields').innerHTML = isHotel
    ? `
      <div class="form__col">
        ${field('place', 'pin', 'Destino')}
        <div class="dates">
          ${field('start', 'calendar', 'Entrada')}
          ${field('end', 'calendar', 'Salida')}
        </div>
      </div>
      <div class="form__col">
        ${field('people', 'bed', 'Habitaciones y huéspedes')}
      </div>`
    : `
      <div class="form__col">
        ${field('place', 'pin', 'Destino')}
        ${field('start', 'calendar', 'Fecha del tour')}
      </div>
      <div class="form__col">
        ${field('people', 'users', 'Personas')}
        <div>
          <p class="form__section-title" style="margin:0 4px 8px">Tipo de tour (opcional)</p>
          <div class="chips chips--wrap" id="kinds"></div>
        </div>
      </div>`;

  function setValue(name, text, placeholder) {
    const el = $(`[data-value="${name}"]`);
    if (!el) return;
    el.textContent = text || placeholder;
    el.classList.toggle('is-empty', !text);
    if (text) $(`[data-pick="${name}"]`)?.classList.remove('is-error');
  }
  const setSub = (name, text) => {
    const el = $(`[data-sub="${name}"]`);
    if (el) el.textContent = text || '';
  };

  const peopleText = () => {
    const ppl = [plural(state.adults, 'adulto', 'adultos')];
    if (state.children) ppl.push(plural(state.children, 'niño', 'niños'));
    return isHotel ? `${plural(state.rooms, 'habitación', 'habitaciones')} · ${ppl.join(', ')}` : ppl.join(', ');
  };

  function render() {
    const p = findPlace(state.place);
    setValue('place', p && p.city, isHotel ? '¿En qué ciudad?' : '¿Dónde quieres el tour?');
    setSub('place', p ? p.country : '');
    setValue('start', state.start && fmtDate(state.start), 'Elegir');
    if (isHotel) {
      setValue('end', state.end && fmtDate(state.end), 'Elegir');
      setSub('end', state.start && state.end ? plural(nightsBetween(state.start, state.end), 'noche', 'noches') : '');
    }
    setValue('people', peopleText(), '');
    if (!isHotel) {
      $('#kinds').innerHTML = TOUR_TYPES.map((k) => {
        const on = state.kinds.includes(k);
        return `<button type="button" class="chip${on ? ' is-active' : ''}" aria-pressed="${on}" data-kind="${k}">
          ${on ? icon('check', 'chip__check') : ''}${k}</button>`;
      }).join('');
    }
    save();
  }

  // ---------------------------------------------------------------- Selectores
  async function choosePlace() {
    const code = await pickPlace({ title: isHotel ? '¿En qué ciudad?' : '¿Dónde quieres el tour?', value: state.place });
    if (!code) return;
    state.place = code;
    render();
    if (!state.start) setTimeout(chooseDates, 380); // flujo guiado
  }
  async function chooseDates(focus) {
    const r = await pickDates({
      title: isHotel ? 'Fechas de estadía' : 'Fecha del tour',
      range: isHotel,
      start: state.start,
      end: state.end,
      labels: isHotel ? ['Entrada', 'Salida'] : ['Fecha'],
    });
    if (!r) return;
    state.start = r.start;
    if (isHotel) state.end = r.end;
    render();
  }
  async function choosePeople() {
    const rows = [
      ...(isHotel ? [{ key: 'rooms', label: 'Habitaciones', hint: 'Hasta 5', min: 1, max: (v) => Math.min(5, v.adults) }] : []),
      { key: 'adults', label: 'Adultos', hint: '12 años o más', min: 1, max: 12 },
      { key: 'children', label: 'Niños', hint: 'De 0 a 11 años', min: 0, max: 8 },
    ];
    const v = await pickCounts({
      title: isHotel ? 'Habitaciones y huéspedes' : 'Personas',
      rows,
      values: { rooms: state.rooms, adults: state.adults, children: state.children },
      note: isHotel ? 'Cada habitación necesita al menos un adulto.' : '',
    });
    if (!v) return;
    Object.assign(state, isHotel ? v : { adults: v.adults, children: v.children });
    render();
  }

  $('#req-form').addEventListener('click', (e) => {
    const f = e.target.closest('[data-pick]');
    if (f) {
      const what = f.dataset.pick;
      if (what === 'place') choosePlace();
      else if (what === 'start' || what === 'end') chooseDates(what);
      else if (what === 'people') choosePeople();
      return;
    }
    const kind = e.target.closest('[data-kind]');
    if (kind) {
      const k = kind.dataset.kind;
      state.kinds = state.kinds.includes(k) ? state.kinds.filter((x) => x !== k) : [...state.kinds, k];
      render();
    }
  });
  nameInput.addEventListener('input', () => {
    state.name = nameInput.value;
    if (validName()) $('[data-pick="name"]').classList.remove('is-error');
    save();
  });
  $('#req-notes').addEventListener('input', (e) => {
    state.notes = e.target.value;
    save();
  });

  // Nombre y apellido: al menos dos palabras
  function fullName() {
    return nameInput.value.trim().replace(/\s+/g, ' ');
  }
  function validName() {
    return fullName().split(' ').filter((w) => w.length >= 2).length >= 2;
  }

  // ---------------------------------------------------------------- Enviar (simulado)
  $('#req-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const checks = [
      ['name', validName(), 'Escribe tu nombre y apellido'],
      ['place', state.place, 'Elige el destino'],
      ['start', state.start, isHotel ? 'Elige la fecha de entrada' : 'Elige la fecha del tour'],
      ...(isHotel ? [['end', state.end, 'Elige la fecha de salida']] : []),
    ];
    const missing = checks.find(([, ok]) => !ok);
    if (missing) {
      const f = $(`[data-pick="${missing[0]}"]`);
      if (missing[0] === 'name') nameInput.focus();
      f.classList.remove('is-error');
      void f.offsetWidth;
      f.classList.add('is-error');
      toast(missing[2], { type: 'error' });
      return;
    }
    const btn = $('#req-submit');
    btn.classList.add('is-loading');
    setTimeout(() => {
      btn.classList.remove('is-loading');
      showSent();
    }, 1200);
  });

  // Mensaje tal como lo recibiría el asesor
  function message() {
    const p = findPlace(state.place);
    const lines = isHotel
      ? [
          `Hola, soy ${fullName()}. Quiero cotizar un hotel:`,
          `📍 ${p.city}, ${p.country}`,
          `📅 ${fmtDate(state.start)} → ${fmtDate(state.end)} (${plural(nightsBetween(state.start, state.end), 'noche', 'noches')})`,
          `🛏️ ${peopleText()}`,
        ]
      : [
          `Hola, soy ${fullName()}. Quiero cotizar un tour:`,
          `📍 ${p.city}, ${p.country}`,
          `📅 ${fmtDate(state.start)}`,
          `👥 ${peopleText()}`,
          ...(state.kinds.length ? [`🧭 ${state.kinds.join(', ')}`] : []),
        ];
    if (state.notes?.trim()) lines.push(`💬 ${state.notes.trim()}`);
    return lines;
  }

  function showSent() {
    const time = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    openSheet({
      title: '¡Solicitud enviada!',
      body: `
        <div class="wa-chat">
          <div class="wa-chat__head">
            <span class="wa-chat__avatar">${icon('whatsapp')}</span>
            <span><strong>mevoydeviaje.com</strong><small>Asesor de viajes · en línea</small></span>
          </div>
          <div class="wa-chat__body">
            <div class="wa-bubble">
              ${message().map((l) => `<p>${esc(l)}</p>`).join('')}
              <span class="wa-bubble__meta">${time}${icon('doublecheck', 'wa-ticks')}</span>
            </div>
            <div class="wa-typing" aria-label="El asesor está escribiendo"><span></span><span></span><span></span></div>
          </div>
        </div>
        <p class="sent-note">Un asesor te escribirá por WhatsApp en unos minutos con opciones y precios.</p>`,
      footer: `
        <a class="btn btn--block" href="#/inicio">Volver al inicio</a>`,
      onMount(el) {
        // Entregado → leído (los checks se ponen azules) y el asesor empieza a escribir
        setTimeout(() => el.querySelector('.wa-ticks')?.classList.add('is-read'), 900);
        setTimeout(() => el.querySelector('.wa-typing')?.classList.add('is-visible'), 1500);
      },
    });
  }

  render();
}
