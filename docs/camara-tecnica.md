# Viabilidad de una pantalla de revisión de técnica

> Documento histórico de investigación previo a la integración. Para el estado actual, consultar [la función de cámara implementada](camara-integrada.md). Las referencias a ausencia de cámara en este documento describen la versión anterior.

## Resultado de la comprobación

Gemma 4 E2B admite entrada visual. La [documentación de Gemma 4](https://gemma.ai/models/gemma-4/) contempla imágenes y vídeo; [LiteRT-LM Android](https://developers.google.com/edge/litert-lm/android) permite enviar imágenes con `Content.ImageBytes` o `Content.ImageFile` y configurar `visionBackend`. Se inspeccionó además el AAR **0.19.1 que usa Rendo Fit**: existen `Content.ImageBytes(byte[])`, `Contents.of(Content...)` y `EngineConfig.getVisionBackend()`. Por tanto, la viabilidad no depende solo de una descripción comercial del modelo.

**Estado real de la aplicación:** el motor actual se inicializa con backend CPU y `visionBackend=null`, admite un máximo configurado de una imagen pero solo recibe texto. No hay permiso de cámara, captura ni pantalla de revisión visual. Las pruebas de inferencia aprobadas acreditan conversación, no análisis de técnica. Este documento define la implementación recomendada; no activa una cámara ni entrega resultados visuales ficticios.

La cámara es un recurso controlado por la aplicación y por el permiso de Android. El modelo no la abre por sí mismo: la app captura imágenes, decide cuáles procesar y las entrega al motor. La API de imágenes de LiteRT-LM tampoco equivale a recibir automáticamente un vídeo continuo. La [guía de vídeo de Gemma](https://gemma.ai/get-started/capabilities/video/) demuestra otra vía de integración; sus ejemplos no se pueden trasladar sin más al puente Android existente.

## Arquitectura recomendada

1. **Captura nativa:** CameraX, vista previa y selección del ejercicio ya conocido por la sesión. Permiso solo cuando el usuario abre esta función. La app debe gestionar permiso denegado, ausencia de cámara, cambio frontal/trasera, rotación y regreso desde segundo plano.
2. **Postura y movimiento:** MediaPipe Pose Landmarker para obtener puntos corporales y su confianza. El [SDK oficial](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker) contempla imagen, vídeo y flujo en vivo, con 33 puntos. Se construirían reglas específicas y validadas para cada ejercicio, fases y repeticiones. Las coordenadas estimadas no certifican por sí mismas una ejecución correcta ni un diagnóstico.
3. **Explicación mediante Gemma:** al terminar una captura breve o una serie, entregar observaciones estructuradas y, si la ruta visual se valida, un pequeño conjunto ordenado de imágenes. Gemma explica qué se ve, qué no se puede evaluar y qué observaciones revisar. Los contadores y umbrales de movimiento deben proceder del detector y de reglas verificadas, no de números inventados por el chat.

No se recomienda depender de una consulta generativa por cada fotograma. La latencia, memoria y calentamiento deben medirse; las pruebas de texto actuales no proporcionan un objetivo de velocidad para visión. Una fotografía puede mostrar una postura, pero no acredita toda una repetición, su ritmo o el recorrido bajo carga. La detección de postura también pierde información con oclusiones, perspectiva, equipo que tapa el cuerpo o encuadre incompleto.

Para cámara continua, [CameraX ImageAnalysis](https://developer.android.com/media/camera/camerax/analyze) permite trabajar con una vista previa y analizar fotogramas en un ejecutor independiente. La configuración propuesta conserva solo el último fotograma cuando el analizador se retrasa (`STRATEGY_KEEP_ONLY_LATEST`) y libera cada `ImageProxy` en `finally`. MediaPipe usaría modo `LIVE_STREAM`, marcas de tiempo crecientes y un resultado asíncrono. Una máquina de estados por ejercicio detectaría fases y contaría solo ciclos completos con visibilidad suficiente; se necesitan umbrales e histéresis validados, no un ángulo universal para todos los movimientos. Las explicaciones de Gemma se actualizarían con resúmenes, sin acumular consultas por cada imagen.

## Prueba técnica realizada

Se ejecutó `node research/probe_pose.cjs` con **MediaPipe Tasks Vision 1.3.0**, modelo Pose Landmarker Lite y backend CPU/WASM, con los archivos descargados de las fuentes oficiales y verificados por checksum. En la repetición registrada detectó los 33 puntos en los 30 fotogramas procesados; la mediana, excluido el primero, fue de **66,8 ms** y el percentil 95 de **91,2 ms**. Son mediciones de un navegador de escritorio.

La entrada fue **una misma fotografía oficial repetida**, en modo VIDEO con tiempos crecientes. No se accedió a una cámara ni se examinó una ejecución real. La prueba acredita carga e inferencia local del detector y una ruta de procesamiento temporal; no acredita precisión de correcciones, conteo de repeticiones ni FPS de Android. La primera medición exploratoria y la repetición tuvieron tiempos distintos, por lo que no se ofrece una velocidad garantizada. El resumen está en `docs/camara-prueba-postura.json`; los pesos y la foto de prueba quedan fuera de Git y de la distribución de Rendo Fit.

Para reproducir se requiere `npm ci` y Chromium de Playwright (`npx playwright install chromium`). El script descarga sus propios recursos públicos en `.git/native-validation/pose-proof/`, comprueba sus hashes y cierra navegador y servidor incluso si ocurre un error. No modifica las ilustraciones de los ejercicios ni habilita una función de cámara en el producto.

## Pantalla propuesta: «Revisar técnica»

Se accedería desde el ejercicio actual y desde Asistente, conservando las cuatro secciones principales de navegación.

- **Preparación:** ejercicio seleccionado, vista recomendada y guía de encuadre; aviso si no se detecta el cuerpo o no hay visibilidad suficiente.
- **Captura:** cámara visible, comenzar/detener, repetir captura y salir. Un clip corto sería una elección inicial para validar, sin prometer análisis instantáneo.
- **Resultado:** pocas observaciones concretas, momentos de la captura a los que se refieren, limitaciones y opción de repetir. Si no hay evidencia suficiente, debe decirlo y evitar una calificación de «correcto».
- **Durante la serie:** solo indicaciones que hayan demostrado fiabilidad con el detector y las reglas correspondientes. No se propone supervisión clínica ni órdenes automáticas para aumentar cargas.

La primera versión debería limitarse a unos pocos ejercicios y ángulos validados. Reconocer una máquina desconocida por foto es otra función y no debe confundirse con revisar la ejecución de un ejercicio ya seleccionado.

## Trabajo necesario antes de implementarla como función validada

- Añadir captura y permisos Android, cerrar cámara/micrófono —sin solicitar audio si no se usa— y liberar recursos al salir, cancelar o pasar a segundo plano.
- Crear un modo visual del motor coordinado con el chat, sin cargar dos motores grandes innecesariamente. La guía Android muestra GPU/NPU para visión; hay que probar la ruta disponible con el bundle fijado y SDK 0.19.1, incluida la segunda consulta y las cancelaciones. No se presume compatibilidad visual por haber aprobado el backend CPU de texto.
- Limitar bytes, dimensiones y cantidad de imágenes; usar bytes o archivos privados controlados por la app, sin aceptar rutas arbitrarias desde el puente. Ajustar contexto y máximo de imágenes según pruebas de memoria.
- Seleccionar y fijar la dependencia de postura y sus pesos, conservar sus licencias y comprobar compatibilidad con las bibliotecas nativas existentes y páginas de 16 KB.
- Crear datos de evaluación con ejecuciones reales y criterios revisados por profesionales, con autorización de los participantes. Las ilustraciones actuales de ejercicios no bastan para entrenar o certificar un corrector de técnica. Evaluar personas, ropa, iluminación, máquinas y ángulos diversos, incluidos fallos de visibilidad y falsas alarmas.
- Actualizar la política y la declaración de la tienda para la cámara y el tratamiento visual. Propuesta de privacidad: procesamiento local, sin conservación ni envío por defecto, indicador de cámara activo y eliminación de capturas temporales. No reutilizar fotos para entrenamiento sin una decisión separada e informada.

Con emuladores se pueden probar permisos, pantallas, capturas sintéticas, cancelación, borrado y, cuando el backend emulado lo admita, inferencia visual. Eso no acredita precisión de correcciones ni rendimiento de cámara continua en todos los teléfonos. La restricción de probar solo con emuladores se mantiene.
