# Data Guest: contexto para Claude

Juego tipo "geoguesser" de un Data Center en 2D. Varias personas lo editan, cada una con su propio Claude. Responde en español sencillo: quienes piden cambios son ingenieros eléctricos, no programadores.

## Decisiones ya tomadas (no cambiar sin preguntar)

- El nombre es **Data Guest**.
- 5 rondas por partida: 3 de "¿Dónde va?", 1 de "¿Dónde se monitorea?" y 1 emergencia. Si hay varios lugares correctos cuenta el más cercano.
- La planta cambia en cada partida (4 plantas base, giradas y con los equipos en otro lugar) y es la misma para todos los de una sala.
- NOC = monitoreo de la operación (BMS/EPMS). SOC = seguridad y alarmas (CCTV, accesos, repetidor de incendio). STS y PDU tienen su propio cuarto.
- Detectores térmicos solo en cuartos de bombas y elevadores; en el resto del interior, de humo.
- Modos Normal (con nombres) y Experto (sin nombres).
- Cada equipo tiene ficha: nombre, siglas, para qué sirve, qué recibe y entrega, y un dato técnico.
- Multijugador en vivo hasta 8 personas: todos se ven caminar y **al ubicar, desaparecen** para los demás hasta la revelación. Bono por rapidez de hasta 500.
- Sin contraseñas ni cuentas. Planta ficticia: nunca datos de clientes ni de proyectos reales (repositorio público).

## Técnica

- React 18 + Vite + TypeScript + Tailwind; el mapa se dibuja en Canvas (`src/game/`).
- No hay servidor propio. GitHub Pages publica `dist` con `.github/workflows/publicar.yml` en cada push a `main`.
- Multijugador en `src/net/room.ts`: el cliente del anfitrión arbitra (rondas, puntos) y Firebase Realtime Database sincroniza. Si el anfitrión se va, lo reemplaza el jugador más antiguo.
- El mapa sale de `layoutFor(semilla)` en `src/data/layout.ts`. En multijugador la semilla es `game.id`: no usar `Math.random` ahí o cada jugador vería otra planta.
- `src/net/store.ts` es la interfaz de base de datos; `firebaseStore.ts` la implementa. Ranking en `src/net/scores.ts`.
- Todo dato nuevo que se escriba en Firebase necesita su regla en `firebase/database.rules.json`, y las reglas se publican a mano en la consola.
- `base: './'` en Vite: usa rutas relativas o `import.meta.env.BASE_URL`, nunca `/images/...`.

## Antes de subir un cambio

- `npm run build` debe terminar sin errores (revisa los tipos).
- Si se toca una planta, un equipo o una pregunta: `npm run revisar` (que todo quepa y se llegue caminando desde el lobby).
- No vaciar `public/config-firebase.js`.
