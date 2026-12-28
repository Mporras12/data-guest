# Data Guest: contexto para Claude

Juego tipo "geoguesser" de un Data Center en 2D. Varias personas lo editan, cada una con su propio Claude. Responde en español sencillo: quienes piden cambios son ingenieros eléctricos, no programadores.

## Decisiones ya tomadas (no cambiar sin preguntar)

- El nombre es **Data Guest**.
- 5 rondas por partida. Mezcla de equipos eléctricos y mecánicos. Modos Normal (con nombres) y Experto (sin nombres).
- Cada equipo tiene ficha: nombre, siglas, para qué sirve, qué recibe y entrega, y un dato técnico.
- Multijugador en vivo hasta 8 personas: todos se ven caminar y **al ubicar, desaparecen** para los demás hasta la revelación. Bono por rapidez de hasta 500.
- Sin contraseñas ni cuentas. Planta ficticia: nunca datos de clientes ni de proyectos reales (repositorio público).

## Técnica

- React 18 + Vite + TypeScript + Tailwind; el mapa se dibuja en Canvas (`src/game/`).
- No hay servidor propio. GitHub Pages publica `dist` con `.github/workflows/publicar.yml` en cada push a `main`.
- Multijugador en `src/net/room.ts`: el cliente del anfitrión arbitra (rondas, puntos) y Firebase Realtime Database sincroniza. Si el anfitrión se va, lo reemplaza el jugador más antiguo.
- `src/net/store.ts` es la interfaz de base de datos; `firebaseStore.ts` la implementa. Ranking en `src/net/scores.ts`.
- Todo dato nuevo que se escriba en Firebase necesita su regla en `firebase/database.rules.json`, y las reglas se publican a mano en la consola.
- `base: './'` en Vite: usa rutas relativas o `import.meta.env.BASE_URL`, nunca `/images/...`.

## Antes de subir un cambio

- `npm run build` debe terminar sin errores (revisa los tipos).
- Si se agrega un equipo o se mueve un muro, comprobar que se puede llegar caminando desde el lobby.
- No vaciar `public/config-firebase.js`.
