# Rendo Fit · Tu ritmo, tu progreso

Rediseño de la interfaz local, diciembre de 2026. Mantiene las rutinas, el perfil, los registros y las 108 láminas rasterizadas de entrenamiento y calentamiento. Las imágenes se verificaron por SHA-256 antes y después de los cambios.

Vistas de la aplicación con un perfil de prueba: [modo día](interfaz-dia.png) · [modo noche](interfaz-noche.png).

## Decisiones a partir de la investigación

- [NN/g: divulgación progresiva](https://www.nngroup.com/articles/progressive-disclosure/): dar prioridad a las acciones frecuentes y presentar las especializadas bajo demanda. La navegación principal pasa a **Hoy, Progreso y Ajustes**; calculadoras, nutrición y otras herramientas quedan en **Herramientas opcionales**.
- [NN/g: reconocimiento frente a recuerdo](https://www.nngroup.com/articles/recognition-and-recall/): mantener visible la información necesaria. Hoy muestra el día elegido, la rutina, el número de ejercicios y un inicio directo; durante la sesión se muestra un solo ejercicio, su carga, repeticiones y la acción siguiente.
- [W3C: tamaño del objetivo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html): los controles principales tienen al menos 44 px de altura y estados de foco visibles; se comprueba el uso móvil sin desbordamiento horizontal.
- [W3C: animación de las interacciones](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html): las transiciones y celebraciones son breves, se pueden desactivar y respetan `prefers-reduced-motion`. No se incorporan destellos de pantalla.

Estas fuentes orientan el diseño; no sustituyen una prueba de usabilidad con personas usuarias.

## Recorridos

**Entrenar:** Hoy → elegir día → Comenzar entrenamiento → calentamiento por pasos → series y descanso. **Guardar y salir** pausa el cronómetro y conserva las series. Al volver al mismo día, **Continuar entrenamiento** recupera el ejercicio pendiente.

**Consultar avances:** Progreso muestra sesiones y series de la semana, sesiones del historial y una gráfica de siete días. Los informes detallados siguen disponibles en secciones desplegables.

**Personalizar:** Ajustes reúne apariencia, animaciones, perfil y respaldo de datos. Las herramientas adicionales están contraídas inicialmente. Reprogramar un día queda bajo **Organizar este día**, en la vista semanal.

## Apariencia y movimiento

Modo día: fondo claro cálido, tarjetas blancas y texto verde oscuro. Modo noche: fondo oscuro, superficies verdes profundas y texto claro. Ambas variantes comparten un acento lima para las acciones principales y un sistema de iconos geométricos en CSS, sin SVG.

El botón Día/Noche está disponible también durante una sesión. La elección se guarda por separado de los datos de entrenamiento. Sin elección previa se usa el tema del sistema.

Las entradas de pantalla duran 340 ms, los diálogos 260 ms y la respuesta de serie completada 300 ms. El avance se acompaña de una confirmación breve. El ajuste **Animaciones de la interfaz** y la preferencia del sistema reducen el movimiento; las láminas y el visor técnico conservan sus recursos originales.

## Implementación y comprobación

- `interface-theme.js`: aplica las preferencias antes de mostrar el contenido.
- `interface.css`: sistema visual nuevo, temas, pantallas y ventanas adaptables; conserva las reglas funcionales de los sprites en la hoja existente.
- `interface.js`: inicio directo, resumen de rutina y progreso, controles simplificados y preferencias persistentes.
- `app.js`: emite eventos de actualización y mantiene disponible la navegación en el inicio. La lógica de rutinas y de cargas continúa en los módulos existentes.
- Caché PWA v26: incluye los archivos de interfaz, las paletas completas para Día y Noche y las imágenes de ambos perfiles. El intercambio muestra días y músculos actualizados. La conexión externa de sueño se retiró; se conserva el registro manual.

`npm test` incluye las 63 suites existentes y las comprobaciones de medios, catálogo, perfil femenino y nueva interfaz. `tools/test_interface.cjs` verifica navegación, calentamiento, registro de una serie, guardar y continuar, persistencia del tema y del movimiento, y resumen de progreso. La revisión en Chromium local comprueba los recorridos en día y noche y usa axe para detectar problemas de semántica y contraste. No se ejecutan builds ni sincronizaciones de Android.

Resultado final: `npm test` pasa completo; navegación principal sin desbordamiento horizontal a 320, 390, 768 y 1440 px; cero errores de ejecución y cero incidencias de axe en los nueve estados finales revisados (perfil inicial, calentamiento, ejercicio en ambos temas, visor, alternativas, catálogo, descanso y edición del perfil). La comprobación en navegador incluye la confirmación al registrar una serie y el cambio de tema durante el entrenamiento sin perder esa serie.

La auditoría posterior amplía el catálogo a 186 láminas y corrige las superficies de las ventanas secundarias: [detalle de revisión](auditoria-imagenes-y-temas.md).
