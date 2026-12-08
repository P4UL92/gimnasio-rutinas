# Rendo Fit: ingeniería inversa asistida por IA y protección

Investigación del 8 de diciembre de 2026. Se distingue lo comprobado en este proyecto de las capacidades declaradas por herramientas externas. No se instalaron agentes de terceros ni se les entregaron datos del usuario.

## Hallazgo principal

El repositorio de Rendo Fit es público. Cualquier protección del APK pierde utilidad para ocultar algoritmos si sus fuentes se pueden leer directamente en GitHub. `package.json` también declara `license: MIT`; esto es un dato de la configuración, no una evaluación jurídica de los derechos de todos los recursos. La estrategia de distribución debe definir qué componentes se publican y cuáles requieren confidencialidad. Esta investigación no cambia permisos del repositorio ni licencias.

La aplicación actual funciona localmente, con JavaScript, HTML, CSS e imágenes dentro de un contenedor Capacitor. Para ejecutar esa lógica sin conexión, el teléfono debe recibirla. Ofuscar, cifrar recursos con una clave incluida en la propia app o compilar un módulo a WebAssembly aumenta el trabajo de análisis, pero no convierte ese código en un secreto inaccesible.

## Qué cambió con la IA

[REA — Reverse Engineer Anything](https://github.com/morluto/rea) conecta agentes mediante MCP o CLI con herramientas y evidencias de análisis. Declara cobertura para JavaScript, aplicaciones Android y binarios, entre otros formatos. La IA puede relacionar métodos, llamadas y comportamiento visible para reconstruir una función. El repositorio no demuestra que pueda copiar sin errores cualquier aplicación; el resultado requiere verificación.

La investigación [JSIMPLIFIER](https://arxiv.org/abs/2512.14070), preprint de diciembre de 2025, combina análisis estructural, trazas y ayuda de modelos para recuperar legibilidad. Un [artículo de Future Generation Computer Systems, junio de 2026](https://doi.org/10.1016/j.future.2025.108318), evalúa desofuscación JavaScript con LLM y sus limitaciones. Estos trabajos respaldan tratar la ofuscación como una barrera de coste, no como una garantía de confidencialidad.

## BLA y sus límites

[BLA / Blind LLM Agents](https://github.com/qybaihe/bla) propone endurecer artefactos frente a agentes mediante transformaciones, señuelos y comprobaciones de integridad. Es un candidato experimental para una evaluación separada. Su documentación distingue mediciones reales de proyecciones y reconoce que varios límites de REA se pueden aumentar. Sus resultados no equivalen a una certificación independiente para Capacitor ni para Rendo Fit.

[LASIK](https://github.com/pktq/lasik) declara eliminar estáticamente capas de BLA y publica sus propias pruebas y restricciones. Esto muestra la existencia de contramedidas, sin demostrar que deshaga toda ofuscación posible. No se recomienda basar la protección en saturar el contexto de una IA, instrucciones ocultas o mapas de fuente falsos. Pueden añadir peso, afectar herramientas de mantenimiento y perder eficacia frente a otra técnica de análisis.

## Método recomendado para esta app

| Capa | Aplicación concreta | Estado |
| --- | --- | --- |
| Distribución web | Minificar y ofuscar únicamente la copia empaquetada; excluir fuentes de desarrollo, mapas y secretos. Conservar fuentes mantenibles y manifiestos SHA-256. | Implementado con Terser y javascript-obfuscator; probado en navegador y APK de pruebas. |
| Android nativo | Activar R8 y reducción de recursos en release, preservando el puente y los plugins reflejados mediante reglas específicas. | Recomendación pendiente de implementación y pruebas de ese binario optimizado. |
| Firma de distribución | Firmar con una clave de producción custodiada fuera del repositorio; comprobar certificado y debuggable=false en el APK distribuido. | Release sin firma de producción. Las pruebas usan clave debug. |
| Lógica que deba ser secreta | Mantener exclusivamente en un servicio propio los algoritmos, claves de proveedores o decisiones de autorización que necesiten confidencialidad. | Decisión futura; no se añade un servidor obligatorio al entrenamiento offline. |
| Servicios futuros | Validar permisos y resultados en servidor; limitar abuso y usar tokens breves. Evaluar Play Integrity donde aporte valor. | No hay backend de esa naturaleza que proteger actualmente. |
| Evaluación adversaria | Analizar solo una copia del paquete propio, con presupuestos definidos y sin fuentes originales; comparar reconstrucciones contra pruebas de comportamiento. | Protocolo propuesto abajo. |

[Google documenta R8](https://developer.android.com/topic/performance/app-optimization/enable-app-optimization) para optimización, reducción y renombrado del código nativo. En el proyecto actual, AGP 8.9.2 utiliza la DSL `minifyEnabled true`, `shrinkResources true` y `proguard-android-optimize.txt`. R8 no ofusca el JavaScript copiado a `assets/public`: ambas capas requieren tratamiento separado. Activarlo sin comprobar los plugins puede romper funciones que usan reflexión; una compilación correcta no basta.

[Play Integrity](https://developer.android.com/google/play/integrity/overview) proporciona señales que un backend puede evaluar para detectar abuso o paquetes modificados. No cifra los algoritmos ni impide extraer las imágenes. Debe diseñarse con respuestas graduales y tolerancia a fallos; bloquear por defecto emuladores o dispositivos no certificados no es apropiado para esta fase ni para una app offline sin necesidad de esa validación.

El criterio de [OWASP MASVS-RESILIENCE](https://github.com/OWASP/masvs/blob/master/Document/11-MASVS-RESILIENCE.md) es combinar defensas según las amenazas. La ofuscación no sustituye criptografía, validación ni arquitectura segura. No se afirma conformidad MASVS a partir de esta revisión.

## Cómo comprobar que una protección aporta valor

1. Construir el mismo commit sin protección y con la protección candidata; registrar versiones, hashes y tamaño del APK.
2. Comprobar instalación, tiempo de arranque, memoria, teclado, Atrás, temas, persistencia, exportaciones e imágenes offline. Repetir sobre el binario release optimizado, no solo en fuentes o mocks.
3. En un entorno de análisis separado, entregar únicamente el paquete propio y una tarea acotada: localizar y explicar la fórmula de 1RM o reconstruir una función de planificación. Los datos de prueba deben ser ficticios.
4. Fijar tiempo y presupuesto de análisis. Registrar evidencia recuperada, llamadas, coste real y exactitud frente a casos reservados. No confundir agotamiento de un límite por defecto con protección duradera.
5. Descartar una capa que perjudique batería, accesibilidad, rendimiento u offline sin una mejora medida. No publicar secretos ni las claves de firma en los informes. Mantener una vía de diagnóstico y símbolos de release en almacenamiento privado.

Para Rendo Fit, la prioridad práctica es mantener el empaquetado protegido que ya funciona, validar R8 antes de incorporarlo y decidir qué código debe seguir público. BLA podría compararse después en artefactos aislados; no se presenta como un bloqueo infalible frente a REA.
