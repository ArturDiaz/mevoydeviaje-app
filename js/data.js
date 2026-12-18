/**
 * data.js — Datos de ejemplo del mockup.
 *
 * Fotos: copia la imagen en public/img/destinos/ y completa `image`,
 * por ejemplo  image: 'img/destinos/cartagena.jpg'
 * Mientras `image` sea null se muestra un degradado con ilustración.
 *
 * Paquetes: `price` es el precio desde, `oldPrice` el precio antes (de ahí sale el % de descuento),
 * `nights` las noches, `includes` lo que trae y `badge` una etiqueta opcional sobre la foto.
 */

export const user = {
  name: 'Arturo Diaz',
  firstName: 'Arturo',
  email: 'arturo.diaz@correo.com',
  initials: 'AD',
  level: 'Viajero Gold',
  stats: { trips: 12, countries: 8, points: 2450 },
};

export const destinations = [
  {
    id: 'cusco',
    name: 'Cusco',
    country: 'Perú',
    tag: 'Aventura',
    summary: 'Machu Picchu y el Valle Sagrado',
    description:
      'Recorre la capital del Imperio Inca, sus calles empedradas y mercados llenos de color. Incluye visita guiada a Machu Picchu y un día completo en el Valle Sagrado.',
    price: 389,
    duration: '4D / 3N',
    rating: 4.9,
    reviews: 1284,
    colors: ['#F2A93B', '#B4541A'],
    image: 'img/machu-picchu.png',
    // Datos de paquete (como las tarjetas de mevoydeviaje.com)
    nights: 3, oldPrice: 520, includes: ['Vuelo', 'Hotel', 'Traslado', 'Tours'], badge: null,
  },
  {
    id: 'cartagena',
    name: 'Cartagena',
    country: 'Colombia',
    tag: 'Playa',
    summary: 'Ciudad amurallada y mar Caribe',
    description:
      'Camina por la ciudad amurallada al atardecer y navega a las Islas del Rosario. Hotel boutique en el centro histórico con desayuno incluido.',
    price: 549,
    duration: '5D / 4N',
    rating: 4.8,
    reviews: 932,
    colors: ['#22C1D6', '#0D6E8C'],
    image: 'img/destinos/cartagena.png',
    // Datos de paquete (como las tarjetas de mevoydeviaje.com)
    nights: 4, oldPrice: 790, includes: ['Vuelo', 'Hotel', 'Traslado', 'Seguro'], badge: 'Venta nocturna',
  },
  {
    id: 'punta-cana',
    name: 'Punta Cana',
    country: 'Rep. Dominicana',
    tag: 'Playa',
    summary: 'Todo incluido frente al mar',
    description:
      'Resort todo incluido con playa privada, piscinas y entretenimiento para toda la familia. Traslados aeropuerto–hotel incluidos.',
    price: 899,
    duration: '6D / 5N',
    rating: 4.7,
    reviews: 2110,
    colors: ['#38D2E8', '#2B5CE0'],
    image: 'img/destinos/punta-cana.png',
    // Datos de paquete (como las tarjetas de mevoydeviaje.com)
    nights: 5, oldPrice: 1470, includes: ['Vuelo', 'Hotel', 'Traslado', 'Seguro'], badge: 'Todo incluido',
  },
  {
    id: 'buenos-aires',
    name: 'Buenos Aires',
    country: 'Argentina',
    tag: 'Ciudad',
    summary: 'Tango, gastronomía y cultura',
    description:
      'Descubre San Telmo, La Boca y Palermo. Cena show de tango y una experiencia gastronómica con los mejores cortes argentinos.',
    price: 459,
    duration: '4D / 3N',
    rating: 4.8,
    reviews: 1540,
    colors: ['#8C93F5', '#4236C4'],
    image: 'img/vuelos/buenos_aires_350x350.webp',
    // Datos de paquete (como las tarjetas de mevoydeviaje.com)
    nights: 3, oldPrice: 610, includes: ['Vuelo', 'Hotel', 'Traslado', 'Tours'], badge: null,
  },
  {
    id: 'patagonia',
    name: 'El Calafate',
    country: 'Argentina',
    tag: 'Naturaleza',
    summary: 'Glaciares de la Patagonia',
    description:
      'Contempla el glaciar Perito Moreno, navega entre témpanos y recorre paisajes únicos de la Patagonia argentina.',
    price: 980,
    duration: '5D / 4N',
    rating: 4.9,
    reviews: 640,
    colors: ['#5FDDC9', '#127567'],
    image: null,
    // Datos de paquete (como las tarjetas de mevoydeviaje.com)
    nights: 4, oldPrice: 1250, includes: ['Vuelo', 'Hotel', 'Traslado', 'Tours'], badge: null,
  },
  {
    id: 'madrid',
    name: 'Madrid',
    country: 'España',
    tag: 'Ciudad',
    summary: 'Arte, tapas y vida nocturna',
    description:
      'Visita el Prado, el Palacio Real y el Retiro. Ruta de tapas por La Latina y excursión de un día a Toledo.',
    price: 1290,
    duration: '7D / 6N',
    rating: 4.7,
    reviews: 1876,
    colors: ['#F27BB8', '#B21C5E'],
    image: 'img/vuelos/madrid_turista_350x350.webp',
    // Datos de paquete (como las tarjetas de mevoydeviaje.com)
    nights: 6, oldPrice: 1690, includes: ['Vuelo', 'Hotel', 'Traslado', 'Seguro'], badge: null,
  },
];

export const categories = ['Todos', 'Playa', 'Ciudad', 'Aventura', 'Naturaleza'];

/** Aeropuertos para el buscador de vuelos (popular = aparecen primero). */
export const airports = [
  { code: 'LIM', city: 'Lima', name: 'Aeropuerto Internacional Jorge Chávez', country: 'Perú', popular: true },
  { code: 'CUZ', city: 'Cusco', name: 'Aeropuerto Alejandro Velasco Astete', country: 'Perú', popular: true },
  { code: 'AQP', city: 'Arequipa', name: 'Aeropuerto Rodríguez Ballón', country: 'Perú', popular: true },
  { code: 'PIU', city: 'Piura', name: 'Aeropuerto Guillermo Concha Iberico', country: 'Perú' },
  { code: 'TRU', city: 'Trujillo', name: 'Aeropuerto Carlos Martínez de Pinillos', country: 'Perú' },
  { code: 'IQT', city: 'Iquitos', name: 'Aeropuerto Francisco Secada Vignetta', country: 'Perú' },
  { code: 'TPP', city: 'Tarapoto', name: 'Aeropuerto Guillermo del Castillo Paredes', country: 'Perú' },
  { code: 'CTG', city: 'Cartagena', name: 'Aeropuerto Rafael Núñez', country: 'Colombia', popular: true },
  { code: 'BOG', city: 'Bogotá', name: 'Aeropuerto El Dorado', country: 'Colombia' },
  { code: 'PUJ', city: 'Punta Cana', name: 'Aeropuerto Internacional de Punta Cana', country: 'Rep. Dominicana', popular: true },
  { code: 'CUN', city: 'Cancún', name: 'Aeropuerto Internacional de Cancún', country: 'México', popular: true },
  { code: 'MEX', city: 'Ciudad de México', name: 'Aeropuerto Benito Juárez', country: 'México' },
  { code: 'EZE', city: 'Buenos Aires', name: 'Aeropuerto Ministro Pistarini (Ezeiza)', country: 'Argentina' },
  { code: 'SCL', city: 'Santiago', name: 'Aeropuerto Arturo Merino Benítez', country: 'Chile' },
  { code: 'PTY', city: 'Panamá', name: 'Aeropuerto de Tocumen', country: 'Panamá' },
  { code: 'MIA', city: 'Miami', name: 'Aeropuerto Internacional de Miami', country: 'Estados Unidos', popular: true },
  { code: 'JFK', city: 'Nueva York', name: 'Aeropuerto Internacional John F. Kennedy', country: 'Estados Unidos' },
  { code: 'MAD', city: 'Madrid', name: 'Aeropuerto Adolfo Suárez Madrid-Barajas', country: 'España' },
];

export const cabins = [
  { id: 'economy', label: 'Económica' },
  { id: 'premium', label: 'Premium Economy' },
  { id: 'business', label: 'Business' },
];

export const getDestination = (id) => destinations.find((d) => d.id === id);

export const formatPrice = (n) => `US$ ${n.toLocaleString('en-US')}`;
