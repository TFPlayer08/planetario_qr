# Planetario QR — Experiencias Interactivas Web 3D y WebAR

Colección de **9 experiencias web interactivas** (visores 3D procedurales, realidad aumentada sobre cámara y fotomatones temáticos) desarrolladas para las estaciones físicas con código QR del **Planetario Tuxtla**, en el marco del **Semillero de Aplicaciones y Tecnología de la ADITECH (SATA)**.

> **100% web estática (HTML5, CSS3 y JavaScript vanilla)** — Sin compilación, sin servidor backend, sin base de datos y sin instalación de aplicaciones móviles. El visitante solo escanea el código QR de cada estación desde su celular.

---

## Tabla de contenidos

1. [Resumen del proyecto](#resumen-del-proyecto)
2. [Los 9 módulos interactivos](#los-9-módulos-interactivos)
3. [Estructura del repositorio](#estructura-del-repositorio)
4. [Arquitectura y tecnologías](#arquitectura-y-tecnologías)
5. [Identidad visual y paleta de colores](#identidad-visual-y-paleta-de-colores)
6. [Requisitos previos](#requisitos-previos)
7. [Ejecución y pruebas en local](#ejecución-y-pruebas-en-local)
8. [Despliegue en producción](#despliegue-en-producción)
9. [Privacidad, seguridad y rendimiento](#privacidad-seguridad-y-rendimiento)
10. [Equipo de desarrollo y licencias](#equipo-de-desarrollo-y-licencias)

---

## Resumen del proyecto

En las exhibiciones físicas del Planetario Tuxtla existen fenómenos científicos que no pueden manipularse directamente por seguridad eléctrica, escala astronómica o invisibilidad al ojo humano (alto voltaje, radiación UV/IR/Rayos X, satélites meteorológicos en órbita, agujeros negros y fases lunares).

**Planetario QR** transforma el recorrido museográfico mediante **9 estaciones web independientes** accesibles por código QR bajo protocolo HTTPS, agrupadas en tres flujos de experiencia:

* **Visores 3D directos sin cámara:** `bobina/`, `sala_lumi/` y `satelite/`.
* **Experiencias 3D y WebAR con pantalla previa:** `entrada/`, `hoyo_negro/` y `marcador_luna/`.
* **Fotomatones WebAR con captura PNG y compartición en redes:** `foto_corredor/`, `foto_astronauta/` y `foto_espacial/`.

---

## Los 9 módulos interactivos

| # | Módulo | Archivo de entrada | Descripción funcional | Tecnologías clave | Responsable |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Bobina de Tesla** | `bobina/index.html` | Modelo 3D PBR procedural con 4 hotspots (Toroide, Bobina Secundaria, Primaria y Explosor), regulador Variac (0–250 kV), arcos de plasma animados, modo **Tubo Gas** inalámbrico y modo **Musical**. | Three.js 0.160 + GLTFExporter, `@google/model-viewer` 4.0, Web Audio API | Dorian Alejandro |
| 2 | **Sala Luminiscencia** | `sala_lumi/index.html` | Cápsula biológica 3D (flor, abeja y minerales) con 3 hotspots, deslizador y selector entre **Infrarrojo, Luz Visible, Ultravioleta y Rayos X** (revelando núcleo interno) y síntesis sonora. | Three.js 0.160 + GLTFExporter, `@google/model-viewer` 4.0, Web Audio API | Dorian Alejandro |
| 3 | **Satélite GOES** | `satelite/index.html` | Satélite meteorológico 3D PBR (texturas MLI doradas, paneles solares, plato parabólico sólido y cámara ABI), 3 hotspots, escáner de 3 bandas y transmisión de 6 s con modal de captura real vista CONUS (`img/vista-mexico.jpg`). | Three.js 0.160 + GLTFExporter, CanvasTexture, `@google/model-viewer` 4.0, Web Audio API | Dorian Alejandro |
| 4 | **Bienvenida del Planetario** | `entrada/index.html` | Vista WebAR sobre cámara trasera con pantalla de escaneo QR, audio espacial en bucle, pop-up con fotografía y horarios del Planetario Tuxtla y modal de video tour MP4 sincronizado. | HTML5/CSS3/JS, `getUserMedia`, Cloudinary CDN | París Abril Granados Borraz |
| 5 | **Agujero Negro AR** | `hoyo_negro/hoyo_negro.html` | Experiencia WebAR sobre cámara trasera con agujero negro 3D por **raymarching GLSL** (lente gravitacional, disco de acreción con ruido fBm/Perlin, efecto Doppler), controles orbitales, audio espacial y globos informativos sobre espaguetización. | Three.js r128, OrbitControls, Shader GLSL, `getUserMedia`, Cloudinary CDN | París Abril Granados Borraz |
| 6 | **Foto Corredor AR** | `foto_corredor/foto-corredor.html` | Fotomatón WebAR con cámara frontal/trasera, detección corporal, facial y de manos en tiempo real, astronauta escalable (cuerpo completo o selfie), reacción al **gesto de la paz**, captura PNG con marca de agua y compartir en redes. | MediaPipe Holistic, `getUserMedia`, Canvas 2D, Web Share API | París Abril Granados Borraz |
| 7 | **Fases de la Luna 3D** | `marcador_luna/fases-luna.html` | Visor 3D interactivo de las **8 fases lunares** con textura procedural equirectangular (`1024×512`) y mapa de relieve (`bumpMap`), cámara trasera opcional (respaldo de cielo estrellado), porcentaje iluminado, ficha astronómica y reproducción automática. | Three.js r128, Canvas 2D procedural, PointerEvents, `getUserMedia` | Aquiles Ortiz Zambrano |
| 8 | **Foto Astronauta AR** | `foto_astronauta/foto-astronauta.html` | Fotomatón WebAR con detección facial individual y grupal en tiempo real, casco espacial 3D con visor transparente calibrado al rostro e inclinación (`roll`), cámara dual, modo demostración, captura PNG y compartir en redes. | MediaPipe Face Detection 0.4, `getUserMedia`, Canvas 2D, Web Share API | Aquiles Ortiz Zambrano |
| 9 | **Foto Espacial** | `foto_espacial/foto-espacial.html` | Fotomatón espacial en Canvas 2D con cámara dual, dos marcos temáticos (**Explorador** y **Familia**), alternancia de filtro de color, modo demostración sin cámara, captura PNG de alta resolución y modal editable (`#PlanetarioTuxtla`). | `getUserMedia`, Canvas 2D, Clipboard API, Web Share API | Aquiles Ortiz Zambrano |

---

## Estructura del repositorio

```text
planetario_qr/
├── README.md                 # Documentación principal del repositorio
├── requirements.txt          # Requisitos de entorno, dependencias CDN y servidor local
├── .gitignore                # Exclusiones de control de versiones
├── assets/                   # Logos institucionales y recursos gráficos compartidos
│   ├── logo-planetario-tuxtla.png
│   ├── logo-agencia-digital.png
│   ├── astronauta.png
│   ├── base.png
│   ├── signo-paz.png
│   ├── planetario_foto.jpg
│   └── planetario_logo.jpeg
├── theme/
│   └── paleta.css            # Tema oficial "Cosmos Azul Eléctrico", tipografías y .barra-logos-hud
├── bobina/                   # index.html, style.css (?v=24), script.js (?v=24)
├── sala_lumi/                # index.html, style.css (?v=18), script.js (?v=14)
├── satelite/                 # index.html, style.css (?v=24), script.js (?v=24), img/vista-mexico.jpg
├── entrada/                  # index.html, styles.css, script.js
├── hoyo_negro/               # hoyo_negro.html, hoyo-negro.css, hoyo-negro.js
├── foto_corredor/            # foto-corredor.html, foto-corredor.css, foto-corredor.js
├── marcador_luna/            # fases-luna.html, fases-luna.css, fases-luna.js, img/
├── foto_astronauta/          # foto-astronauta.html, foto-astronauta.css, foto-astronauta.js, img/
└── foto_espacial/            # foto-espacial.html, foto-espacial.css, foto-espacial.js, img/
```

---

## Arquitectura y tecnologías

El sistema sigue una **arquitectura estática 100% cliente**:

* **Sin build ni empaquetadores:** No requiere Node.js, npm, Webpack ni compilación. Todos los archivos se sirven directamente desde cualquier servidor HTTP estático.
* **Sin base de datos ni backend:** Toda la lógica, generación 3D, síntesis sonora, detección facial/corporal y exportación PNG se ejecuta en la memoria del navegador del visitante.
* **Librerías cliente vía CDN (open source — costo \$0 MXN):**
  * `@google/model-viewer` `4.0.0` (Apache 2.0)
  * `Three.js` `0.160.0` + `GLTFExporter` y `Three.js` `r128` + `OrbitControls` (MIT)
  * `@mediapipe/holistic` y `@mediapipe/face_detection@0.4` (Apache 2.0)
  * `Google Fonts`: **Jersey 10** y **Nunito** (SIL OFL)
  * **APIs nativas del navegador (W3C):** WebGL 2.0, Web Audio API, MediaDevices (`getUserMedia`), Canvas 2D, Clipboard API y Web Share API.
  * **Cloudinary CDN:** Audio espacial MP3, fotografía de bienvenida y video tour MP4 para `entrada/` y `hoyo_negro/`.

---

## Identidad visual y paleta de colores

Todos los módulos comparten la hoja de estilos [`theme/paleta.css`](theme/paleta.css) (**Cosmos Azul Eléctrico**):

| Token CSS | Hexadecimal | Uso principal |
| :--- | :---: | :--- |
| `--color-fondo-base` | `#020617` | Fondo espacial profundo |
| `--color-fondo` | `#071226` | Fondo secundario / paneles |
| `--color-superficie` | `#0f1f3d` | Tarjetas, modales y botones base |
| `--color-primario` | `#2563eb` | Acciones principales |
| `--color-secundario` | `#0284c7` | Degradados y estados activos |
| `--color-acento-neon` | `#38bdf8` | Bordes luminosos y realces |
| `--color-acento-luz` | `#a5f3fc` | Destellos e indicadores |
| `--color-texto` | `#ffffff` | Texto principal |
| `--color-texto-suave` | `#cbd5e1` | Subtítulos y leyendas |

* **Tipografías:** `Jersey 10` (títulos y encabezados HUD) y `Nunito` (textos descriptivos y controles).

---

## Requisitos previos

* **Navegador del visitante:** Android Chrome o iOS Safari moderno (o escritorio Chrome / Edge / Firefox) con soporte **WebGL 2.0**, **Web Audio API** y **Canvas 2D**.
* **Cámara y HTTPS:** Los módulos WebAR y fotomatones (`entrada/`, `hoyo_negro/`, `foto_corredor/`, `foto_astronauta/`, `foto_espacial/` y opcionalmente `marcador_luna/`) requieren **HTTPS** (o `localhost`) para que el navegador conceda permisos de cámara (`getUserMedia`) y Web Share API.
* **Conectividad:** Acceso a internet para cargar las librerías desde CDN públicas y los recursos multimedia en Cloudinary.
* **Desarrollo local:** Python 3.x (biblioteca estándar, sin paquetes externos) o la extensión **Live Server** en Visual Studio Code.

Consulta [`requirements.txt`](requirements.txt) para el detalle técnico completo de versiones y dependencias.

---

## Ejecución y pruebas en local

### 1. Clonar el repositorio

```bash
git clone https://github.com/TFPlayer08/planetario_qr.git
cd planetario_qr
```

### 2. Levantar el servidor local estático

**Opción A — Python 3 (recomendado, sin instalar paquetes):**

```bash
python -m http.server 5500 --bind 0.0.0.0
```

**Opción B — Visual Studio Code:**
Instala la extensión **Live Server** y abre el proyecto con **Go Live** en el puerto `5500`.

### 3. Rutas locales de los 9 módulos

| Módulo | URL local |
| :--- | :--- |
| Bobina de Tesla | `http://localhost:5500/bobina/` |
| Sala Luminiscencia | `http://localhost:5500/sala_lumi/` |
| Satélite GOES | `http://localhost:5500/satelite/` |
| Bienvenida del Planetario | `http://localhost:5500/entrada/` |
| Agujero Negro AR | `http://localhost:5500/hoyo_negro/hoyo_negro.html` |
| Foto Corredor AR | `http://localhost:5500/foto_corredor/foto-corredor.html` |
| Fases de la Luna 3D | `http://localhost:5500/marcador_luna/fases-luna.html` |
| Foto Astronauta AR | `http://localhost:5500/foto_astronauta/foto-astronauta.html` |
| Foto Espacial | `http://localhost:5500/foto_espacial/foto-espacial.html` |

> **Nota para pruebas desde celular en red Wi-Fi:** Reemplaza `localhost` por la IP local de tu equipo (ej. `http://192.168.1.x:5500/bobina/`). Para probar los módulos que requieren **cámara** desde un celular físico, utiliza un enlace **HTTPS** (GitHub Pages o un túnel HTTPS como Cloudflare Tunnel / ngrok), ya que los navegadores móviles bloquean `getUserMedia` sobre HTTP en IPs locales.

---

## Despliegue en producción

El repositorio está listo para publicación directa sin pasos de compilación:

* **GitHub Pages:** Activar en *Settings → Pages → Deploy from a branch* (`main`, carpeta `/ (root)`). Provee HTTPS automático y es compatible con los 9 módulos.
* **Nginx / Apache:** Copiar el contenido del repositorio en la raíz web (`/var/www/planetario_qr`), habilitar TLS/HTTPS (puerto `443`) y compresión Gzip/Brotli.
* **Control de caché:** Los visores 3D utilizan parámetros de versión (`?v=24`, `?v=18`, `?v=14`) y etiquetas `no-cache` para evitar estilos obsoletos en navegadores móviles.

---

## Privacidad, seguridad y rendimiento

* **Privacidad total del visitante:** Ningún módulo requiere registro ni recopila datos personales. El video de cámara, la detección de MediaPipe (pose, manos y rostro) y la composición de fotografías PNG se procesan **100% en el dispositivo del usuario** y nunca se suben a servidores externos.
* **Prevención XSS:** Todo texto dinámico en el DOM se inserta de forma segura mediante `.textContent`.
* **Gestión de recursos:** Los flujos de cámara y `ObjectURL` se liberan automáticamente al cerrar o cambiar de pestaña (`pagehide`).
* **Rendimiento móvil:** Modelos 3D generados proceduralmente en memoria (< 3 s de carga en Wi-Fi), `pixelRatio` acotado a `2.0` y control de frecuencia de inferencia en MediaPipe.

---

## Equipo de desarrollo y licencias

Proyecto desarrollado en el **Semillero de Aplicaciones y Tecnología de la ADITECH (SATA)** para el **Planetario Tuxtla** (Gobierno del Estado de Chiapas):

* **Dorian Alejandro** — `bobina/`, `sala_lumi/`, `satelite/`, configuración del repositorio y señalética QR.
* **París Abril Granados Borraz** — `entrada/`, `hoyo_negro/`, `foto_corredor/`, diseño base en Figma y paleta institucional (`theme/paleta.css`).
* **Aquiles Ortiz Zambrano** — `marcador_luna/`, `foto_astronauta/` y `foto_espacial/`.

**Licencias de dependencias:** 100% software y librerías de código abierto (MIT, Apache 2.0, SIL OFL) — Presupuesto de licencias: **\$0 MXN**.
