# Data Guest

Juego web 2D: recorre la planta de un Data Center, ubica equipos y sensores, decide dónde se monitorea cada alarma (NOC o SOC) y atiende emergencias. **La planta cambia en cada partida.**
Modos: **un jugador**, **exploración** y **multijugador en vivo** (salas con código), con **ranking guardado**.

La planta y los equipos son ficticios. El repositorio es público: no subas datos de clientes ni de proyectos reales.

## Cómo está publicado

- **GitHub Pages** muestra el juego. Cada cambio en la rama `main` se compila y publica solo (pestaña **Actions**, 1–2 minutos).
- **Firebase** (plan gratis) guarda el ranking y sincroniza a los jugadores en vivo.

Después de un cambio, quien ya tenía el juego abierto debe recargar con **Ctrl+F5**.

## Controles

| Acción | Control |
|---|---|
| Moverse | WASD / flechas, o clic/tap en el piso |
| Ver ficha de un equipo | Clic/tap sobre el equipo |
| Ubicar equipo | Espacio (o botón) |
| Siguiente ronda (anfitrión en multijugador) | Espacio (o botón) |
| Ir a un punto | Clic en el minimapa |
| Cerrar ficha | Esc |

## Puntaje

- Cuarto correcto y a ≤ 1.75 m del equipo: **5,000**
- Cuarto correcto, más lejos: 2,500 – 5,000 según distancia
- Cámaras y detectores de humo (van en casi todos los cuartos): el puntaje baja mucho más rápido con la distancia
- Cuarto relacionado: hasta 2,000
- Otro lugar: 0 · Pista: −15 %
- Si hay varios lugares correctos, cuenta el más cercano.
- **Multijugador:** bono por rapidez de hasta **+500** si ubicas pronto y en el cuarto correcto. Al ubicar, desapareces para los demás hasta la revelación.

## Ranking

- Multijugador: se guarda solo al llegar al podio. Un jugador: botón **Guardar** al terminar.
- La tabla muestra la mejor partida de cada nombre. No hay contraseñas: usen nombre y apellido.
- Para borrar una fila: consola de Firebase → **Realtime Database → Datos → scores**.

## Editar contenido

- **Equipos, fichas y cadenas:** `src/data/equipment.ts`
- **Preguntas de monitoreo y emergencia:** `src/data/challenges.ts`
- **Plantas base (cuartos y puertas):** `src/data/plans.ts`; nombres de los cuartos en `src/data/map.ts`
- **Qué equipo va en cada cuarto:** `src/data/layout.ts` (`CONTENTS`)
- Después de tocar plantas o equipos: `npm run revisar` prueba cientos de mapas.
- **Fotos opcionales:** `public/images/<id>.png|jpg|webp` (ver `public/images/LEEME.txt`)

## Probar cambios en tu computadora

Requiere [Node.js](https://nodejs.org) 20 o superior.

```powershell
npm install
npm run dev
```

Abre **http://localhost:3000**. Ojo: usa la misma base de datos que el juego publicado.

## Firebase

- `public/config-firebase.js`: configuración pública del proyecto. No la reemplaces por una versión vacía o se apagan el multijugador y el ranking.
- `firebase/database.rules.json`: reglas de seguridad. Si se cambian aquí, hay que pegarlas también en la consola (**Realtime Database → Reglas → Publicar**).
- Requiere **Authentication → Anónimo** habilitado.
