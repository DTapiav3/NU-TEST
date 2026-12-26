# Gimnasio Equis

Un gimnasio de matemáticas con avatares y salas isométricas. Se entra con un personaje, se recorren
las salas y se entrena el pensamiento lógico y matemático en máquinas.

## Cómo se juega

1. **La fila.** Para subir a una máquina hay que hacer la fila. Cada ecuación resuelta avanza un puesto.
   Si el puesto de adelante está ocupado, el paso queda ganado y se puede seguir resolviendo. Quien pasa
   30 segundos sin responder puede ser adelantado, y a los 3 minutos sale de la fila.
2. **La serie.** Arriba de la máquina hay cinco ejercicios de su especialidad y tres minutos.
3. **Los premios.** Cada ejercicio resuelto cuenta para ganar ropa y muebles. No hay monedas ni compras.
4. **El camarín.** Cada persona tiene una sala propia para decorar, y se pueden visitar las de otras.

| Sala | Máquina | Entrena |
| --- | --- | --- |
| Cardio | Trotadora | Cálculo mental |
| Cardio | Bicicleta | Secuencias |
| Fuerza | Press de banca | Descomposición de números |
| Fuerza | Poleas | Sistemas de ecuaciones |
| Equilibrio | Viga | Deducción lógica |
| Equilibrio | Pelota | Proporciones |

La dificultad (niveles 1 a 5, por habilidad) sube con cuatro aciertos seguidos y baja con dos fallos.

## Uso

Requiere Node 22.13 o superior.

```sh
npm install
npm start            # http://localhost:3000
npm test
npm run build:demo   # dist/index.html: un solo archivo, sin servidor
```

Variables: `PORT` (3000), `DB_FILE` (`data/gimnasio.db`), `BOTS` (4; 0 los desactiva).
Agregar `?local` a la dirección corre el gimnasio dentro del navegador.

## Estructura

- `shared/`: reglas del juego, sin red ni disco. `world.js` (salas, filas, máquinas), `problems.js`
  (generadores de ejercicios), `catalog.js` (premios), `rooms.js` (salas) y `bots.js`.
- `server/`: HTTP, WebSocket y perfiles en SQLite.
- `client/`: dibujo en canvas y paneles, sin framework ni paso de compilación.

El servidor decide todo: valida respuestas, movimientos y premios. La respuesta correcta sólo se envía
después de contestar.

**Agregar una máquina:** un generador en `problems.js`, una entrada en `rooms.js` y su dibujo en `furniture.js`.
**Agregar un premio:** una línea en `catalog.js` y su dibujo en `avatar.js` o `furniture.js`.

## Límites actuales

- La sesión vive en el navegador: no hay contraseña ni recuperación de cuenta.
- Se conversa sólo con frases predefinidas; un chat libre necesita moderación.
- Los nombres no pasan por un filtro de palabras.
- Hay una sola copia de cada sala, con cuatro puestos de fila por máquina.
