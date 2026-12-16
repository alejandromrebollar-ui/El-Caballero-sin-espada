# Estado del proyecto

## Qué funciona
- Migración completa del juego a **sitio web estático 100 % HTML, CSS y JavaScript con módulos ES nativos** y **Three.js `0.170.0` vía CDN (`importmap`)**.
- Rutas relativas (`./css/estilos.css`, `./js/main.js`, `./assets/images/...`) listas para publicar directamente en **GitHub Pages** sin compilación.
- Todos los valores ajustables (velocidades, gravedad, salto, tiempos, distancias, probabilidades, dimensiones, paletas 3D y textos) centralizados en `js/config.js`.
- Cinemática inicial en 3D con plano cercano del caballero dormido bajo un árbol ancestral, haz de luz descendente, sin figura de diosa ni etiqueta de hablante, y avance estrictamente manual de diálogos.
- Nivel 1 (Bosque Tenebroso): niebla/oscuridad dinámica iluminada por llamas azules, sin fantasmas.
- Nivel 2 (La Capital): montañas con cima redondeada, muralla fortificada con torreones entre montañas y edificios lejanos en llamas desenfocados por niebla atmosférica, música orquestal limpia (sin estática), fuego de dragón que deja hoguera en el suelo, rayo rápido de caballero oscuro y sin fantasmas ni arañas.
- Nivel 3 (El Castillo): fantasmas (transparentes seguros, sólidos letales), arañas, llaves, llave legendaria y puertas que se abren verticalmente hacia arriba.
- Nivel 4 (Sala del Trono): continuación fluida del Nivel 3 (sin pantalla negra de transición), horda perseguidora a distancia segura, pedestal con Espada Legendaria, purificación y música mística de victoria.
- Transición negra de izquierda a derecha entre L1→L2 y L2→L3 con el caballero avanzando solo.
- Sin claves de API ni llamadas a Gemini dentro del juego.

## Decisiones importantes
- **Física en unidades lógicas + escala 3D (`UNIT_SCALE = 0.02`)**: permite conservar exactamente el ritmo, salto y distancias ya ajustados con los comentarios del jugador mientras todo se renderiza en 3D real con Three.js, luces PBR, sombras y `RoomEnvironment`.
- **Encuadre y rendimiento adaptativo**: la cámara ajusta el campo de visión y distancia en móviles verticales, y se detecta WebGL por software solo para moderar antialiasing/pixelRatio/sombras sin cambiar la escena ni la jugabilidad.
- **Aviso sobre el entorno de vista previa**: el juego no usa React, TypeScript, npm ni compilación; sin embargo, `package.json`, `tsconfig.json` y `vite.config.ts` se conservan temporalmente en el entorno de vista previa de AI Studio únicamente porque el contenedor los requiere para servir el puerto 3000 y ejecutar su comprobación interna de build. Al subir a GitHub Pages solo hacen falta `index.html`, `css/`, `js/`, `assets/`, `PROYECTO.md` y `ESTADO.md`.

## Errores conocidos o puntos a revisar
- En navegadores sin soporte WebGL o muy antiguos no hay respaldo 2D; si hace falta se puede añadir un aviso amable.
- La música y los modelos son 100 % procedurales (no existen archivos de audio/GLB externos aún en `assets/`).
- Verificar visualmente en un dispositivo real móvil el tamaño de la tipografía del diálogo inicial y el contraste de las puertas verticales del Nivel 3 frente al fondo de piedra.

## Siguiente paso
- Probar el recorrido completo en los 4 niveles (incluyendo transición L1→L2→L3 y entrada continua a L4) y ajustar finamente valores en `js/config.js` (velocidades, distancia del rayo oscuro, densidad de niebla en L1/L2 o altura de salto) según sensaciones de juego.
- Si el usuario lo desea, añadir modelos `.glb`, texturas de tinta personalizadas o efectos de audio grabados dentro de `assets/`.
