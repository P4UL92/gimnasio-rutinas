# Auditoría integral de Rendo Fit — 8 de diciembre de 2026

Base revisada: `0a9a874`. Se actualizó primero la copia local con GitHub. La auditoría combina revisión del código, pruebas de datos y recorridos en Chromium con acciones reales de interfaz. Los resultados describen los casos ejecutados; no garantizan la ausencia de cualquier defecto futuro.

## Funciones y conservación de datos

- Se corrige el contador que podía registrar dos entrenamientos en la primera sesión. Las sesiones truncadas ya no otorgan una sesión completa. La migración conserva el total histórico cuando el historial retenido no permite reconstruirlo entero.
- El cronómetro se guarda por día y se conserva al salir, recargar e importar una copia. Restaurar expresamente un día limpia sus series, calentamiento y temporizadores.
- Cambiar el perfil, la frecuencia, una plantilla o la condición física conserva los entrenamientos iniciados o registrados, incluidas sus cargas. Las nuevas pautas se aplican a sesiones sin iniciar.
- La progresión solo alcanza el siguiente ejercicio compatible en nombre, unidad y equipo. No modifica la sesión terminada ni reduce una carga superior ya configurada. Se reconocen las dos denominaciones existentes del agarre estrecho con triángulo.
- Las medidas corporales rechazan valores inválidos y conservan como vacías las medidas opcionales. No se inventan porcentajes de grasa, perímetros ni un peso para nutrición.
- Las importaciones validan la estructura semanal, identificadores, rangos y tamaño antes de sustituir los datos. Si fallan la importación o el almacenamiento, se conserva el estado anterior y se informa del fallo. El selector se limpia para permitir otro intento.
- Se escapan los textos importados antes de incluirlos en HTML. El CSV conserva números y bloquea fórmulas introducidas mediante campos de texto.
- Los niveles de polea y el peso corporal no se convierten en kilos para el volumen ni el 1RM. Al cambiar de unidad se recupera la carga conocida de esa unidad o se pide ajustarla, sin usar una equivalencia universal. Los resultados sin registro utilizan las series y el tiempo reales, sin duraciones o cargas de ejemplo.
- Se reinicia la respuesta de los veinte diálogos al abrirlos: pulsar Escape después de una operación anterior no repite un guardado. Los botones para cancelar formularios funcionan aunque existan campos requeridos vacíos.
- Se recorren medidas, calculadora, plantillas, tarjeta PNG, agua, suplementos, logros, recuperación, notas y su edición/borrado, persistencia y exportación/importación JSON y CSV. Las descargas PNG y JSON se verifican leyendo los archivos resultantes.

## Imágenes de ejercicios y calentamiento

Se revisaron **186 láminas y 558 fases**, con 93 láminas masculinas y 93 femeninas: 43 referencias principales, 39 variantes específicas y 11 calentamientos por perfil. También se comprueban las referencias del catálogo y los archivos JPEG reales.

Se regeneraron y revisaron **15 láminas**:

| Ejercicio | Perfiles | Corrección |
|---|---|---|
| Extensión con barra recta en polea | Hombre y mujer | El bloque seleccionado sube al tirar hacia abajo. |
| Sentadilla con cinturón y sentadilla con polea baja | Hombre y mujer | El bloque baja al aproximarse al punto de salida inferior. |
| Jalón en máquina de palancas | Hombre y mujer | Pivotes estables y carga posterior que sube al bajar los agarres. |
| Gemelos en prensa | Hombre y mujer | Prensa inclinada con resistencia coherente y movimiento del tobillo. |
| Prensa con pies bajos y con pies altos | Hombre y mujer | Trineo con discos y posiciones de pies reconocibles; se elimina el cable de resistencia contradictorio. |
| Extensión de tríceps tumbado con barra EZ | Hombre | Barra libre y banco; se elimina la conexión incorrecta a una torre de poleas. |

Las 93 láminas femeninas se revisaron también por su contextura. Las nuevas conservan una mujer adulta de complexión fitness natural y sin definición muscular marcada. No se sustituyeron de nuevo las láminas que cumplían ese criterio. Las animaciones siguen usando tres fotogramas rasterizados; no se añadieron SVG de ejercicios.

El [manifiesto actualizado](auditoria-media-2026-12-08.json) contiene los hashes SHA-256 de las 186 imágenes y señala las quince corregidas. Los [prompts de corrección](auditoria-media-prompts-2026-12-08.json) conservan la trazabilidad. El manifiesto del 2 de diciembre permanece como registro histórico.

## Responsive, temas y ventanas

Matriz de **2.080 casos**: seis pantallas y veinte ventanas, cuatro paletas y modos día/noche, en diez configuraciones. La inspección comprueba desbordes, controles recortados, superficies antiguas, texto inválido y errores de JavaScript. Axe comprueba etiquetas y contraste en móvil compacto y tablet horizontal, en las ocho combinaciones de apariencia. Después de las últimas correcciones se repitieron **480 casos** de las escenas afectadas.

| Configuración | Área CSS |
|---|---|
| Móvil compacto | 320 × 640 |
| Móvil | 360 × 800 |
| Móvil alto | 390 × 844 |
| Móvil grande | 412 × 915 |
| Móvil horizontal | 800 × 360 |
| Altura reducida para simular teclado | 360 × 360 |
| Tablet vertical | 800 × 1280 |
| Tablet horizontal | 1280 × 800 |
| Texto del sistema al 150 % | 390 × 844 |
| Texto del sistema al 200 % | 390 × 844 |

Se corrigen encabezados y campos que desplazaban el contenido de los formularios en 320 px, controles de velocidad que no se ajustaban al ancho, pestañas de rehabilitación y textos largos. Se unifican fondos y textos de recuperación, descanso, nutrición, resúmenes y controles secundarios. La etiqueta del cronómetro deja de usar un azul de contraste insuficiente en modo claro. El panel de trofeo permite desplazarse para alcanzar su botón en horizontal o con poca altura.

Una prueba adicional pulsa la salida explícita de las veinte ventanas en las diez configuraciones: **200 cierres**. También verifica **10 rotaciones** sin perder las series y permite guardar y salir después de rotar. El recorrido completo utiliza Chromium **159.0.8154.6** con emulación de pantalla y tacto; las etiquetas Android del agente de usuario no ejecutan sistemas Android diferentes. La altura reducida no reproduce un teclado nativo.

## Distribución web y ofuscación

`npm run release:web` genera una copia en `release-web/` con Terser y javascript-obfuscator. Conserva el código fuente de desarrollo, las imágenes y las propiedades públicas usadas por los módulos. No publica mapas de código fuente ni incluye documentos, herramientas, repositorio Git o dependencias de desarrollo.

Se evitan renombrado de propiedades/globales, protección antidepuración, bloqueo por dominio, código muerto y aplanamiento del flujo. La [documentación de javascript-obfuscator](https://github.com/javascript-obfuscator/javascript-obfuscator) advierte de costes de rendimiento y restricciones de algunas de esas opciones. La configuración de minificación sigue las [opciones de Terser](https://terser.org/docs/options/).

La salida tiene un manifiesto SHA-256 y una caché identificada por el contenido. Incluso una actualización de imagen invalida esa caché. El generador rechaza destinos ajenos, enlaces y directorios con archivos no generados por él. Se prueba su reproducibilidad, la conservación del origen y la igualdad de los bytes de las imágenes.

La ofuscación dificulta la lectura casual; no cifra la aplicación, no oculta secretos del cliente y no impide extraer imágenes. El manifiesto de hashes no sustituye una firma de distribución. El código fuente de un repositorio público seguirá siendo accesible.

El servidor local solo expone archivos web permitidos y recursos de `assets/`. Las URL malformadas no lo detienen ni permiten leer `.git`, dependencias o documentos. La limpieza de la PWA queda limitada a sus propias cachés y registros. Se añaden los diez avatares al precargado sin conexión.

## Android y publicación en tienda

Se elimina el bloqueo vertical de MainActivity, se configura el teclado con `adjustResize` y se habilita el ajuste de márgenes de Capacitor para barras del sistema. El registro nativo se desactiva en la configuración de distribución. Estos cambios se conservan al regenerar el proyecto mediante las herramientas del repositorio.

La preparación Android se actualiza a **compileSdk/targetSdk 36 y AGP 8.9.2**, conservando minSdk 23. La comprobación del entorno solicita SDK 36. Google Play exige API 36 para nuevas aplicaciones y actualizaciones desde el 31 de agosto de 2026: [requisitos oficiales](https://support.google.com/googleplay/android-developer/answer/11926878). El ajuste sigue la [configuración de Android 16](https://developer.android.com/about/versions/16/setup-sdk).

**La validación web no certifica una distribución Android.** Al cerrar esta primera fase todavía no estaba configurado el SDK y no se habían ejecutado compilaciones nativas. La fase posterior autorizada por el usuario sí instaló el entorno, compiló APK/AAB y ejecutó los recorridos en emuladores. Sus resultados y límites actuales se documentan en [validacion-android-nativa.md](validacion-android-nativa.md) y [el resumen verificable](validacion-android-resultados-2026-12-08.json). Android 13–17 aprobaron el recorrido completo; Android 11 comprobó únicamente el aviso de WebView antiguo. La revisión visual posterior añadió una corrección del teclado cuya validación se registra por separado. minSdk 23 no demuestra compatibilidad funcional con el WebView original de cada dispositivo.

Antes de publicar en tienda siguen siendo necesarias la firma de producción y la revisión de los límites del informe nativo. Los APK de prueba se adjuntan a GitHub Actions; no se publicó en Google Play.

## Reproducción y evidencias

```sh
npm ci
npx playwright install chromium
npm test
npm run test:android-prepare
npm run test:optional-browser
npm run test:audit
npm run test:responsive
npm run test:release
npm run release:web
```

Las pruebas de preparación Android solo transforman cadenas de prueba: no compilan ni sincronizan. `test:release` utiliza una copia aislada, Chromium y un service worker real, con una política CSP sin `unsafe-eval`. Comprueba registro, ocho apariencias, calentamiento, serie, recarga, calculadora, imagen femenina y reanudación sin red.

Los resultados consolidados se guardan en [auditoria-resultados-2026-12-08.json](auditoria-resultados-2026-12-08.json). Las evidencias detalladas y capturas locales están en `.git/audit-dec8/`: `browser/report.json`, `browser/baseline-report.json`, `browser/recheck-report.json`, `android-controls/report.json`, `optional/` y los registros de pruebas. El informe inicial y la repetición se conservan por separado para documentar las correcciones. La última revisión de dependencias (`npm audit`) informa cero vulnerabilidades conocidas.
