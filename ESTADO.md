# Estado del proyecto

*Última actualización: 2026-12-16*

## Qué funciona
- **Arquitectura estática y 2D nativo**: juego adaptado a **Canvas 2D** con estilo monocromo de tinta sobre papel, manteniendo **HTML, CSS y JavaScript con módulos ES nativos** en `index.html`, `css/estilos.css`, 10 módulos en `js/` (`audio.js`, `config.js`, `controles.js`, `dibujo2d.js`, `entidades.js`, `escena.js`, `interfaz.js`, `juego.js`, `jugador.js`, `main.js`) y rutas relativas compatibles con GitHub Pages.
- **Sin errores de WebGL ni de sintaxis**: Three.js y los archivos 3D obsoletos (`js/modelos.js` y `js/respaldo2d.js`) fueron eliminados. `js/dibujo2d.js` pasa comprobación de sintaxis (`node --check`) y se sirve correctamente en local (`HTTP 200`).
- **Configuración centralizada**: velocidades, gravedad, salto, tiempos, distancias, probabilidades, dimensiones, colores y textos viven en `js/config.js`.
- **Cinemática inicial 2D**: plano cercano del caballero dormido recostado bajo el árbol ancestral con haz de luz descendente, sin figura de diosa ni etiqueta de hablante, y avance estrictamente manual de diálogos.
- **Nivel 1 — El Bosque Tenebroso**: velo de oscuridad en tinta disipado por llamas azules luminosas; sin fantasmas.
- **Nivel 2 — La Capital**: fondo desenfocado ópticamente mediante búfer de baja resolución (sin espejismos ni `ctx.filter`), montañas de cima redondeada, muralla fortificada con torreones almenados y edificios lejanos en llamas; música orquestal limpia en Sol menor armónica; fuego de dragón que deja hoguera en el suelo; rayo rápido del caballero oscuro; sin fantasmas ni arañas.
- **Nivel 3 — El Castillo**: columnas y ventanales góticos, fantasmas (transparentes seguros, sólidos letales), arañas, llaves normales, llave legendaria y puertas rastrillo que se elevan verticalmente.
- **Nivel 4 — La Sala del Trono**: continuación fluida del Nivel 3 (sin pantalla negra de título), horda perseguidora a distancia segura, pedestal con la Espada Legendaria, purificación y música mística de victoria.
- **Transiciones y persistencia local**: cortina negra de izquierda a derecha en L1→L2 y L2→L3 mientras el caballero avanza solo; guardado en `localStorage` para mejor tiempo, victorias y silencio.
- **Nuevo diseño del caballero (`js/dibujo2d.js`)**: proporciones pequeñas y cabezonas (al estilo clásico de personaje diminuto), gran yelmo metálico redondeado con penacho, remaches y brillo, cuerpo compacto, capa ondeante por capas con broche dorado, piernas cortas con botas robustas, pose clásica de salto con el puño alzado y pose dormida bajo el árbol.
- **Adversarios mejorados (`js/dibujo2d.js`)**: los 6 enemigos (`orc`, `imp`, `spider`, `dark_knight`, `dragon` y `ghost`) cuentan con siluetas y detalles renovados: orco con garrote de púas y colmillos, diablillo con alas nervadas, araña de 8 patas articuladas con hilo de seda, caballero oscuro con armadura gótica estriada, dragón con alas nervadas y espinas dorsales, y fantasma con contraste claro entre estado etéreo (seguro) y sólido (letal).
- **Sin dependencias prohibidas en el juego**: cero React, TypeScript, npm, claves de API ni llamadas a Gemini dentro del código del juego.

## Decisiones tomadas
- **Retorno a Canvas 2D**: se sustituyó la antigua regla de Three.js 3D por Canvas 2D nativo por petición expresa del usuario, para recuperar el estilo original en tinta sobre papel y eliminar de raíz los errores de contexto WebGL en entornos sandbox, preservando todas las demás reglas técnicas del proyecto.
- **Hitbox del caballero sin cambios**: aunque visualmente el caballero es ahora más pequeño y cabezón, su caja de colisión en `js/config.js` (`WIDTH: 36`, `HEIGHT: 64`) se mantiene igual para conservar un tacto de salto justo y predecible.
- **Desenfoque óptico por búfer de baja resolución en el Nivel 2**: se descartó tanto el efecto espejismo como `ctx.filter` para lograr un fondo lejano suave y estable sin caídas de rendimiento.
- **Estructura de audio y arte procedural**: la música y los gráficos de juego son procedurales (Web Audio API + Canvas 2D); en `assets/images/` se conservan las 2 ilustraciones estáticas de portada (`title_screen_backdrop_1797009385472.jpg` y `knight_hero_portrait_1797009384459.jpg`).
- **Archivos del entorno de vista previa**: `package.json`, `tsconfig.json` y `vite.config.ts` permanecen únicamente para servir el puerto 3000 en el contenedor de vista previa; para publicar en GitHub Pages bastan `index.html`, `css/`, `js/`, `assets/`, `PROYECTO.md` y `ESTADO.md`.

## Errores conocidos o puntos a revisar
- **Sin errores conocidos de ejecución ni de consola** en las comprobaciones actuales.
- **Revisión visual pendiente tras el rediseño**: falta probar visualmente en partida el nuevo caballero pequeño/cabezón y los 6 adversarios en movimiento (legibilidad de la silueta en la oscuridad del Nivel 1, encaje del yelmo y la capa durante el salto y las escenas dormido/pedestal, y ajuste percibido de la hitbox frente al tamaño visual).
- **Desfase menor de documentación**: `js/interfaz.js` existe en `js/` pero aún no aparece listado en la estructura de `PROYECTO.md`.

## Siguiente paso
1. Jugar una partida completa (intro y niveles 1 a 4) en escritorio y móvil para validar el aspecto y la legibilidad del nuevo caballero, los 6 enemigos mejorados, los tiempos de salto (en especial el rayo del caballero oscuro y las hogueras del dragón) y el tamaño de los diálogos iniciales en pantallas pequeñas.
2. Ajustar en `js/config.js` cualquier parámetro de velocidad, salto o contraste si tras la prueba visual la hitbox se siente demasiado alta respecto al nuevo sprite del caballero, y añadir `js/interfaz.js` a la lista de archivos de `PROYECTO.md`.
