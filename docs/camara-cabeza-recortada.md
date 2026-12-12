# Cabeza recortada y ejercicios de perfil

La cabeza ya no es un requisito global para medir codos, rodillas o torso. Los perfiles corporales descartan las once coordenadas faciales de Pose Landmarker antes de enviarlas a la interfaz y sus cálculos no las utilizan. El dibujo también las excluye. Una cabeza fuera del encuadre no se sustituye por puntos estimados sobre el hombro o la camiseta; los segmentos corporales visibles conservan su análisis.

Los tres perfiles de encogimientos, que ya requerían vista frontal, sí dependen de la cabeza. Solo en ellos se inicializa BlazeFace short range, localmente, sobre un recorte de la imagen actual. La detección debe corresponder a la región del candidato, superar confianza 0,65 y conservar sus puntos dentro del encuadre. Se devuelven únicamente nariz y ambos tragos estimados por ese detector independiente, asociados a los lados del cuerpo. No se reutilizan las coordenadas faciales originales de Pose Landmarker. Una detección ausente, ambigua, recortada o insuficiente descarta los puntos de cabeza y suspende esa medición. Perder la verificación reinicia su calibración y elimina la corrección activa; no se conserva una cabeza de un fotograma anterior.

Esta separación evita exigir un rostro frontal a los ejercicios de perfil. El verificador facial no se ejecuta en sus sesiones. No se añade una opción ni un paso de registro. La comprobación no identifica personas, no graba imágenes y no utiliza servicios externos. El consentimiento de cámara, detener, salir y segundo plano mantienen el mismo comportamiento.

La actualización PWA espera a que se cierren las pantallas de la versión anterior antes de activar su caché. Así no se combina un motor anterior con el nuevo protocolo del Worker durante una sesión abierta. La prueba de distribución comprueba espera, activación al reabrir y conservación del perfil.

## Evidencia

El [informe reproducible](camara-cabeza-recortada-2026-12-12.json) compara las geometrías y conteos de quince clips anteriores: los ángulos comparables no cambian y los conteos coinciden. El Worker de producción conserva cinco repeticiones en el jalón lateral y dos ciclos aceptados en Hack. En la toma de polea con cabeza fuera de imagen, antes se emitían coordenadas faciales no verificadas en 41 paquetes; ahora no sale ninguna coordenada de cabeza. Al forzar el verificador sobre sus 70 fotogramas tampoco se autoriza ninguna cabeza ni corrección basada en ella.

En la grabación frontal de encogimientos se obtienen 83 verificaciones entre los 83 fotogramas con una sola persona detectada. Los diez restantes, con varias detecciones, se rechazan. Esto es un control de presencia, no una etiqueta experta de calidad de ejecución ni una estimación de precisión general. Un control fotográfico frontal seguido por un recorte que elimina la cabeza prueba también que no sobrevive una detección anterior. Se ejecuta en el Worker real, en distribución ofuscada sin conexión y en las pruebas Android. La fotografía y los videos no se incluyen en la app.

Las investigaciones anteriores descartaron usar un detector facial como puerta global del seguimiento corporal: ese criterio eliminaba tomas válidas de perfil. El cambio actual limita su uso a las mediciones frontales que realmente necesitan cabeza. No convierte la revisión orientativa en una certificación biomecánica.

## Validación Android final

El [informe nativo](android-camara-cabeza-2026-12-12.json) registra el APK protegido de `85a48aa`: 52 comprobaciones generales por versión en Android 13, 14, 15, 16 y 17, y trece controles de cámara por versión en Android 13 y 15, todos satisfactorios. Incluyen la comprobación con imagen frontal seguida de cabeza recortada, sin conexión, además de geometría de perfil, detener, Atrás y segundo plano. Android 11 comprueba únicamente el aviso para WebView antiguo. Gemma también superó inferencia real sin conexión, cancelación y liberación del motor en una prueba separada del mismo núcleo de cámara.

Se conservan los fallos de la primera ejecución: Android 14 y Gemma quedaron bloqueados por un ANR de Pixel Launcher; Android 15 perdió la conexión ADB durante el último control y su causa no quedó establecida. La ejecución final con el APK registrado pasó todos los casos. No se atribuye ese éxito a un cambio de umbrales ni se ocultan los intentos anteriores. El archivo local `artifacts/native-apk/app-debug.apk` corresponde exactamente al APK probado, SHA-256 `40f901b3c8f7f193eb1c5e8d268f7c4bdc8934e23cb8ae43e79864d42b224689`, de uso de pruebas y sin firma de producción.

## Reproducción

```powershell
npm run test:technique
npm run test:release
$env:RENDO_TRACE_SUFFIX='-head-v2'
node research/audit_real_motion.cjs commons-lat-pulldown commons-hack-segment wger-137 wger-129
$env:RENDO_FORCE_HEAD='1'
$env:RENDO_TRACE_SUFFIX='-head-required-v2'
node research/audit_real_motion.cjs wger-137
node research/validate_head_framing.cjs
```

Los videos deben descargarse y verificarse con el manifiesto de investigación. Las trazas anteriores se conservan para la comparación; los sufijos evitan sobrescribirlas. Las pruebas de geometría sintética indican expresamente qué cabeza se considera observada. Las pruebas de imagen pasan por los dos modelos reales.

BlazeFace float16 v1 se distribuye sin modificaciones y con SHA-256 `b4578f35940bf5a1a655214a1cce5cab13eba73c1297cd78e1a04c2380b0152f`. Sus créditos y Apache License 2.0 están en la app. Su [ficha oficial](https://storage.googleapis.com/mediapipe-assets/MediaPipe%20BlazeFace%20Model%20Card%20%28Short%20Range%29.pdf) describe el uso de rostros prominentes y las limitaciones de orientación y escala. MediaPipe 1.3 consume el inicializador WASM al crear una tarea: el segundo detector usa una copia idéntica del cargador con otra URL local, reutilizando el mismo binario WASM, para que ambos inicializadores funcionen también sin conexión.
