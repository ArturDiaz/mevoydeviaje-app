/** store.js — Estado guardado en el navegador (favoritos). */

const FAV_KEY = 'mvdv.favoritos';

function read() {
  try {
    return new Set(JSON.parse(localStorage.getItem(FAV_KEY)) || []);
  } catch {
    return new Set();
  }
}

export function isFavorite(id) {
  return read().has(id);
}

export function toggleFavorite(id) {
  const favs = read();
  favs.has(id) ? favs.delete(id) : favs.add(id);
  localStorage.setItem(FAV_KEY, JSON.stringify([...favs]));
  return favs.has(id);
}
