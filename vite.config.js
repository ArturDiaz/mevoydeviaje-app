import { defineConfig } from 'vite';

export default defineConfig({
  // Rutas relativas: el build funciona aunque se publique dentro de una subcarpeta.
  base: './',
  server: {
    host: true, // expone el servidor en la red WiFi para abrirlo desde el celular
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
});
