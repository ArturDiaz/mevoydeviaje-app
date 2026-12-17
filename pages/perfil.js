import { user } from '../js/data.js';

export function init(view) {
  const set = (id, value) => (view.querySelector(id).textContent = value);
  set('#p-initials', user.initials);
  set('#p-name', user.name);
  set('#p-email', user.email);
  set('#p-level', user.level);
  set('#p-trips', user.stats.trips);
  set('#p-countries', user.stats.countries);
  set('#p-points', user.stats.points.toLocaleString('en-US'));
}
