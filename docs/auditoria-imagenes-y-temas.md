# Auditoría de imágenes y temas de Rendo Fit

Revisión iniciada el 2 de diciembre de 2026.

## Alcance y criterios

Se inspeccionaron las 108 láminas previas, comparando hombre y mujer y las tres fases de cada movimiento. La revisión considera: equipo correspondiente al nombre, accesorio y agarre, apoyos, recorrido reconocible, encuadre, conexión del cable al accesorio, carcasa de polea unida al bastidor y estabilidad del aparato entre fases. Se distingue el movimiento normal de las placas y palancas del desplazamiento incorrecto de una polea fija. Una polea que sobresale mediante un soporte real no es, por sí sola, un error.

El remo sentado perdía la polea de salida en la fase intermedia: se corrigió en ambos perfiles. En el pull-over con mancuerna la fase final ocultaba casi todo el peso detrás del banco/cabeza: se amplió el encuadre para mostrarlo completo. Las demás láminas masculinas originales se conservaron tras la revisión visual. Las femeninas se someten además a la revisión de contextura descrita más abajo.

## Cobertura de alternativas

Las 43 fichas principales tienen imágenes, pero la revisión de las alternativas encontró variantes sin lámina exacta y asociaciones equivocadas. Se separan 39 variantes adicionales con archivos propios para ambos perfiles: 78 láminas nuevas. Incluyen poleas altas, medias y bajas, agarres y accesorios distintos, máquina frente a peso libre y posiciones sentado/de pie.

Se corrige además la asociación de Pec Deck inverso con aperturas pectorales. Los nombres que mezclaban movimientos distintos se precisan: buenos días con barra, press francés con barra Z, sentadilla búlgara y remo con mancuernas con apoyo pectoral. Los nombres anteriores se reconocen como alias para los registros guardados. Las alternativas siguen disponibles después de elegir una variante nueva.

Las láminas se generan con la herramienta integrada `image_gen`, se revisan y se exportan a JPEG de 1536 × 512, tres cuadros cuadrados. Una primera salida de press francés femenino añadió cables al peso libre y fue descartada; la revisión elimina esos cables y conserva únicamente banco, atleta y barra. Una prensa femenina de pies separados cambió el aparato por una prensa horizontal; se sustituyó por una edición de la referencia de 45 grados. No se usan SVG ni sustituciones de una máquina por otra imagen parecida.

Los archivos finales están en `assets/sprites/verified/` y `assets/sprites/verified/female/`. El conjunto es de 93 láminas por perfil: 43 principales, 39 variantes y 11 calentamientos. Los prompts y las revisiones se guardan en [auditoria-media-prompts.json](auditoria-media-prompts.json).

## Contextura femenina

La revisión adicional abarca las 93 láminas femeninas y sus 279 fases, incluidos los calentamientos. Se encontraron diferencias de volumen y definición en hombros, brazos y piernas: algunas referencias antiguas y nuevas mantenían deltoides, bíceps o cuádriceps demasiado marcados para el estilo solicitado.

Se uniformiza toda la colección con una referencia de mujer adulta de complexión fitness natural y esbelta, brazos y piernas de contorno suave, sin hipertrofia, estrías musculares ni venas destacadas. Se mantienen la indumentaria, las proporciones naturales y la identidad en las tres fases. Las ediciones usan cada lámina como referencia principal para conservar el equipo, los apoyos, los agarres y las posiciones; la segunda referencia guía solamente la contextura. El criterio es una preferencia visual de esta aplicación. Se revisan las salidas nuevas y sus correcciones: se eliminan también los márgenes y separadores blancos introducidos en algunas láminas, conservando el fondo azul oscuro.

## Colores y calculadora

Las tarjetas de Variar ejercicio, sus distintivos, las cajas de calculadora, los resúmenes de descanso y las ventanas de modos de serie, RIR y cadencia usan las variables de la paleta. Se eliminan los fondos de azul oscuro y los textos claros fijos de esas superficies. También se corrigen tarjetas de medidas del perfil, resúmenes, resultados, medallas y avisos. Los escenarios de las imágenes mantienen el fondo oscuro propio de la ilustración. Los colores que identifican pesos de discos quedan limitados a sus bordes; los textos y fondos siguen el tema.

La calculadora también mostraba propiedades inexistentes como `undefined`. Se corrigen el total cargable, el peso por lado y las repeticiones; se añade el encabezado de la cuarta columna. Si los discos no permiten obtener el peso solicitado, se informa la diferencia. Si el peso es menor que la barra, se indica. Los niveles de polea dependen de la máquina: no se presenta una conversión universal de kilogramos a niveles.

## Verificación

- La auditoría de medios comprueba los archivos reales, dimensiones JPEG, parejas hombre/mujer, caché offline y referencias de todas las alternativas de las fichas principales.
- La calculadora tiene pruebas de carga exacta, carga no representable con discos, barra mínima, cero kg y repeticiones visibles.
- El recorrido en Chromium revisa Variar ejercicio, calculadora, descanso, modo de serie, RIR y cadencia en las cuatro paletas y Día/Noche: 48 combinaciones. Comprueba superficies del tema, contraste con axe, textos inválidos y desbordamientos.
- Se revisan además otras ventanas en escritorio: 136 comprobaciones de estados iniciales y medallas pobladas. El conjunto cubre 20 ventanas distintas, con algunas verificadas también en móvil. Sin incidencias de contraste o superficies antiguas en la última ejecución.
- Se recorren Hoy, entrenamiento, Progreso, Ajustes con sus herramientas desplegadas y Perfil en móvil: 40 combinaciones de pantalla/paleta/modo. Se corrigen los contrastes de las tarjetas de medidas; la última ejecución queda sin incidencias ni desbordamientos.
- En Chromium se seleccionan, abren en el visor y restauran las 78 variantes nuevas de ambos perfiles. Se comprueban descarga real, dimensiones y animación de tres fotogramas.
- `npm test` pasa las 63 suites principales y todas las comprobaciones adicionales de medios, catálogo, perfil, interfaz, paletas, notas, sueño, intercambio y calculadora. No se ejecutan builds ni sincronizaciones de Android.

Los 186 archivos finales y sus hashes SHA-256 quedan registrados en [el manifiesto de revisión](auditoria-media-manifest.json). Chromium decodifica correctamente los 186 JPEG y el control final no detecta bordes blancos.

Capturas del tema azul de día: [Variar ejercicio](auditoria-variar-dia.png), [calculadora](auditoria-calculadora-dia.png) y [descanso](auditoria-descanso-dia.png). En violeta de noche: [Variar ejercicio](auditoria-variar-noche.png), [calculadora](auditoria-calculadora-noche.png) y [descanso](auditoria-descanso-noche.png).

## Referencias de la revisión

- [ACE: remo sentado](https://www.acefitness.org/resources/everyone/exercise-library/48/seated-row/).
- [Life Fitness: diagrama de montaje y recorrido de cable de Lat Pull/Low Row](https://s3-us-west-2.amazonaws.com/files-hydra/Life%20Fitness/Diagrams/Manuals/FSLR.PDF).
