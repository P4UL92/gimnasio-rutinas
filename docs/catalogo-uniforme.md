# Catálogo uniforme de ejercicios

Actualización del 18 de noviembre de 2026. Se sustituyeron las **17 referencias de ejercicios que aún usaban láminas antiguas** y se incorporaron **12 movimientos nuevos** al catálogo. El catálogo activo contiene **43 ejercicios**, todos con el mismo formato rasterizado y una ficha específica del equipo mostrado.

## Imágenes

Todas las secuencias usan una fila de tres fotogramas cuadrados: JPEG de 1536 × 512, con celdas de 512 × 512. Mantienen atleta con camiseta gris, fondo azul oscuro y cámara fija dentro de cada secuencia. Se revisaron las salidas generadas y se volvió a generar la abducción en polea para conservar la tobillera en la misma pierna.

La carpeta `assets/sprites/verified/` contiene **54 láminas**: 43 ejercicios y 11 calentamientos. Tamaño conjunto aproximado: 4,73 MB. Las series de aproximación reutilizan la secuencia del ejercicio correspondiente. El catálogo y los calentamientos activos no apuntan a las antiguas hojas de dos filas. Los archivos anteriores se conservan como recursos históricos sin uso en el catálogo.

Los prompts exactos están en `exercise-media-prompts.json` y los 29 trabajos de esta ampliación se describen en `uniform-media-jobs.json`. Todas las imágenes se crearon mediante la herramienta integrada `image_gen`; después se exportaron a JPEG para su uso local y offline.

## Ejercicios incorporados

1. Jalón al pecho con agarre amplio en polea.
2. Remo con mancuerna a una mano.
3. Pull-over con mancuerna en banco.
4. Curl de bíceps en máquina Scott.
5. Press de pecho con mancuernas en banco plano.
6. Sentadilla goblet con mancuerna.
7. Zancadas estáticas con mancuernas.
8. Elevación lateral en polea baja.
9. Pull-through en polea baja con cuerda.
10. Aducción de cadera en polea baja.
11. Abducción de cadera en polea baja.
12. Press de hombros con mancuernas sentado.

## Uso

En el día actual de entrenamiento, abre **Opciones del Día → Agregar Ejercicio**. Busca por nombre, músculo o equipo y selecciona una ficha. Se cargan nombre, músculo, equipo, modo de carga y secuencia visual. Puedes tocar la imagen para abrir el visor de fases, ajustar carga, series y repeticiones, y pulsar **Guardar Cambios** para incorporar el ejercicio al día elegido.

Los ejercicios nuevos están disponibles en el catálogo; su incorporación a la rutina se guarda mediante ese formulario. Las alternativas de sustitución usan las nuevas referencias cuando existe una correspondencia de movimiento y equipo. Las variantes sin una ficha exacta siguen mostrando el aviso de referencia no disponible.

## Verificación

- Las 63 suites de la aplicación pasan con el catálogo uniforme.
- La auditoría de medios comprueba los 36 ejercicios de la rutina, 24 pasos de calentamiento, 43 fichas y los 54 JPEG reales con sus dimensiones.
- Las pruebas del catálogo comprueban búsqueda sin distinción de tildes o mayúsculas, selección, previsualización, guardado, persistencia, cancelación y conservación de los demás días.
- El navegador confirmó 43 opciones, filtro de sentadilla goblet, carga automática de datos, animación y visor de fases. Se corrigió el desbordamiento del formulario: ancho visible y desplazable de 503 px.
- Caché offline v16 actualizada. `git diff --check` sin errores. No se ejecutaron empaquetados Android ni se publicaron los cambios en GitHub.
