# Mérida en Venta: nivel Colonos — plan (4 dic 2026)

Meta: que Mérida se vea, suene y se sienta como Colonos (tablero horneado en Blender, piezas GLB, cartas ilustradas, sonidos grabados, jugadas animadas desde el registro, 2D = 3D visto desde arriba, Medio/Alto/Ultra) y que admita varios mapas.

## Qué falta comparado con Colonos (diagnóstico)
- Tablero: textura dibujada en canvas (c_merida3d.js:33), plana; Colonos usa cubierta horneada con relieve y luz (colonos_tablero.py). **Rehacer.**
- Piezas: casas y hoteles hechos con primitivas en código; solo las fichas son GLB (modelos/merida/fichas.glb). **Rehacer en Blender.**
- Cartas Suerte/Comunidad y escrituras: texto sobre canvas, sin arte. **Rehacer con arte.**
- Sonido: `sfx('tick'|'go'|'card')` sintetizado y genérico; Colonos tiene 25 grabados con variantes (c_colonos_sfx.js). **Rehacer.**
- Jugadas: animaciones repartidas (c_merida_anim, _ritmo, _dinero, _vuelta); Colonos las lee todas de G.log en un solo lugar (COFX). **Unificar.**
- 2D: tablero propio en HTML (c_merida2d.js); en Colonos el 2D es el 3D renderizado desde arriba (colonos_plano.py). **Rehacer igual.**
- Tamaño fijo: 40 casillas, 10 por lado, cárcel en 10 y cartas con `go:39`. **Generalizar (M0).**
- c_meridaui.js tiene 64 KB: lo que se toque sale a módulos chicos.

## Reglas para todos los pasos
- Mismas de COLONOS_ULTRA.md: Medio no cambia; Alto solo lo que cueste ≤0.3 ms; topes en c_movil.js/c_fps.js; RMo(); sin brillos en la mesa; cartas nítidas; módulos nuevos `c_merida_<cosa>.js` registrados en server.js y continental3d.html.
- Calidad compartida con Colonos: sacar `coCal()` a un módulo común (`c_cal.js`, `CAL.nivel()`), Colonos y Mérida lo usan.
- Verificar: `node --check`, `node tests/merida_bots.js` (más pruebas de mapas nuevas), `/prueba?g=merida&n=4`, 840x360 y 360x840, una captura.
- Arte nuevo (cartas, escrituras, ilustraciones): preview y aprobación antes de commit.
- Skills: casa-ui (toda UI), blender-core + blender-game-optimization + blender-texture-baking + blender-asset-qa (todo modelo y horneado), blender-export-pipelines (GLB web), threejs-animation y particle-system (FX), shader-glsl (solo si hace falta), dataviz (resumen final).

## M0. Mapas de cualquier tamaño — medium
1. [ ] merida_data.js: `MAPAS={clasico,gran,express,yucatan}`; cada mapa = lista de casillas en orden + grupos, precios y rentas propios. La cárcel, "ve a la cárcel" y la Salida se buscan en la lista.
2. [ ] Cartas por destino con nombre (`go:'max'` = la más cara, `go:'go'`, `near:'r'`) en vez de índice.
3. [ ] g_merida.js: el mapa se elige en `start(R)` (`opts.mapa`), se guarda en G y todo usa G.B/G.NB/G.jail.
4. [ ] c_merida3d.js y c_merida2d.js: `cpos/side/pick/fit` para L=NB/4 por lado (las casillas se adelgazan, las esquinas no). Ruta de la ficha con `%NB`.
5. [ ] Bots: el valor de cada grupo se calcula del mapa (no tablas fijas).
6. [ ] tests/merida_mapas.js: 200 partidas de bots por mapa sin trabarse; duración media por mapa.
- Mapas: **Clásico 40** (el de hoy), **Gran Mérida 48** (12 por lado como el ejemplo: más servicios, impuestos y cartas; 9 grupos), **Express 32** (8 por lado, partida de ~25 min), **Yucatán 48** (pueblos: Progreso, Izamal, Valladolid, Celestún...).
- Termina cuando: los 4 mapas se juegan de principio a fin en 2D y 3D.

## M1. Tablero horneado — high (avisar)
1. [ ] blender/merida_tablero.py: cartón grueso con canto, marco de madera, casillas en bajorrelieve, esquinas ilustradas (Salida en la Plaza Grande, Cárcel, Vacaciones en Progreso, Ve a la cárcel). Una base por tamaño (32/40/48), no por mapa.
2. [ ] Hornear luz y relieve (AO, normal) → `modelos/merida/tablero_<n>.glb` + `_luz.webp`. Nombres, precios y colores se imprimen encima en el juego (siguen saliendo del mapa).
3. [ ] Centro del tablero: logotipo "Mérida en Venta" en taracea + lugar para mazos y banco.
- Termina cuando: captura aprobada en 3D Alto y Medio.

## M2. Piezas — medium
1. [ ] Casas y hoteles en Blender (fachada yucateca: casa de colores con remate, hotel colonial de arcos), LOD y una malla instanciada por tipo.
2. [ ] Billetes y fichas de banco en 3D en el centro (MDIN los usa al pagar).
3. [ ] Dados: los mismos de Colonos (física y sonido compartidos).
4. [ ] Mazos de Suerte y Comunidad con grosor real; la carta sale volando del mazo.

## M3. Arte de cartas — medium (con ChatGPT)
1. [ ] Escrituras: diseño propio, franja de color, ilustración chica del lugar (estilo único para las 28–36 colonias; hoja de estilo y prompt fijos en MERIDA_ARTE.md).
2. [ ] Suerte y Comunidad: personaje en panel redondeado + 1–2 objetos (regla de cartas del usuario), con CARTA2D.
3. [ ] Esquinas del tablero (M1) con el mismo estilo.

## M4. Sonido — low (con ElevenLabs)
1. [ ] SONIDOS_MERIDA.md: encargo con prompts (dados, ficha que da pasos, pagar/cobrar con variantes, comprar, casa, hotel, subasta y martillo, cárcel, salir de la cárcel, bancarrota, gana, carta, ambiente de plaza con trova lejana).
2. [ ] Generalizar COSND a `SND` con un catálogo por juego; Mérida usa su lista.json.

## M5. Jugadas desde el registro — medium
1. [ ] c_merida_fx.js (MFXJ): lee G.log como COFX y dispara cada animación (renta: billetes vuelan al dueño; compra: escritura gira a la mano; casa: cae con polvo; subasta: martillo; cárcel: rejas). Absorbe _dinero/_ritmo/_vuelta sin perder lo que ya gusta.
2. [ ] Cámara viva (MCAM) que sigue la ficha en Alto y Ultra.

## M6. 2D desde el 3D — low
1. [ ] blender/merida_plano.py: render cenital de la base horneada → `plano_<n>.webp`; c_merida2d.js lo pone de fondo y conserva su capa de interacción.

## M7. Elegir mapa y reglas en la sala — low
1. [ ] Selector de mapa con miniatura animada (casa-ui, entra y sale animado), recordado por sala.
2. [ ] Reglas opcionales como interruptores (ver Ideas).

## Ideas de reglas y expansiones (para elegir)
- **Bote de Vacaciones**: impuestos y multas van al centro; quien cae en Vacaciones se lo lleva.
- **Dado del Tricitaxi** (tercer dado): avanza al siguiente sin dueño o al siguiente Va y Ven; acelera partidas.
- **Partida con reloj**: al acabar el tiempo gana el mayor patrimonio (bueno para Express).
- **Hacienda** (nivel arriba del hotel): con hoteles en todo el grupo; renta enorme, cara de construir.
- **Viaje en Va y Ven**: al caer en una ruta tuya, pagas $50 y saltas a otra ruta.
- **Temporada de nortes**: carta de evento que baja a la mitad las rentas de un grupo por una vuelta.
- **Hanal Pixán / Noche Blanca**: evento en que el dueño del grupo festejado cobra a todos.
- **Préstamo del banco**: dinero ahora, pagas con interés al pasar por la Salida.
- **Misiones secretas**: cada quien recibe un objetivo (tener 2 Va y Ven, un grupo completo de una zona); cumplirlo da dinero.
- **Equipos 2 vs 2** con dinero separado pero tratos sin costo entre compañeros.

## Orden recomendado
M0 → M7.1 (ya se puede jugar con mapas) → M4 (barato y se nota mucho) → M5 → M2 → M1 → M3 → M6.

## Registro
