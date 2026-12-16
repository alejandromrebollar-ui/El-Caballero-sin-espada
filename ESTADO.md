# Estado del proyecto

## Qué funciona
- Juego adaptado de nuevo a **2D en Canvas nativo (estilo tinta sobre papel)** manteniendo la arquitectura **100 % estática en HTML, CSS y JavaScript con módulos ES nativos** y rutas relativas listas para GitHub Pages (`./css/estilos.css`, `./js/main.js`, `./assets/images/...`).
- Cero errores de contexto WebGL: se eliminó la dependencia de Three.js y los archivos 3D obsoletos (`js/modelos.js` y `js/respaldo2d.js`).
- Todos los valores ajustables (velocidades, gravedad, salto, tiempos, distancias, probabilidades, dimensiones y textos) centralizados en `js/config.js`.
- Cinemática inicial 2D en plano cercano del caballero dormido recostado bajo el árbol ancestral, haz de luz descendente, sin figura de diosa ni etiqueta de hablante, y avance estrictamente manual de diálogos.
- Nivel 1 (Bosque Tenebroso): velo de oscuridad en tinta disipado por llamas azules, sin fantasmas.
- Nivel 2 (La Capital): fondo desenfocado ópticamente mediante búfer de baja resolución (sin espejismos ni `ctx.filter`), montañas con cima redondeada, muralla fortificada con torreones almenados entre montañas y edificios lejanos en llamas, música orquestal limpia, fuego de dragón que deja hoguera en el suelo, rayo rápido de caballero oscuro y sin fantasmas ni arañas.
- Nivel 3 (El Castillo): fantasmas (transparentes seguros, sólidos letales), arañas, llaves, llave legendaria y puertas rastrillo que se elevan verticalmente hacia arriba.
- Nivel 4 (Sala del Trono): continuación fluida del Nivel 3 (sin pantalla negra de transición), horda perseguidora a distancia segura, pedestal con Espada Legendaria, purificación y música mística de victoria.
- Transición negra de izquierda a derecha entre L1→L2 y L2→L3 con el caballero avanzando solo.
- Caballero rediseñado en `js/dibujo2d.js` con proporciones pequeñas y cabezonas (al estilo clásico de personaje diminuto): gran yelmo metálico redondeado con penacho, remaches y brillo, cuerpo compacto, capa ondeante en capas con broche dorado, piernas cortas con botas robustas, pose clásica de salto con el puño alzado y pose acogedora dormido bajo el árbol.
- Arte mejorado para los 6 adversarios (`orc`, `imp`, `spider`, `dark_knight`, `dragon` y `ghost`): siluetas más expresivas, alas nervadas, armaduras estriadas, colmillos, 8 patas articuladas en la araña y contraste claro entre fantasma etéreo (seguro) y sólido (letal).
- Sin claves de API ni llamadas a Gemini dentro del juego.

## Decisiones importantes
- **Retorno a 2D por petición expresa**: se reemplazó la regla de Three.js 3D por Canvas 2D nativo para recuperar el estilo original en tinta sobre papel y eliminar de raíz los errores de WebGL en entornos sandbox, manteniendo intactas todas las demás reglas técnicas del proyecto (estático, ES modules, rutas relativas, `js/config.js`, `PROYECTO.md` y `ESTADO.md`).
- **Hitbox del caballero preservada**: aunque visualmente el caballero es más pequeño y cabezón, sus colisiones en `js/config.js` (`WIDTH: 36`, `HEIGHT: 64`) se mantienen sin cambios para conservar una jugabilidad justa y cómoda.
- **Fondo del Nivel 2 en búfer de baja resolución**: ofrece desenfoque óptico limpio de montañas redondeadas, muralla fortificada y edificios en llamas sin caídas de FPS ni efecto espejismo.
- **Aviso sobre el entorno de vista previa**: el juego no usa React, TypeScript, npm ni compilación; `package.json`, `tsconfig.json` y `vite.config.ts` se conservan únicamente porque el contenedor de vista previa de AI Studio los necesita para servir el puerto 3000. Para GitHub Pages solo hacen falta `index.html`, `css/`, `js/`, `assets/`, `PROYECTO.md` y `ESTADO.md`.

## Errores conocidos o puntos a revisar
- Sin errores conocidos de arranque ni de consola.
- La música y los gráficos son 100 % procedurales (las dos ilustraciones de título están en `assets/images/`).

## Siguiente paso
- Jugar los 4 niveles completos en escritorio y móvil para validar tiempos de salto, contraste en el Nivel 1 y tamaño de los diálogos iniciales en pantallas pequeñas; cualquier ajuste fino se realiza en `js/config.js`.
