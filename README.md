# ARTÉRIA

Galería de arte clásico para el móvil. Solo obras auténticas, con sus fuentes y licencias.

## Ver la app en el ordenador

Necesitas [Node.js](https://nodejs.org) 22.13 o posterior.

```
npm install
npm run web
```

Para verla en un móvil con Expo Go: `npm start` y escanea el código.

## Órdenes

| Orden | Para qué sirve |
| --- | --- |
| `npm run validar` | Revisa licencias, fuentes y tamaños, decide qué obras entran en la app y escribe `CREDITOS.md` |
| `npm test` | Comprueba el validador, el buscador, los árboles de relaciones y que lo guardado se conserva |
| `npm run tipos` | Revisa el código |
| `npm run web:compilar` | Genera en `dist` la web, que se puede instalar en el móvil y abrir sin conexión |

## Dónde está cada cosa

- `content/`: obras (`catalogo_60_obras.json`, las primeras; `catalogo_movimientos.json`, las de las salas por movimiento), artistas, imágenes con su licencia y fuentes.
- `content/fichas.json`: los textos de cada ficha, con la interpretación separada de los datos.
- `content/museos.json` y `content/movimientos.json`: los grupos que usan el buscador y los filtros.
- `content/biografias.json`: biografía completa de los artistas y sus relaciones. Los datos breves están en `artistas.json`.
- `content/musica.json`: las 23 grabaciones, con su intérprete, su licencia y su origen.
- `assets/musica/`: las grabaciones comprimidas.
- `assets/retratos/`: retratos de artistas con licencia libre.
- `assets/obras/`: las fotos de las obras, reducidas de tamaño y sin retocar.
- `assets/miniaturas/`: las mismas fotos en pequeño, para la galería y las listas.
- `assets/medianas/`: las mismas fotos al tamaño de las salas y las fichas. Las dos carpetas se crean con `python3 scripts/miniaturas.py`.
- `src/app/`: pantallas y navegación.
- `src/features/`: la sala, la galería con su buscador, las fichas, las relaciones, la música, el visor y la parte personal.
- `src/ui/`: marcos, foco, colores y letras.
- `scripts/marcos.py`, `scripts/fuego.py` y `scripts/luz.py`: tallan los marcos y calculan el fuego y las luces.
- `src/data/`: único acceso a los datos. `busqueda.ts` es el buscador y `guardado.ts` lee y escribe lo que cada persona guarda en su dispositivo.
- `ARTERIA_seleccion_60_obras.html`: catálogo para revisar la selección.

## Tenerla en el móvil

**Desde la web (Android y iPhone).** Abre la dirección de la web y toca «Llévala en tu móvil», arriba a la izquierda en la entrada. También se puede hacer desde el menú del navegador:

- Android, con Chrome: menú de los tres puntos y «Instalar aplicación».
- iPhone, con Safari: botón de compartir y «Añadir a pantalla de inicio».

Se abre como una app más. Las salas y las fotos ya vistas funcionan sin conexión. Para tenerlo todo, también la música, abre «Mi colección» y toca «Guardar para verlo sin internet».

**Con el archivo de Android.** Está en la página «Releases» del proyecto en GitHub. Lleva dentro las fotos y la música, así que funciona entera sin conexión. En iPhone no hay archivo instalable: Apple exige una cuenta de pago.

## Publicar una versión nueva

- **Web en Vercel** (plan gratuito): al importar el proyecto desde GitHub se usa `vercel.json` y no hay que configurar nada. Después se actualiza sola cada vez que se sube un cambio.
- **Web en GitHub Pages**, como alternativa: elige «GitHub Actions» en Settings > Pages > Source y lanza «Web» desde la pestaña Actions.
- **Android**: en la pestaña Actions, elige «Android» y pulsa «Run workflow». Antes, sube `version` y `versionCode` en `app.json`. El archivo va firmado con la clave de pruebas de Expo, que sirve para compartirlo directamente, no para Google Play.

Durante 2027 Google irá pidiendo más pasos para instalar en Android archivos de fuera de su tienda. La web no depende de eso: es la forma recomendada de compartirla.

## Licencias

Todas las fotos y grabaciones están en [CREDITOS.md](CREDITOS.md) con su autor, su origen y su licencia. Una de las grabaciones solo permite el uso no comercial, así que ARTÉRIA no se puede vender tal como está.

## Favoritos, salas propias y visitas

Se guardan en el propio dispositivo, sin cuenta ni servidor. Se conservan al cerrar la app y al actualizarla. No pasan de un dispositivo a otro y se pierden si se borran los datos del navegador o se desinstala la app.
