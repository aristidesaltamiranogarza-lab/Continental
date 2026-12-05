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

Esquinas (sin personaje, solo el objeto):
- Salida Mérida: tres arcos coloniales blancos con una flecha grande. Salida Clásica: solo la flecha grande.
- Cárcel: unas rejas con un candado.
- Vacaciones Mérida: una palmera con una hamaca. Vacaciones Clásica: una sombrilla de playa.
- Policía: un silbato y una gorra de policía.

## Decidido 4 dic (sesión con el usuario) — LEER PRIMERO
- Personaje de las cartas: dibujos de ChatGPT en BLANCO Y NEGRO (contorno negro grueso, 2–3 grises), FONDO TRANSPARENTE (ChatGPT ya entrega PNG/webp con alfa: usar ese alfa tal cual, NO recortar el blanco), sin recuadro, MEDIO CUERPO (de la cintura para arriba). Referencias del personaje del juego para ChatGPT: arte_ref/personaje_{frente,tres_cuartos,cara}.png.
- Prompt que funcionó (chat nuevo, subir las 3 referencias): ver el bloque "Este es el personaje de mi juego..." + después "hazlo de medio cuerpo, contorno el doble de grueso, objeto más grande y al frente, fondo transparente".
- Aprobado por el usuario: arte_ref/cobrar_medio_original.webp (Cobrar). Recorte listo: arte_ref/cobrar_medio.png.
- Diseño de carta elegido: "A con personalidad" = arte_ref/preview_cobrar.html: blanca #fffdf7 con textura leve, esquina chica (8px), doble filete negro, índices en esquinas (? en Suerte, estrella en Comunidad), título en Alfa Slab One del color del mazo con raya, frase corta en Fraunces, MONTO en grande ("$100 COBRA"), trama de puntos del color del mazo detrás del personaje (personaje 150 px de alto, recortado por el filete de abajo). Reverso a color con etiqueta inclinada blanca y sombra dura. El último ajuste pedido fue "más chiquito" (ya aplicado, falta que diga si así).
- Sigue: 1) confirmar tamaño; 2) pasar ese diseño al juego (cardFx en c_meridaui.js + CSS .mu-cf; mejor en módulo nuevo c_merida_carta.js), con imagen por tipo de efecto (get/pay/go/jail/jf/rep/all/each/back/near) y monto sacado del efecto; fuentes Alfa Slab One + Fraunces desde Google Fonts como Nunito; 3) el usuario genera el resto de las imágenes (lista de cartas arriba), una por efecto; 4) esquinas al final.
- Escrituras: sin dibujos. Nombres del Monopoly original: NO (Claude no los pone); la Clásica usa nombres inventados (se pueden cambiar).

## Personalidad de todo el juego (4 dic) — sale de la carta Cobrar aprobada
Idea en una línea: **juego de mesa de cartón impreso en una imprenta de Mérida, años 50–60**: papel crema, tinta negra, colores planos de mazo, tipos slab gruesos. Serio y con humor seco (el personaje no sonríe; el dinero sí importa). Nada brillante, nada plástico, nada "app".

Reglas que aplican a todo (tablero, sala, paneles, dinero, fichas, avisos):
- **Papel y tinta**: fondo crema #fffdf7 / #f4ecdc con grano leve; tinta #1a1714 para contornos y texto. Contorno negro grueso en lo dibujado (como el personaje).
- **Color = mazo/grupo**: cada grupo de propiedades y cada mazo tiene UN color plano; se usa en franjas, títulos y trama de puntos (halftone). Nunca degradados ni brillos.
- **Imprenta**: doble filete (uno grueso, uno fino) como marco de tarjetas, paneles y escrituras; índices en esquinas como baraja; sombras duras desplazadas (2–4 px, sin desenfoque) en botones, etiquetas y billetes.
- **Tipos**: Alfa Slab One para títulos, montos y números grandes (montos siempre enormes: "$100"); Fraunces para frases cortas. Mayúsculas espaciadas para etiquetas.
- **Material 3D**: madera de nogal (marco y mesa), cartón con lino en el tablero, casas/hotel de madera pintada mate, fichas de metal. Ningún material brillante.
- **Personaje**: B/N, contorno grueso, medio cuerpo, serio; el color lo pone la trama del mazo detrás.
- **Movimiento**: como objetos de papel: cartas que se voltean con peso, billetes que se deslizan, sellos que caen ("PAGADO", "VENDIDO" en tinta inclinada), sin rebotes de caricatura.
- **Mérida**: aparece en detalles (arcos, mosaico de pasta en franjas o reversos, colores de fachada del centro), nunca como postal.

Por pieza:
- Tablero: casillas crema con franja de color y nombre en slab; esquinas con ilustración B/N de contorno grueso; centro con el logotipo tipo sello de imprenta.
- Escrituras: tarjeta con doble filete, franja de color, renta en tabla con números slab; sin dibujo.
- Billetes: papel crema con guilloché sencillo de un color por denominación, número slab enorme, filete doble.
- Paneles/HUD: fichas de papel con doble filete y sombra dura; botones como etiquetas inclinadas (como el reverso de la carta).
- Sala/fin: marcador como hoja de cuentas impresa (renglones, sellos de ganador).

Prompt de estilo para ChatGPT (pegar una vez, luego pedir cada pieza):
> Diseño gráfico para un juego de mesa de comprar propiedades ambientado en Mérida, Yucatán. Estética: juego de cartón impreso en una imprenta mexicana de los años 50–60. Papel crema con grano leve, tinta negra para contornos y texto, colores planos apagados (terracota, verde salvia, azul grisáceo, mostaza, rosa de fachada), trama de puntos tipo halftone, doble filete de imprenta como marco, sombras duras sin desenfoque. Tipografía slab muy gruesa para títulos y números, serif con carácter para frases. Ilustraciones en blanco y negro con contorno negro grueso. Serio, con humor seco; nada brillante, sin degradados, sin brillos, sin emojis, sin estilo de app. Sin nombres ni logotipos de Monopoly.
