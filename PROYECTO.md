# El Caballero sin Espada

## Descripción y características
Videojuego runner 3D de fantasía medieval con estética monocroma en tinta sobre papel. El jugador controla automáticamente hacia la derecha a un pequeño caballero sin espada y calcula cada salto (altura variable, *coyote time* y *jump buffer*) a lo largo de cuatro zonas:

1. **Cinemática de introducción**: plano cercano del caballero dormido apoyado en un árbol ancestral mientras desciende un haz de luz celestial. Solo se escucha una voz lejana (sin figura de diosa ni etiqueta de hablante) y el jugador decide cuándo avanzar cada diálogo.
2. **Nivel 1 — El Bosque Tenebroso**: oscuridad dinámica que se disipa al recoger llamas luminosas. Enemigos: orcos, diablillos y arañas (sin fantasmas). Obstáculos: rocas y barricadas.
3. **Nivel 2 — La Capital**: fondo 3D con montañas de cima redondeada, muralla fortificada con torreones almenados y edificios medievales lejanos en llamas suavizados por niebla atmosférica. Enemigos: orcos, dragones (sus bolas de fuego prenden el suelo), caballeros oscuros (lanzan rayos rápidos que dan tiempo a saltar ambos) y diablillos (sin fantasmas ni arañas). Música orquestal limpia en Sol menor armónica.
4. **Nivel 3 — El Castillo**: columnas góticas, ventanales, llaves normales y llave legendaria, y **puertas rastrillo que se elevan verticalmente hacia arriba**. Enemigos: orcos, diablillos, arañas, dragones, caballeros oscuros y **fantasmas** (transparentes = seguros, sólidos = letales).
5. **Nivel 4 — La Sala del Trono**: continuación fluida del Nivel 3 (sin pantalla negra de título entre ambos). Persecución de horda que se mantiene a una distancia segura detrás del caballero hasta el pedestal de la Espada Legendaria, escena de purificación y tema musical místico de victoria.

Las transiciones **Nivel 1 → 2** y **Nivel 2 → 3** muestran una cortina negra que barre de izquierda a derecha mientras el caballero avanza solo y aparece el título del siguiente nivel.

## Tecnologías
- HTML5 semántico.
- CSS3 puro (`css/estilos.css`) con fuentes `Cinzel`, `Plus Jakarta Sans` y `JetBrains Mono`.
- JavaScript moderno con módulos ES nativos (`type="module"`).
- **Three.js `0.170.0`** cargado desde CDN (`https://cdn.jsdelivr.net/npm/three@0.170.0/...`) mediante `<script type="importmap">` y `RoomEnvironment` para iluminación basada en imagen (IBL).
- **Web Audio API** procedimental (sin archivos de sonido externos necesarios).
- `localStorage` para mejor tiempo, contador de victorias y estado de silencio.

## Estructura del proyecto
```text
/
├── index.html          # Entrada principal (carga ./css/estilos.css y ./js/main.js)
├── css/
│   └── estilos.css     # Estilos, HUD, modales, pantalla de título y cortina de transición
├── js/
│   ├── config.js       # TODOS los valores ajustables (velocidades, físicas, distancias, colores, textos)
│   ├── main.js         # Arranque e inicialización de módulos
│   ├── juego.js        # Bucle a paso fijo, máquina de estados, cinemáticas y transiciones
│   ├── escena.js       # Renderizador Three.js, cámara responsiva, luces, niebla y sincronización 3D
│   ├── modelos.js      # Modelos 3D procedurales (caballero, enemigos, obstáculos, puertas, escenarios)
│   ├── jugador.js      # Física del salto variable y animaciones de poses del caballero
│   ├── entidades.js    # Generación por nivel, perseguidores, proyectiles, colisiones AABB y partículas
│   ├── controles.js    # Teclado, ratón y pantalla táctil
│   └── audio.js        # Sintetizador Web Audio de música y efectos de sonido
├── assets/
│   └── images/         # Ilustraciones en tinta (fondo de título y retrato del caballero)
├── PROYECTO.md         # Ficha del proyecto y reglas técnicas obligatorias
└── ESTADO.md           # Estado actual, decisiones, errores conocidos y siguientes pasos
```

## Reglas técnicas del proyecto (obligatorias)
- HTML, CSS y JavaScript con módulos ES. Three.js para el 3D, cargado desde una CDN con un import map y una versión fija.
- Sitio web estático: sin React, TypeScript, npm, servidor ni compilación.
- `index.html`, en la raíz, carga directamente `css/estilos.css` y `js/main.js`. Rutas relativas, compatibles con GitHub Pages.
- Organiza el código en varios archivos dentro de `js/`, uno por cada parte del juego (escena, jugador, controles…). Imágenes, modelos y sonidos, en `assets/`.
- Todos los valores ajustables (velocidades, vida, daño, distancias, cantidades) van en `js/config.js`.
- Mantén dos archivos de memoria: `PROYECTO.md` (características, tecnologías, estructura y estas reglas) y `ESTADO.md` (qué funciona, decisiones, errores conocidos y siguiente paso).
- Sin claves de API ni funciones de Gemini dentro del juego.
- Si una petición exige incumplir estas reglas, avisar antes de hacer el cambio.
