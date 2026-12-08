# Intro de Rendo Fit

La intro de arranque conserva `assets/icons/icon-512.png`. Un arco y dos formas que evocan discos convergen en el logo, seguidos por el nombre y «Tu ritmo. Tu progreso.». La animación usa transformaciones y opacidad, sin SVG ni modificaciones de las imágenes de ejercicios.

Dura aproximadamente 1,05 segundos desde una oportunidad de renderizado; dispone de salida de seguridad, botón «Omitir intro», Escape/Atrás y cierre al pasar a segundo plano. Se muestra una vez por sesión. Se omite cuando el sistema o los ajustes de la app solicitan movimiento reducido. El formulario inicial espera a que termine, sin saltarse la petición de nombre.

Se eligió animación local para evitar depender de la descarga y decodificación de un vídeo durante el arranque y mantener los colores de cada tema. [Android recomienda una animación de icono breve, de hasta unos 1.000 ms, y permitir terminarla cuando la app está lista](https://developer.android.com/develop/ui/views/launch/splash-screen). La intro web no reemplaza el splash del sistema operativo.

Se preparó en la sesión de Brave el proyecto [Rendo Fit — Intro en Google Flow](https://flow.google.com/project/929b1ca9-cac4-4f49-a67f-139f31ae314f), con vídeo vertical, 720p, tres segundos y una salida. No se inició la generación ni se consumieron créditos: el controlador de Windows no pudo dirigir entradas al selector nativo de archivos. Quedó un selector pendiente; el usuario puede cerrarlo con «Cancelar». El clip de Flow no forma parte del paquete ni se presenta como generado.

Para una pieza promocional posterior se propone usar el logo original como referencia y superponer el nombre exacto en edición, evitando texto deformado por el modelo. La [documentación de Flow](https://support.google.com/flow/answer/16352836) permite secuencias desde fotogramas o referencias y recomienda comprobar modelo y coste antes de generar. No es necesario incluir una secuencia de tres segundos en cada inicio de la app.

Validación local: `npm run test:intro` revisa cuatro tamaños/paletas, salida automática, botón de omisión, Escape, movimiento reducido del sistema y de la app, registro posterior y ausencia de repetición al recargar la sesión. Las capturas están en `.git/native-validation/intro/`.

La vista previa local `artifacts/rendo-fit-intro.mp4` muestra tres segundos de la animación real de la aplicación y su transición al registro, en 540 × 960, H.264 y sin audio. Es una grabación de Chromium, no una generación de Flow. El archivo está excluido de Git y no se carga en el arranque de la app.
