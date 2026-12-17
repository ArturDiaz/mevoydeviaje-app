# Mevoydeviaje · Mockup de app

Mockup navegable hecho con HTML, CSS y JavaScript puro, usando Vite como servidor de desarrollo.

- **En el celular** la app ocupa toda la pantalla. Detecta si es iOS o Android, respeta el notch y la barra de gestos, y se reorganiza al girar el equipo.
- **En tablet o desktop** la app se muestra dentro de un marco de celular. Arriba hay controles para cambiar entre iPhone y Android, vertical y horizontal, y tema claro u oscuro (la tecla **R** gira el celular). El mouse simula el dedo: haz clic y arrastra para desplazarte, con inercia al soltar.

## Cómo usarlo

```powershell
npm install        # solo la primera vez
npm run dev        # abre http://localhost:5173
```

Para verlo en tu celular, conéctalo a la misma red WiFi y abre la dirección **Network** que muestra la terminal (por ejemplo `http://192.168.1.20:5173`).

## Publicar en Netlify

El archivo `netlify.toml` ya está configurado (comando `npm run build`, carpeta `dist`).

- **Con GitHub:** sube el proyecto a un repositorio y en Netlify elige *Add new site → Import an existing project*.
- **Sin GitHub:** ejecuta `npm run build` y arrastra la carpeta `dist/` a https://app.netlify.com/drop

## Estructura

```
index.html              El "shell": marco del celular + contenedor de la app
css/
  base.css              Colores de marca, tema oscuro, reset
  device-frame.css      Escenario de desktop y dibujo del celular
  layout.css            Áreas seguras, rejilla, barra de estado y pestañas
  components.css        Tarjetas, botones, listas, chips, boleto…
  forms.css             Formularios, barra con regreso, hojas deslizables, calendario
  platform-ios.css      Ajustes estilo iOS
  platform-android.css  Ajustes estilo Android (Material 3)
js/
  device.js             Detección de celular/tablet/desktop, iOS/Android y orientación
  router.js             Navegación entre páginas (#/inicio, #/explorar…)
  icons.js              Iconos SVG
  data.js               Datos de ejemplo (destinos, usuario)
  main.js               Punto de entrada
components/             Barra de estado, barra de pestañas, controles, tarjetas
pages/                  Una página = un .html (+ un .js opcional con su lógica)
public/img/             Imágenes (logo, fotos de destinos)
```

## Tareas comunes

| Quiero… | Dónde |
|---|---|
| Cambiar los colores de marca | `css/base.css` (variables `--brand`, `--accent`) |
| Tipografía | Poppins (la misma de mevoydeviaje.com), pesos 400–700, cargada en `js/main.js` |
| Cambiar el logo | Reemplaza `public/img/logo-mevoydeviaje-2026.png` (azul) y `logo-mvdv-blanco-new.png` (blanco, tema oscuro) |
| Agregar imágenes | Siempre en `public/img/` (la carpeta `dist/` se borra en cada build) |
| Poner fotos reales | Copia las fotos en `public/img/destinos/` y completa `image` en `js/data.js` |
| Crear una página | Crea `pages/nombre.html` y enlázala con `href="#/nombre"` |
| Agregar una pestaña | `components/tab-bar.js` |
| Mostrar algo solo en iOS o solo en Android | Usa la clase `only-ios` u `only-android` |
| Hacer una pantalla completa (sin pestañas) | Agrega `data-fullscreen data-flush` a la `<section class="page">` y usa la barra `.app-bar` (ver `pages/vuelos.html`) |
| Abrir un selector desde abajo | `openSheet()` de `components/sheet.js` |
| Agregar aeropuertos | `airports` en `js/data.js` |
| Cambiar el máximo de tramos en multidestino | `MAX_LEGS` en `pages/vuelos.js` (hoy 5, como la web) |

## Forzar un modo con la URL

| Parámetro | Efecto |
|---|---|
| `?modo=nativo` / `?modo=marco` | Fuerza pantalla completa o el marco |
| `?os=ios` / `?os=android` | Fuerza el estilo de la plataforma |
| `?orientacion=horizontal` | Abre el simulador en horizontal |
| `?tema=oscuro` | Abre en tema oscuro |

Ejemplo: `http://localhost:5173/?os=android&orientacion=horizontal#/explorar`
