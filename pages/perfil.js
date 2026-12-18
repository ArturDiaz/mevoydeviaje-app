import { user } from '../js/data.js';
import { openAssistant } from '../components/assistant.js';

export function init(view) {
  const set = (id, value) => (view.querySelector(id).textContent = value);
  set('#p-initials', user.initials);
  set('#p-name', user.name);
  set('#p-email', user.email);
  set('#p-level', user.level);
  set('#p-trips', user.stats.trips);
  set('#p-countries', user.stats.countries);
  set('#p-points', user.stats.points.toLocaleString('en-US'));

  // El asistente con IA también responde desde el perfil (sin un viaje elegido: pregunta cuál)
  view.querySelector('[data-assistant]').addEventListener('click', (e) => {
    e.preventDefault();
    openAssistant();
  });
}
