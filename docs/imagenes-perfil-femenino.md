# Imágenes para el perfil femenino

El catálogo incluye 93 láminas femeninas: 43 ejercicios principales, 39 variantes específicas y 11 calentamientos. Cada JPEG mide 1536 × 512 px y contiene tres fotogramas cuadrados de la misma persona, con el ejercicio, equipo, agarre y posiciones de su referencia masculina.

Se generaron mediante edición con la herramienta integrada `image_gen`. Los originales masculinos permanecen en `assets/sprites/verified/`; sus equivalentes femeninos están en `assets/sprites/verified/female/`, con los mismos nombres. El [registro de prompts](female-media-prompts.json) identifica la referencia, el destino y el prompt de cada lámina.

El campo `gender` del perfil guardado selecciona la versión: `female` usa las nuevas láminas y `male` o un perfil sin configurar conserva las originales. La elección se aplica al entrenamiento, calentamiento, series de aproximación, alternativas con referencia disponible, catálogo y visor técnico. Los movimientos sin referencia siguen sin mostrar una imagen inventada.

Las secuencias continúan usando tres fotogramas rasterizados mediante CSS. La caché v26 incluye ambos conjuntos para su uso sin conexión.

Validación: `npm test` comprueba las dimensiones y el formato JPEG real, la correspondencia de los 93 nombres entre ambos conjuntos, la caché sin conexión, los 43 ejercicios, los 11 calentamientos y el cambio de perfil en el entrenamiento, catálogo, visor y calentamiento.

La revisión posterior uniformiza la contextura femenina con una complexión fitness natural y sin musculatura voluminosa o marcada. Incluye las tres fases de las 93 láminas. Los prompts de esta revisión y los criterios mecánicos se documentan en la [auditoría de imágenes y temas](auditoria-imagenes-y-temas.md).
