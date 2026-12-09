# Intro de Rendo Fit

La intro de arranque conserva `assets/icons/icon-512.png`. Un arco y dos formas que evocan discos convergen en el logo, seguidos por el nombre y «Tu ritmo. Tu progreso.». La animación usa transformaciones y opacidad, sin SVG ni modificaciones de las imágenes de ejercicios.

Dura aproximadamente **2,5 segundos** desde una oportunidad de renderizado, incluyendo los últimos 200 ms de desvanecimiento. Dispone de salida de seguridad, botón «Omitir intro», Escape/Atrás y cierre al pasar a segundo plano. Se muestra una vez por sesión. Se omite cuando el sistema o los ajustes de la app solicitan movimiento reducido. El formulario inicial espera a que termine, sin saltarse la petición de nombre.

Se eligió animación local para evitar depender de la descarga y decodificación de un vídeo durante el arranque y mantener los colores de cada tema. [Android recomienda una animación de icono breve, de hasta unos 1.000 ms, y permitir terminarla cuando la app está lista](https://developer.android.com/develop/ui/views/launch/splash-screen). La intro web no reemplaza el splash del sistema operativo.

Por decisión del usuario, **Google Flow queda descartado**. Se utiliza exclusivamente la animación local y no hay una generación de vídeo pendiente. El proyecto externo preparado anteriormente no se utiliza ni es necesario para la aplicación; no se inició ninguna generación ni se consumieron créditos. La duración web de 2,5 segundos es la solicitada por el usuario y no modifica la animación de icono del splash nativo.

Validación local: `npm run test:intro` revisa cuatro tamaños/paletas, permanencia a los dos segundos, cierre aproximadamente a los 2,5 segundos, botón de omisión, Escape, movimiento reducido del sistema y de la app, registro posterior y ausencia de repetición al recargar la sesión. Las capturas están en `.git/native-validation/intro/`.

La vista previa local `artifacts/rendo-fit-intro.mp4` muestra la animación real de la aplicación y su transición al registro, en 540 × 960, H.264 y sin audio. Es una grabación de Chromium. El archivo está excluido de Git y no se carga en el arranque de la app.
