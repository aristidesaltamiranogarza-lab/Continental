# Mérida en Venta: arte de cartas (M3)

Dos ediciones con el mismo estilo de dibujo; cambia solo lo que se ilustra. Nada se sube sin aprobar la vista previa.

## Estilo (fijo para todo)
- Ilustración plana minimalista, trazo limpio, sin texto ni letras dentro de la imagen.
- Paleta cálida y apagada (la de ui.css: crema, nogal, terracota, verde salvia); fondo liso crema #f4ecdc.
- Un solo motivo centrado en un panel de esquinas redondeadas; 1–2 objetos como mucho. Sin rayos, confeti, brillos ni adornos.
- Luz suave de arriba a la izquierda, sombras planas en un solo tono.
- Formato: cuadrado 1024 px, se baja a 256 px (webp) para el juego. Las cartas siempre nítidas: nada de detalle fino que se pierda a 128 px.

## 1. Escrituras: SIN dibujos (decidido 4 dic); solo texto y franja de color. Lo de abajo queda descartado.
Prompt base (cambiar solo [LUGAR] y [MOTIVO]):
> Ilustración plana minimalista de [MOTIVO] que representa [LUGAR], un solo objeto centrado en un panel redondeado sobre fondo crema liso #f4ecdc, paleta cálida apagada (crema, nogal, terracota, verde salvia), sombras planas de un tono, sin texto, sin personas, sin adornos, estilo de juego de mesa moderno.

- Mérida / Yucatán / México: [MOTIVO] = lo que identifica al lugar (fachada, iglesia, faro, pirámide, mercado). Una por nombre de TEMAS en merida_data.js.
- Clásica: [MOTIVO] = el objeto que dice el nombre inventado (molino, pozo, farol, reloj, fuente, ópera, palmas, lago, cedros...). Nunca edificios ni marcas del juego original.
- Archivo: `modelos/merida/escrituras/<tema>_<grupo>_<i>.webp`.

## 2. Suerte y Comunidad (CARTA2D, en código)
- Regla de cartas del usuario: el personaje (AV2D.retrato) en panel redondeado + 1–2 objetos. Se dibujan en c_carta2d.js (CARTAS/POSES), no con imágenes.
- Una ilustración por tipo de efecto, compartida por las dos ediciones: avanzar (camina), cobrar (billete), pagar (cartera vacía), cárcel (rejas), salir libre (llave), reparaciones (martillo), cumpleaños (pastel), regresar (flecha atrás).
- El texto de la carta cambia por edición (campo `tc` en CARDS para la Clásica); el dibujo no.

## 3. Esquinas del tablero
- Mérida: Salida en Plaza Grande (arcos), Cárcel con rejas, Vacaciones en la playa (palmera), Policía (silbato).
- Clásica: Salida con flecha, Cárcel con rejas, Vacaciones (sombrilla), Policía (silbato).
- Se pintan sobre el tablero horneado (MTAB) con los mismos íconos de trazo de MIC si la ilustración no llega.

## Orden
1. Vista previa de 2 cartas de Suerte/Comunidad (CARTA2D, en código) → aprobación del look.
2. El resto de los efectos.
3. Esquinas al final.

## Prompts para ChatGPT (Suerte/Comunidad y esquinas)
Primero se pega el ESTILO una vez en el chat; después cada línea por separado, en el mismo chat para que todas salgan iguales.

ESTILO:
> Vas a hacer ilustraciones para las cartas de un juego de mesa. Todas con el mismo estilo: ilustración plana minimalista, trazo limpio, fondo crema liso (#f4ecdc), colores cálidos apagados (crema, café nogal, terracota, verde salvia, azul grisáceo), sombras planas de un solo tono, sin texto ni letras, sin rayos, confeti, brillos ni adornos. Cuadrado. El personaje es siempre el mismo: cabeza grande, cuerpo redondeado sin esquinas, ojos óvalos oscuros sin brillo, sin chapitas, pelo mate café oscuro, expresión seria (nada tierno), sudadera verde salvia. Va dentro de un panel de esquinas redondeadas con uno o dos objetos como mucho.

Cartas (una por imagen):
1. Avanzar: el personaje caminando decidido hacia la derecha, con una flecha grande en el piso.
2. Cobrar: el personaje sosteniendo un fajo de billetes con las dos manos.
3. Pagar: el personaje mostrando una cartera vacía, abierta.
4. Cárcel: el personaje detrás de unas rejas, con los brazos cruzados.
5. Salir libre: el personaje sosteniendo una llave grande.
6. Reparaciones: el personaje con un martillo junto a una casita.
7. Cumpleaños: el personaje con un pastel con una vela.
8. Regresar: el personaje caminando hacia atrás, con una flecha que apunta a la izquierda.
9. Cobro a todos / pagar a todos: el personaje con una bolsa de monedas.
10. Transporte: el personaje esperando junto a un tren pequeño.

Esquinas (5 dic: mismo estilo B/N de las cartas, con personaje de cuerpo completo; el texto y el giro diagonal los pone el código):
Chat nuevo, subir arte_ref/personaje_{frente,tres_cuartos,cara}.png y pegar:
> Este es el personaje de mi juego de mesa (te subo 3 referencias). Vas a dibujar las 4 esquinas del tablero con el mismo estilo de mis cartas: blanco y negro, contorno negro grueso y parejo, solo 2 o 3 grises planos, sin degradados ni texturas, FONDO TRANSPARENTE, sin recuadro ni marco, sin texto, letras ni números, sin rayos, confeti, brillos ni adornos. Imagen cuadrada, el dibujo centrado ocupando casi todo el cuadro, formas grandes y simples que se entiendan aunque se vea muy chico. El personaje igual que en las referencias: cabeza grande, cuerpo redondeado sin esquinas, ojos óvalos negros sin brillo, sin chapitas, pelo mate, expresión seria (nada tierno), de cuerpo completo. Te iré pidiendo una por una.
Luego, una por mensaje:
1. Salida Clásica: el personaje arrancando a correr hacia la derecha, inclinado hacia adelante, sobre una flecha gruesa y grande pintada en el piso que apunta a la derecha.
1b. Salida Mérida: lo mismo, con tres arcos coloniales sencillos detrás (portales de una plaza), más bajos que el personaje para que no lo tapen.
2. Cárcel: una ventana cuadrada con rejas gruesas; el personaje detrás, agarrando dos barrotes con las manos, cara de fastidio. Un candado grande colgando al frente.
3. Vacaciones Clásica: el personaje sentado en una silla de playa bajo una sombrilla, con lentes oscuros, relajado pero serio.
3b. Vacaciones Mérida: el personaje acostado en una hamaca colgada entre dos palmeras, con lentes oscuros.
4. Policía: el personaje con gorra de policía y un silbato en la boca, señalando con el brazo extendido hacia la izquierda.
Arreglos que suelen hacer falta: "en blanco y negro, solo grises", "mismo dibujo con fondo transparente", "más simple, menos detalles", "que el personaje sea igual a las referencias".

## Casillas de la edición Mérida (5 dic, prompts para ChatGPT)
CFE y JAPAY ya llevan su logo (modelos/merida/cfe.webp y japay.webp). Faltan los íconos de las demás casillas, del mismo tipo que los de la Clásica (clasico-ficha-*.png): un objeto solo, plano, contorno negro, fondo transparente. Guardar en arte_ref/ con el nombre de cada línea.
Chat nuevo; pegar primero el ESTILO y después una línea por mensaje:
> Vas a dibujar íconos para las casillas de un tablero de juego de mesa ambientado en Mérida, Yucatán. Todos con el mismo estilo: un solo objeto centrado, ilustración plana, contorno negro grueso y parejo, 2 o 3 colores planos de esta paleta (terracota #c4572e, verde salvia #7a9a6a, amarillo maíz #e8b84a, azul grisáceo #4f6d8a, crema #f4ecdc), sin degradados, texturas, brillos ni sombras, sin texto, letras ni números, FONDO TRANSPARENTE, sin recuadro ni marco. Imagen cuadrada, el objeto ocupa el 70% del ancho. Que se entienda a tamaño muy chico.
1. merida-suerte.png: un signo de interrogación grande y grueso, terracota, con un pequeño sombrero de jipi blanco encima ladeado.
2. merida-comunidad.png: un huacal de madera de mercado lleno de naranjas y una piña asomando.
3. merida-predial.png: la fachada de una casita colonial yucateca (puerta y dos ventanas altas con arco, pared amarillo maíz) con un recibo de papel enrollado al frente.
4. merida-sat.png: un recibo largo de papel con borde dentado y una pila de monedas al lado.
5. merida-gas.png: un cilindro de gas LP de 30 kg, gris azulado, con su válvula arriba.
6. merida-mazo-s.png (dorso de las cartas de Suerte): el mismo signo de interrogación con sombrero, más grande, sobre una trama sencilla de grecas mayas en terracota claro. Esta sí lleva fondo, rectangular vertical 5:7.
7. merida-mazo-c.png (dorso de Comunidad): el huacal de naranjas, más grande, sobre la misma trama de grecas en verde salvia claro. Rectangular vertical 5:7.
Esquinas: las de arriba (Salida Mérida, Cárcel, Vacaciones Mérida, Policía), con el personaje.
Arreglos que suelen hacer falta: "más simple, que se lea en chiquito", "mismo dibujo con fondo transparente", "contorno más grueso", "sin sombras".

## Decidido 4 dic (sesión con el usuario) — LEER PRIMERO
- Personaje de las cartas: dibujos de ChatGPT en BLANCO Y NEGRO (contorno negro grueso, 2–3 grises), FONDO TRANSPARENTE (ChatGPT ya entrega PNG/webp con alfa: usar ese alfa tal cual, NO recortar el blanco), sin recuadro, MEDIO CUERPO (de la cintura para arriba). Referencias del personaje del juego para ChatGPT: arte_ref/personaje_{frente,tres_cuartos,cara}.png.
- Prompt que funcionó (chat nuevo, subir las 3 referencias): ver el bloque "Este es el personaje de mi juego..." + después "hazlo de medio cuerpo, objeto más grande y al frente, fondo transparente".
- Aprobado por el usuario: arte_ref/cobrar_medio_original.webp (Cobrar). Recorte listo: arte_ref/cobrar_medio.png.
- Diseño de carta elegido: "A con personalidad" = arte_ref/preview_cobrar.html: blanca #fffdf7 con textura leve, esquina chica (8px), doble filete negro, índices en esquinas (? en Suerte, estrella en Comunidad), título en Alfa Slab One del color del mazo con raya, frase corta en Fraunces, MONTO en grande ("$100 COBRA"), trama de puntos del color del mazo detrás del personaje (personaje 150 px de alto, recortado por el filete de abajo). Reverso a color con etiqueta inclinada blanca y sombra dura. El último ajuste pedido fue "más chiquito" (ya aplicado, falta que diga si así).
- Sigue: 1) confirmar tamaño; 2) pasar ese diseño al juego (cardFx en c_meridaui.js + CSS .mu-cf; mejor en módulo nuevo c_merida_carta.js), con imagen por tipo de efecto (get/pay/go/jail/jf/rep/all/each/back/near) y monto sacado del efecto; fuentes Alfa Slab One + Fraunces desde Google Fonts como Nunito; 3) el usuario genera el resto de las imágenes (lista de cartas arriba), una por efecto; 4) esquinas al final.
- Escrituras: sin dibujos. Nombres del Monopoly original: NO (Claude no los pone); la Clásica usa nombres inventados (se pueden cambiar).

## Estilo del juego (decidido 4 dic, sobre arte_ref/preview_juego.html)
- [x] (5 dic, c_merida_clasica.js MCLA) Clásico: opción A en todo (casillas con franja lisa, escritura completa, panel con doble filete y botones con sombra dura, marcador como hoja de cuentas).
- Avisos: sellos de tinta que caen (VENDIDO, PAGADO...), con sonido. En diseño: arte_ref/preview_sellos.html.
- [x] (5 dic, en el juego: MDIN papel()) Billetes: opción B (papel pastel por valor, tinta negra, círculo centrado con el número; 50 lila, 100 amarillo, 500 naranja #f7a24a), en arte_ref/preview_billetes.html. Los mismos en Clásica y Mérida: nada de Mérida en ellos (dice solo "Banco").
- Ilustración en la carta (arte_ref/preview_carcel.html): el personaje siempre a la misma escala y centrado. Cada imagen trae 3 medidas en px de la imagen: hx (centro de la cabeza), ey (altura de los ojos), hw (ancho del pelo; la distancia entre ojos no sirve porque ChatGPT la cambia); la carta escala para que la cabeza mida 76 px, centra hx en el panel (se corre si un objeto se saldría) y pone los ojos a la misma altura (data-oy si algo se corta abajo). Sin mix-blend (las caras quedan blancas). Las barras de la cárcel se desvanecen arriba.
- Excepción: las cartas de moverse (Avanzar, Regresar) van de cuerpo completo, más chicas (cabeza de 57 px, data-oy 76), para que se vean el paso y la flecha.
- Reparaciones: la del casco con el carrito de casitas (reparar2_original.webp), de cuerpo completo como las de moverse (cabeza 54 px).
