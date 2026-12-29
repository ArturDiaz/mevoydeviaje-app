/**
 * tours.js — Tours que se pueden agregar a cada paquete (por id de destino). Ninguno viene incluido.
 *   `price`  en dólares por persona (los bebés no pagan);
 *             `day` es el día sugerido (0 = llegada; el cliente puede cambiarlo) y `time` la salida sugerida.
 *             `times` son todas las salidas (los Full Day tienen una sola).
 *             Los días posibles se calculan en js/packages.js → tourIssue.
 *   `photo`  foto DE EJEMPLO: número de https://picsum.photos (gratis, necesita internet). Para usar la
 *             real, poner la ruta de un archivo de public/ (ej. 'img/tours/saona.jpg').
 *             Si la foto no carga, se ve el `icon`.
 */
export const tourPhoto = (t) => (typeof t.photo === 'number' ? `https://picsum.photos/id/${t.photo}/200/200` : t.photo);

export const TOURS = {
  cusco: [
    { id: 'machupicchu', icon: 'star', photo: 'img/machu-picchu.png', name: 'Machu Picchu con guía', price: 145, day: 2, time: '05:00', hours: 13, popular: true, text: 'Viaja en tren hasta Aguas Calientes y recorre la ciudadela inca con un guía.', has: ['Tren ida y vuelta', 'Entrada', 'Guía en español'], not: 'Almuerzo' },
    { id: 'valle', icon: 'sun', photo: 1018, name: 'Valle Sagrado', price: 45, day: 1, time: '08:00', hours: 10, text: 'Pisac, Urubamba y Ollantaytambo en un solo día, entre andenes y mercados.', has: ['Transporte', 'Guía en español', 'Almuerzo buffet'], not: 'Boleto turístico' },
    { id: 'city', icon: 'compass', photo: 322, name: 'City tour y Sacsayhuamán', price: 25, day: 0, time: '15:00', times: ['09:00', '15:00'], hours: 4, text: 'Recorre la Catedral, el Qoricancha y la fortaleza de Sacsayhuamán con vista a toda la ciudad.', has: ['Guía en español', 'Transporte', 'Grupo pequeño'], not: 'Boleto turístico' },
    { id: 'cocina', icon: 'coffee', photo: 292, name: 'Clase de cocina andina', price: 35, day: 1, time: '19:00', times: ['11:00', '15:30', '19:00'], hours: 3, text: 'Prepara platos peruanos con un chef local y cena lo que cocinaste.', has: ['Ingredientes', 'Cena', 'Recetario'] },
    { id: 'estrellas', icon: 'moon', photo: 974, name: 'Noche de estrellas', price: 22, day: 2, time: '19:30', times: ['18:30', '19:30', '21:00'], hours: 2, text: 'Conoce las constelaciones incas y mira el cielo andino con telescopio.', has: ['Guía astronómico', 'Transporte', 'Bebida caliente'] },
    { id: 'maras', icon: 'sun', photo: 984, name: 'Maras y Moray en cuatrimoto', price: 38, day: 3, time: '08:00', times: ['08:00', '13:00'], hours: 5, text: 'Maneja hasta los andenes de Moray y las salineras de Maras antes de tu vuelo.', has: ['Cuatrimoto y casco', 'Guía', 'Transporte'], not: 'Entradas' },
  ],
  cartagena: [
    { id: 'catamaran', icon: 'sun', photo: 211, name: 'Atardecer en catamarán', price: 30, day: 1, time: '16:30', times: ['16:30', '17:30'], hours: 2, popular: true, text: 'Navega por la bahía mientras cae el sol, con música en vivo.', has: ['Bebida de bienvenida', 'Música en vivo', 'Seguro a bordo'] },
    { id: 'totumo', icon: 'compass', photo: 1016, name: 'Volcán de lodo El Totumo', price: 40, day: 2, time: '08:00', times: ['08:00', '13:00'], hours: 5, text: 'Flota en el lodo volcánico y luego enjuágate en la ciénaga.', has: ['Transporte', 'Guía', 'Almuerzo'] },
    { id: 'cocina', icon: 'coffee', photo: 835, name: 'Ruta de cocina caribeña', price: 35, day: 2, time: '18:00', times: ['11:00', '18:00'], hours: 3, text: 'Prueba arepas de huevo, ceviche y dulces típicos por Getsemaní.', has: ['6 degustaciones', 'Guía local'] },
    { id: 'chiva', icon: 'bus', photo: 133, name: 'City tour en chiva', price: 22, day: 3, time: '09:00', times: ['09:00', '14:00'], hours: 4, text: 'Castillo de San Felipe, La Popa y Bocagrande en el bus más colorido.', has: ['Transporte', 'Guía en español'], not: 'Entradas' },
  ],
  'punta-cana': [
    { id: 'saona', icon: 'sun', photo: 645, name: 'Isla Saona', price: 75, day: 2, time: '07:30', hours: 9, popular: true, text: 'Un día en la playa más famosa del Caribe, con parada en la piscina natural.', has: ['Lancha y catamarán', 'Almuerzo buffet', 'Bebidas'] },
    { id: 'buggies', icon: 'compass', photo: 1072, name: 'Aventura en buggies', price: 55, day: 1, time: '09:00', times: ['09:00', '14:00'], hours: 4, text: 'Caminos de tierra, una cueva con agua cristalina y playa Macao.', has: ['Buggy compartido', 'Casco', 'Guía'] },
    { id: 'snorkel', icon: 'sparkle', photo: 1069, name: 'Snorkel en el arrecife', price: 45, day: 3, time: '09:00', times: ['09:00', '11:30', '14:30'], hours: 3, text: 'Nada entre peces de colores en aguas tranquilas y poco profundas.', has: ['Equipo de snorkel', 'Instructor', 'Fruta y agua'] },
    { id: 'capital', icon: 'pin', photo: 947, name: 'Santo Domingo colonial', price: 70, day: 4, time: '07:00', hours: 10, text: 'La primera ciudad de América: Alcázar de Colón, catedral y Los Tres Ojos.', has: ['Transporte', 'Guía en español', 'Almuerzo'] },
  ],
  'buenos-aires': [
    { id: 'tango', icon: 'sparkle', photo: 158, name: 'Cena show de tango', price: 65, day: 2, time: '20:00', hours: 3, popular: true, text: 'Una noche de tango en vivo con cena de tres tiempos.', has: ['Cena con bebidas', 'Show en vivo', 'Traslado al hotel'] },
    { id: 'parrilla', icon: 'coffee', photo: 292, name: 'Experiencia gastronómica', price: 40, day: 2, time: '14:00', times: ['12:30', '14:00'], hours: 2, text: 'Prueba los mejores cortes argentinos en una parrilla tradicional.', has: ['Menú degustación', 'Copa de vino'] },
    { id: 'tigre', icon: 'compass', photo: 164, name: 'Tigre y paseo por el Delta', price: 38, day: 1, time: '09:00', times: ['09:00', '13:00'], hours: 6, text: 'Navega entre las islas del Delta y recorre el Puerto de Frutos.', has: ['Transporte', 'Paseo en lancha', 'Guía'] },
    { id: 'vinos', icon: 'coffee', photo: 674, name: 'Cata de vinos argentinos', price: 32, day: 1, time: '18:00', times: ['16:00', '18:00', '20:00'], hours: 2, text: 'Prueba malbec, torrontés y más con un sommelier.', has: ['5 copas', 'Tabla de quesos', 'Sommelier'] },
    { id: 'bici', icon: 'sun', photo: 553, name: 'Palermo en bicicleta', price: 25, day: 2, time: '10:00', times: ['10:00', '15:00'], hours: 3, text: 'Bosques, rosedal y arte urbano a tu ritmo.', has: ['Bicicleta y casco', 'Guía', 'Agua'] },
    { id: 'colon', icon: 'star', photo: 1082, name: 'Visita al Teatro Colón', price: 20, day: 3, time: '09:30', times: ['09:30', '11:00', '14:00', '16:00'], hours: 1, text: 'Conoce por dentro una de las mejores salas de ópera del mundo.', has: ['Entrada', 'Guía en español'] },
  ],
  patagonia: [
    { id: 'perito', icon: 'star', photo: 908, name: 'Glaciar Perito Moreno', price: 75, day: 1, time: '08:00', hours: 8, popular: true, text: 'Camina por las pasarelas frente al glaciar y escucha caer el hielo.', has: ['Transporte', 'Guía en español'], not: 'Entrada al parque' },
    { id: 'tempanos', icon: 'compass', photo: 1053, name: 'Navegación entre témpanos', price: 110, day: 2, time: '09:00', hours: 7, text: 'Navega por el lago Argentino entre bloques de hielo gigantes.', has: ['Navegación', 'Traslado al puerto', 'Guía a bordo'], not: 'Almuerzo' },
    { id: 'chalten', icon: 'compass', photo: 177, name: 'Día en El Chaltén', price: 70, day: 3, time: '08:00', hours: 10, text: 'Camina por la capital del trekking con vista al Fitz Roy.', has: ['Transporte', 'Guía de montaña'], not: 'Almuerzo' },
    { id: 'balcones', icon: 'sun', photo: 1015, name: 'Balcones de El Calafate en 4x4', price: 45, day: 0, time: '16:00', times: ['09:00', '16:00'], hours: 3, text: 'Sube en 4x4 a los miradores del lago Argentino.', has: ['Vehículo 4x4', 'Guía', 'Chocolate caliente'] },
    { id: 'museo', icon: 'star', photo: 1036, name: 'Museo del hielo patagónico', price: 25, day: 2, time: '18:00', times: ['11:00', '15:00', '18:00'], hours: 2, text: 'Entiende cómo nacen los glaciares con salas interactivas.', has: ['Entrada', 'Transporte'] },
  ],
  madrid: [
    { id: 'toledo', icon: 'compass', photo: 193, name: 'Excursión a Toledo', price: 55, day: 2, time: '09:00', hours: 9, popular: true, text: 'La ciudad de las tres culturas: catedral, murallas y calles medievales.', has: ['Bus de turismo', 'Guía en español'], not: 'Almuerzo' },
    { id: 'tapas', icon: 'coffee', photo: 835, name: 'Ruta de tapas por La Latina', price: 35, day: 1, time: '20:00', times: ['13:00', '20:00'], hours: 3, text: 'Recorre los bares de siempre y prueba lo mejor de cada uno.', has: ['4 tapas', '4 bebidas', 'Guía local'] },
    { id: 'segovia', icon: 'compass', photo: 142, name: 'Segovia y Ávila', price: 60, day: 3, time: '08:30', hours: 10, text: 'El acueducto romano, el Alcázar y las murallas medievales en un día.', has: ['Bus de turismo', 'Guía en español'], not: 'Almuerzo' },
    { id: 'estadio', icon: 'star', photo: 840, name: 'Tour de estadio de fútbol', price: 38, day: 4, time: '11:00', times: ['11:00', '13:00', '16:00'], hours: 2, text: 'Entra al vestuario, al campo y a la sala de trofeos.', has: ['Entrada', 'Audioguía'] },
    { id: 'flamenco', icon: 'sparkle', photo: 453, name: 'Noche de flamenco', price: 42, day: 4, time: '20:00', times: ['18:00', '20:00', '22:00'], hours: 2, text: 'Un tablao íntimo, con baile, cante y guitarra en vivo.', has: ['Entrada', 'Una bebida'] },
    { id: 'retiro', icon: 'sun', photo: 502, name: 'El Retiro en bicicleta', price: 22, day: 5, time: '10:00', times: ['10:00', '12:00', '17:00'], hours: 2, text: 'El Palacio de Cristal, el estanque y los rincones menos conocidos.', has: ['Bicicleta y casco', 'Guía'] },
  ],
};

export const getTours = (id) => TOURS[id] || [];

/** Desde 8 horas se anuncia como Full Day: "Full Day · 10 horas" */
export const isFullDay = (t) => t.hours >= 8;
export const tourLength = (t) => `${isFullDay(t) ? 'Full Day · ' : ''}${t.hours} ${t.hours === 1 ? 'hora' : 'horas'}`;
export const tourTimes = (t) => t.times || [t.time];
/** "09:00 – 13:00" */
export const tourSpan = (t) => {
  const [h, m] = t.time.split(':').map(Number);
  return `${t.time} – ${String((h + t.hours) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
