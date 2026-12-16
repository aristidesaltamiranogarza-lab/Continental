# Colonos: Mar adentro (expansión de barcos e islas)

Nombre de trabajo: **Mar adentro** (no usar el nombre oficial de la expansión). Mecánicas de género, arte y nombres propios.

## Meta
Que salir al mar se sienta como una aventura: zarpar, descubrir una isla tapada y ganar el punto por llegar primero. Momento estrella: la loseta de niebla que se voltea.

## Hecho (ya existe en la base)
- Terrenos mar (6) y oro (7) en `colonos_data.js`; el tablero es una lista de hexágonos, así que un escenario es solo datos.
- Ganchos de expansión en `g_colonos.js` (`MODS`, `hk`, `G.ex`) y piezas extensibles en `PZ`.
- Agua viva en 3D (`c_colonos3d_agua.js`), puertos, FX y sonido desde el registro (COFX/COSND), bot y pruebas.

## Reglas
- **Barco** (madera + lana) en una orilla con mar; sale de tu poblado o ciudad, o sigue tu línea de barcos. Una vez por turno puedes mover el barco de la punta abierta (no el que hiciste ese turno).
- **Ruta más larga**: caminos y barcos cuentan juntos; se pasa de uno a otro solo en un poblado o una ciudad tuyos.
- **Islas**: el primer poblado de cada jugador en una isla nueva da 1 punto extra (ficha en la mesa).
- **Oro**: produce 1 (o 2 con ciudad) del recurso que elijas.
- **Pirata**: con el 7 se elige mover el ladrón o el pirata; el pirata en el mar bloquea los barcos de sus orillas y roba igual.
- **Niebla**: hexágonos tapados; al poner un barco o un camino junto a uno, se voltea (terreno y número al azar de su reserva) y quien lo descubre gana 1 recurso de ese terreno.
- Escenarios: **Islas nuevas** y **Niebla**, cada uno en 3–4 y 5–6, con puntos para ganar propios. Tableros anchos (bien en 21:9 horizontal).

## Pasos
| # | Paso | Esfuerzo | Necesita |
|---|------|----------|----------|
| 1 | Reglas en `g_colonos_mar.js` (barco, mover, pirata, oro, islas, niebla, ruta mixta), escenarios en `colonos_data.js`, bot que explora, pruebas en `tests/colonos.js` | medium | nada |
| 2 | 2D: tablero de forma libre, barcos, pirata, oro, niebla tapada (`colonos_plano.py` para el plano nuevo) y botones de barco/mover | medium | paso 1 |
| 3 | 3D: agua dentro del tablero entre islas, marco horneado que sigue la forma, barcos/pirata/oro/niebla en la mesa; medir en Medio y Ultra | **high** | paso 1; avisar antes |
| 4 | Piezas en Blender: barco por color, pirata, loseta de oro, loseta de niebla (QA y LOD) | medium | capturas para aprobar |
| 5 | Jugadas: zarpar, voltear niebla (pausa y caída, nivel Mérida), pirata, oro, punto de isla; sonidos con encargo en `SONIDOS_COLONOS.md` | medium | sonidos de ElevenLabs/freesound |
| 6 | Sala: elegir escenario con miniatura y «?»; resumen final con islas descubiertas | low | pasos 1–5 |

## Puntos débiles y herramientas
- Sonido (olas, vela, campana): ElevenLabs o freesound, con encargo escrito.
- Estética del barco y la niebla: capturas y aprobación del usuario; referencias si las trae (ChatGPT).
- Android: el tablero crece a ~40–50 hexágonos; medir en el teléfono antes de cerrar el paso 3.

## Siguiente
Paso 1.

## Registro
- 16 dic 2026: plan escrito.
