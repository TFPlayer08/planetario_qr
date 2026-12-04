/* Planetario Tuxtla · Sala Universo · Las fases de la Luna
   - Luna 3D con mapa de color de alto contraste + mapa de relieve (bumpMap)
     para que los cráteres y mares lunares tengan volumen real bajo la luz solar.
   - Luna de portada renderizada en Canvas de alta definición.
*/
'use strict';

const FASES = [
  {
    nombre: 'Luna nueva',
    descripcion: 'La Luna se alinea entre la Tierra y el Sol (conjunción). Su cara iluminada apunta hacia el Sol y hacia nosotros queda su hemisferio nocturno, donde la temperatura cae hasta -173 °C.',
    curiosidad: 'Dato astronómico: Solo en esta fase ocurren los eclipses solares y, junto con la gravedad del Sol, genera las mareas más altas (mareas vivas).'
  },
  {
    nombre: 'Luna creciente',
    descripcion: 'Al avanzar en su órbita al este del Sol, la luz solar ilumina su borde derecho. El resto del disco suele distinguirse tenue gracias al fenómeno de la "luz cenicienta".',
    curiosidad: '¿Sabías qué? La luz cenicienta es la luz del Sol reflejada por la Tierra hacia la Luna; se observa hacia el oeste poco después del atardecer.'
  },
  {
    nombre: 'Cuarto creciente',
    descripcion: 'Ha recorrido un cuarto de su órbita mensual formando un ángulo de 90° con el Sol y la Tierra. La frontera entre el día y la noche lunar (el terminador) proyecta largas sombras en los cráteres.',
    curiosidad: 'Dato astronómico: Es la mejor fase para observar cordilleras y cráteres con telescopio; además produce las mareas más suaves (mareas muertas).'
  },
  {
    nombre: 'Gibosa creciente',
    descripcion: 'Más de la mitad de su cara visible recibe luz solar, destacando los grandes mares basálticos oscuros formados por antiguas erupciones volcánicas hace más de 3,000 millones de años.',
    curiosidad: '¿Sabías qué? "Gibosa" proviene del latín y significa abultada; en esta etapa ya es visible desde media tarde hasta casi la madrugada.'
  },
  {
    nombre: 'Luna llena',
    descripcion: 'La Tierra se ubica entre el Sol y la Luna (oposición), iluminando de frente todo su hemisferio visible, donde la temperatura superficial alcanza hasta 127 °C durante el día lunar.',
    curiosidad: 'Dato astronómico: Solo en Luna llena pueden ocurrir los eclipses lunares, cuando la Tierra proyecta su sombra sobre el disco lunar.'
  },
  {
    nombre: 'Gibosa menguante',
    descripcion: 'Tras la oposición, la sombra avanza por el borde derecho conforme la Luna continúa su órbita. Los brillantes rayos de eyección de cráteres jóvenes como Tycho y Copérnico siguen destacando.',
    curiosidad: '¿Sabías qué? Siempre vemos la misma cara de la Luna porque tarda el mismo tiempo en rotar sobre su eje que en orbitar la Tierra (27.3 días).'
  },
  {
    nombre: 'Cuarto menguante',
    descripcion: 'Completa tres cuartas partes de su ciclo sinódico de 29.5 días. La luz solar rasante ilumina su mitad izquierda, resaltando el relieve de los Montes Apeninos y el Océano de las Tormentas.',
    curiosidad: 'Dato astronómico: Sale cerca de la medianoche y alcanza su mayor altura al amanecer, por lo que se observa claramente en el cielo de la mañana.'
  },
  {
    nombre: 'Luna menguante',
    descripcion: 'Último tramo de su órbita antes de reiniciar el ciclo lunar. Solo una fina franja oriental recibe luz solar directa mientras la Luna se aproxima visualmente a la posición del Sol.',
    curiosidad: 'Dato astronómico: Las misiones Apolo alunizaban con el Sol bajo como en esta fase para distinguir relieves y evitar temperaturas extremas.'
  }
];

const MS_POR_FASE = 2600;

const $ = id => document.getElementById(id);
const pantallaInicio = $('vista-inicio');
const pantallaLuna = $('vista-luna');
const elementoVideo = $('camara-fondo');

let faseActual = 2; // Inicia en Cuarto creciente (50%)
let animando = false;
let modeloIniciado = false;
let escena, camara3D, renderizador, luna, luzSolar;
let objetivoAngulo = 0;
let anguloLuz = 0;
let anguloLunaX = 0.08;
let anguloLunaY = -0.15;
let distanciaCamara = 5.15;
let anteriorTimestamp = 0;
let transcurridoAnimacion = 0;
let flujoCamara = null;
let ultimoAviso = 0;
let lienzoTexturaCache = null;

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function avisar(mensaje) {
  const el = $('aviso');
  if (!el) return;
  el.textContent = mensaje;
  el.classList.remove('oculto');
  const token = ++ultimoAviso;
  window.setTimeout(() => {
    if (token === ultimoAviso) el.classList.add('oculto');
  }, 3000);
}

function fijarFase(numero, manual = true) {
  faseActual = ((numero % FASES.length) + FASES.length) % FASES.length;
  const fase = FASES[faseActual];
  objetivoAngulo = (2 * Math.PI * faseActual) / FASES.length;

  $('nombre-fase').textContent = fase.nombre;
  $('descripcion-fase').textContent = fase.descripcion;
  $('curiosidad-fase').textContent = fase.curiosidad;

  const fraccion = (1 - Math.cos(objetivoAngulo)) / 2;
  $('porcentaje-iluminado').textContent = `${Math.round(fraccion * 100)}%`;

  if (manual) detenerAnimacion();
}

function detenerAnimacion() {
  animando = false;
  $('btn-reproducir').setAttribute('aria-pressed', 'false');
  $('icono-reproducir').textContent = '▶';
}

function alternarAnimacion() {
  animando = !animando;
  transcurridoAnimacion = 0;
  $('btn-reproducir').setAttribute('aria-pressed', String(animando));
  $('icono-reproducir').textContent = animando ? '❚❚' : '▶';
}

async function activarCamara() {
  if (!navigator.mediaDevices?.getUserMedia) return false;
  if (flujoCamara) return true;
  try {
    flujoCamara = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
    });
    elementoVideo.srcObject = flujoCamara;
    await elementoVideo.play().catch(() => {});
    elementoVideo.classList.add('activa');
    return true;
  } catch (error) {
    flujoCamara = null;
    console.warn('Cámara no disponible:', error);
    avisar('Modo espacial sin cámara activado.');
    return false;
  }
}

function desactivarCamara() {
  if (flujoCamara) flujoCamara.getTracks().forEach(pista => pista.stop());
  flujoCamara = null;
  elementoVideo.srcObject = null;
  elementoVideo.classList.remove('activa');
}

function iniciarExperiencia(conCamara) {
  pantallaInicio.classList.add('oculto');
  pantallaLuna.classList.remove('oculto');
  if (!modeloIniciado) iniciarModelo3D();
  else ajustarRender();
  if (conCamara) activarCamara();
  else desactivarCamara();
}

// Genera el lienzo maestro de la superficie lunar con mares, cráteres y rayos de eyección.
function obtenerLienzoLunar() {
  if (lienzoTexturaCache) return lienzoTexturaCache;
  const ancho = 1024, alto = 512;
  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext('2d');

  let semilla = 75129;
  const aleatorio = () => {
    semilla = (1664525 * semilla + 1013904223) >>> 0;
    return semilla / 4294967296;
  };
  const matriz = (columnas, filas) => Array.from({ length: columnas * filas }, () => aleatorio());
  const capas = [
    { cols: 10, rows: 6, amp: 38, valores: matriz(10, 6) },
    { cols: 28, rows: 15, amp: 24, valores: matriz(28, 15) },
    { cols: 76, rows: 38, amp: 15, valores: matriz(76, 38) },
    { cols: 160, rows: 80, amp: 9, valores: matriz(160, 80) }
  ];

  function ruido(capa, x, y) {
    const fx = x * capa.cols, fy = y * (capa.rows - 1);
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const ax = fx - ix, ay = fy - iy;
    const sx = ax * ax * (3 - 2 * ax), sy = ay * ay * (3 - 2 * ay);
    const c = n => (n % capa.cols + capa.cols) % capa.cols;
    const a = capa.valores[iy * capa.cols + c(ix)];
    const b = capa.valores[iy * capa.cols + c(ix + 1)];
    const fila2 = Math.min(iy + 1, capa.rows - 1);
    const d = capa.valores[fila2 * capa.cols + c(ix)];
    const e = capa.valores[fila2 * capa.cols + c(ix + 1)];
    return (a + (b - a) * sx) * (1 - sy) + (d + (e - d) * sx) * sy;
  }

  const imagen = ctx.createImageData(ancho, alto);
  const datos = imagen.data;
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      let luminancia = 148;
      for (const capa of capas) luminancia += (ruido(capa, x / ancho, y / alto) - 0.5) * capa.amp * 2;
      luminancia += (aleatorio() - 0.5) * 18;
      luminancia = Math.max(58, Math.min(220, luminancia));
      const i = (y * ancho + x) * 4;
      datos[i] = luminancia;
      datos[i + 1] = luminancia - 1;
      datos[i + 2] = luminancia + 3;
      datos[i + 3] = 255;
    }
  }
  ctx.putImageData(imagen, 0, 0);

  // Grandes mares basálticos oscuros (Mare Imbrium, Serenitatis, Tranquillitatis, Procellarum, Crisium)
  const mares = [
    [0.64, 0.36, 0.13, 0.16, -0.25, 0.62],
    [0.74, 0.39, 0.09, 0.12, 0.18, 0.58],
    [0.79, 0.49, 0.10, 0.13, 0.32, 0.56],
    [0.83, 0.58, 0.07, 0.09, -0.15, 0.52],
    [0.90, 0.43, 0.05, 0.07, 0.10, 0.60],
    [0.54, 0.48, 0.15, 0.21, 0.22, 0.58],
    [0.58, 0.63, 0.10, 0.11, -0.28, 0.50],
    [0.30, 0.44, 0.11, 0.14, 0.14, 0.44],
    [0.16, 0.58, 0.09, 0.11, -0.22, 0.42]
  ];
  for (const [u, v, rx, ry, giro, op] of mares) {
    ctx.save();
    ctx.translate(u * ancho, v * alto);
    ctx.rotate(giro);
    ctx.scale(rx * ancho, ry * alto);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    grad.addColorStop(0, `rgba(28, 33, 46, ${op})`);
    grad.addColorStop(0.58, `rgba(36, 41, 56, ${op * 0.65})`);
    grad.addColorStop(1, 'rgba(45, 50, 62, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rayos brillantes de cráteres jóvenes (tipo Tycho y Copernicus)
  const crateresRayos = [
    [0.69 * ancho, 0.76 * alto, 11, 18],
    [0.62 * ancho, 0.48 * alto, 9, 14],
    [0.53 * ancho, 0.46 * alto, 7, 11]
  ];
  for (const [cx, cy, rBase, numRayos] of crateresRayos) {
    ctx.save();
    ctx.translate(cx, cy);
    for (let k = 0; k < numRayos; k++) {
      const ang = (k / numRayos) * Math.PI * 2 + aleatorio() * 0.3;
      const largo = rBase * (4.5 + aleatorio() * 6.5);
      const grad = ctx.createLinearGradient(0, 0, Math.cos(ang) * largo, Math.sin(ang) * largo);
      grad.addColorStop(0, 'rgba(238, 242, 255, 0.32)');
      grad.addColorStop(0.4, 'rgba(220, 226, 245, 0.14)');
      grad.addColorStop(1, 'rgba(220, 226, 245, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5 + aleatorio() * 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * largo, Math.sin(ang) * largo);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Cráteres de impacto con borde iluminado, piso oscuro y pico central
  for (let i = 0; i < 1250; i++) {
    const x = aleatorio() * ancho;
    const y = aleatorio() * alto;
    const r = (aleatorio() ** 3.1) * 19 + 0.7;
    const r2 = r * (1.25 + aleatorio() * 0.25);

    const grad = ctx.createRadialGradient(x - r * 0.18, y - r * 0.18, r * 0.1, x, y, r2);
    grad.addColorStop(0, 'rgba(30, 35, 50, 0.52)');
    grad.addColorStop(0.54, 'rgba(48, 53, 70, 0.38)');
    grad.addColorStop(0.76, 'rgba(235, 240, 252, 0.36)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r2, 0, Math.PI * 2);
    ctx.fill();

    if (r > 3) {
      // Sombra interna del borde del cráter
      ctx.beginPath();
      ctx.arc(x, y, r * 0.78, Math.PI * 0.85, Math.PI * 1.85);
      ctx.strokeStyle = 'rgba(20, 24, 36, 0.45)';
      ctx.lineWidth = Math.max(0.8, r * 0.16);
      ctx.stroke();

      // Borde opuesto brillante
      ctx.beginPath();
      ctx.arc(x, y, r * 0.82, -Math.PI * 0.15, Math.PI * 0.8);
      ctx.strokeStyle = 'rgba(240, 244, 255, 0.34)';
      ctx.lineWidth = Math.max(0.7, r * 0.13);
      ctx.stroke();
    }
  }

  lienzoTexturaCache = canvas;
  return canvas;
}

// Dibuja la Luna de la portada con textura lunar real, mares, cráteres y sombreado esférico 3D
function dibujarLunaPortada() {
  const canvas = $('luna-portada');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const r = w / 2;
  const fuente = obtenerLienzoLunar();

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.arc(r, r, r - 1, 0, Math.PI * 2);
  ctx.clip();

  // Proyección esférica de la textura lunar sobre el disco de portada
  const imgOut = ctx.createImageData(w, h);
  const out = imgOut.data;
  const srcCtx = fuente.getContext('2d');
  const sw = fuente.width, sh = fuente.height;
  const srcData = srcCtx.getImageData(0, 0, sw, sh).data;

  // Dirección de iluminación para la portada (gibosa iluminada con relieve dramático)
  const lx = -0.42, ly = -0.28, lz = 0.86;

  for (let py = 0; py < h; py++) {
    const ny = (py - r) / r;
    for (let px = 0; px < w; px++) {
      const nx = (px - r) / r;
      const dist2 = nx * nx + ny * ny;
      if (dist2 > 1) continue;
      const nz = Math.sqrt(1 - dist2);

      // Coordenadas esféricas hacia equirectangular (centradas en la cara visible)
      const lon = Math.atan2(nx, nz);
      const lat = Math.asin(ny);
      const u = ((0.66 + lon / (2 * Math.PI)) % 1 + 1) % 1;
      const v = Math.max(0, Math.min(1, 0.5 + lat / Math.PI));

      const sx = Math.min(sw - 1, Math.floor(u * sw));
      const sy = Math.min(sh - 1, Math.floor(v * sh));
      const si = (sy * sw + sx) * 4;

      // Gradiente local para simular relieve (bump) en la portada
      const sx2 = Math.min(sw - 1, sx + 2);
      const sy2 = Math.min(sh - 1, sy + 2);
      const h0 = srcData[si];
      const hx = srcData[(sy * sw + sx2) * 4];
      const hy = srcData[(sy2 * sw + sx) * 4];
      const bump = ((h0 - hx) * 0.7 + (h0 - hy) * 0.5) * 0.008;

      const dot = Math.max(0, nx * lx + ny * ly + nz * lz + bump);
      const luz = 0.12 + 0.98 * Math.pow(dot, 0.78);
      const limb = 0.68 + 0.32 * Math.pow(nz, 0.45);
      const factor = luz * limb;

      const oi = (py * w + px) * 4;
      out[oi] = Math.min(255, srcData[si] * factor * 1.05);
      out[oi + 1] = Math.min(255, srcData[si + 1] * factor * 1.04);
      out[oi + 2] = Math.min(255, srcData[si + 2] * factor * 1.1);
      out[oi + 3] = 255;
    }
  }
  ctx.putImageData(imgOut, 0, 0);

  // Halo atmosférico sutil en el borde
  const borde = ctx.createRadialGradient(r, r, r * 0.82, r, r, r);
  borde.addColorStop(0, 'rgba(0, 0, 0, 0)');
  borde.addColorStop(1, 'rgba(18, 22, 48, 0.55)');
  ctx.fillStyle = borde;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function iniciarModelo3D() {
  modeloIniciado = true;
  if (typeof THREE === 'undefined') {
    $('mensaje-modelo').classList.remove('oculto');
    return;
  }
  const contenedor = $('lienzo-3d');
  try {
    escena = new THREE.Scene();
    camara3D = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camara3D.position.set(0, 0, distanciaCamara);
    renderizador = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderizador.setClearColor(0x000000, 0);
    renderizador.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderizador.outputEncoding = THREE.sRGBEncoding;
    contenedor.appendChild(renderizador.domElement);

    const lienzoBase = obtenerLienzoLunar();
    const textura = new THREE.CanvasTexture(lienzoBase);
    textura.wrapS = THREE.RepeatWrapping;
    textura.anisotropy = 4;

    const geometria = new THREE.SphereGeometry(1.52, 80, 56);
    const material = new THREE.MeshStandardMaterial({
      map: textura,
      bumpMap: textura,
      bumpScale: 0.055,
      roughness: 0.92,
      metalness: 0.02
    });
    luna = new THREE.Mesh(geometria, material);
    luna.rotation.set(anguloLunaX, anguloLunaY, 0);
    escena.add(luna);

    // Brillo ceniciento suave para distinguir la textura aún en la parte nocturna
    escena.add(new THREE.AmbientLight(0x9cb0dc, 0.12));
    luzSolar = new THREE.DirectionalLight(0xfffcf5, 2.85);
    escena.add(luzSolar);

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 44, 32),
      new THREE.MeshBasicMaterial({ color: 0xa6b2ff, transparent: true, opacity: 0.085, side: THREE.BackSide, depthWrite: false })
    );
    escena.add(halo);

    prepararGestos(contenedor);
    window.addEventListener('resize', ajustarRender);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(ajustarRender).observe(contenedor);
    ajustarRender();
    anguloLuz = objetivoAngulo;
    colocarLuz(anguloLuz);
    requestAnimationFrame(dibujar);
  } catch (err) {
    console.error('No se pudo iniciar Three.js:', err);
    $('mensaje-modelo').classList.remove('oculto');
  }
}

function ajustarRender() {
  if (!renderizador || !camara3D) return;
  const area = $('lienzo-3d').getBoundingClientRect();
  const w = Math.max(1, Math.round(area.width));
  const h = Math.max(1, Math.round(area.height));
  camara3D.aspect = w / h;
  camara3D.updateProjectionMatrix();
  renderizador.setSize(w, h, false);
  const propor = w / h;
  const escalaAspecto = Math.min(1, Math.max(0.5, propor));
  camara3D.position.z = distanciaCamara / escalaAspecto;
}

function colocarLuz(angulo) {
  if (!luzSolar) return;
  luzSolar.position.set(Math.sin(angulo) * 7, 0.02, -Math.cos(angulo) * 7);
}

function dibujar(timestamp) {
  requestAnimationFrame(dibujar);
  if (!renderizador || !luna || pantallaLuna.classList.contains('oculto')) {
    anteriorTimestamp = timestamp;
    return;
  }
  const dt = anteriorTimestamp ? Math.min(timestamp - anteriorTimestamp, 90) : 0;
  anteriorTimestamp = timestamp;
  if (animando && !document.hidden) {
    transcurridoAnimacion += dt;
    if (transcurridoAnimacion >= MS_POR_FASE) {
      transcurridoAnimacion -= MS_POR_FASE;
      fijarFase(faseActual + 1, false);
    }
  }
  const diferencia = Math.atan2(Math.sin(objetivoAngulo - anguloLuz), Math.cos(objetivoAngulo - anguloLuz));
  anguloLuz += diferencia * (prefersReducedMotion ? 1 : 0.105);
  colocarLuz(anguloLuz);
  luna.rotation.x += (anguloLunaX - luna.rotation.x) * 0.16;
  luna.rotation.y += (anguloLunaY - luna.rotation.y) * 0.16;
  renderizador.render(escena, camara3D);
}

function prepararGestos(contenedor) {
  let arrastrando = false;
  let xAnterior = 0, yAnterior = 0;
  let distanciaInicial = 0;
  const punteros = new Map();

  contenedor.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    punteros.set(event.pointerId, { x: event.clientX, y: event.clientY });
    contenedor.setPointerCapture(event.pointerId);
    if (punteros.size === 1) {
      arrastrando = true;
      xAnterior = event.clientX;
      yAnterior = event.clientY;
    } else if (punteros.size === 2) {
      arrastrando = false;
      const [a, b] = [...punteros.values()];
      distanciaInicial = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });

  contenedor.addEventListener('pointermove', event => {
    if (!punteros.has(event.pointerId)) return;
    punteros.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      const nuevaDistancia = Math.hypot(a.x - b.x, a.y - b.y);
      if (distanciaInicial) {
        distanciaCamara = Math.max(3.8, Math.min(7.8, (distanciaCamara * distanciaInicial) / nuevaDistancia));
      }
      distanciaInicial = nuevaDistancia;
      ajustarRender();
    } else if (arrastrando && punteros.size === 1) {
      anguloLunaY += (event.clientX - xAnterior) * 0.009;
      anguloLunaX = Math.max(-0.65, Math.min(0.65, anguloLunaX + (event.clientY - yAnterior) * 0.006));
      xAnterior = event.clientX;
      yAnterior = event.clientY;
    }
  });

  function finalizar(event) {
    punteros.delete(event.pointerId);
    arrastrando = false;
    distanciaInicial = 0;
    if (punteros.size === 1) {
      const a = [...punteros.values()][0];
      xAnterior = a.x;
      yAnterior = a.y;
      arrastrando = true;
    }
  }

  contenedor.addEventListener('pointerup', finalizar);
  contenedor.addEventListener('pointercancel', finalizar);
  contenedor.addEventListener('wheel', event => {
    event.preventDefault();
    distanciaCamara = Math.max(3.8, Math.min(7.8, distanciaCamara + event.deltaY * 0.003));
    ajustarRender();
  }, { passive: false });
}

function dibujarMiniFasesPortada() {
  const canvas = $('mini-fases-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const fuente = obtenerLienzoLunar();
  const srcCtx = fuente.getContext('2d');
  const sw = fuente.width, sh = fuente.height;
  const srcData = srcCtx.getImageData(0, 0, sw, sh).data;

  ctx.clearRect(0, 0, w, h);

  const total = 8;
  const r = 24;
  const diam = r * 2;
  const paso = w / total;

  for (let i = 0; i < total; i++) {
    const cx = Math.round(paso * (i + 0.5));
    const cy = Math.round(h * 0.5);
    // Ángulo de fase real: 0 = Nueva, PI/2 = Cuarto creciente, PI = Llena, 3PI/2 = Cuarto menguante
    const ang = (2 * Math.PI * i) / total;
    const lx = Math.sin(ang);
    const ly = -0.08;
    const lz = -Math.cos(ang);

    // Resplandor exterior suave alrededor de cada mini luna (Cosmos Azul Eléctrico)
    const halo = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.38);
    halo.addColorStop(0, 'rgba(125, 211, 252, 0.28)');
    halo.addColorStop(1, 'rgba(125, 211, 252, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.38, 0, Math.PI * 2);
    ctx.fill();

    const imgFase = ctx.createImageData(diam, diam);
    const out = imgFase.data;

    for (let py = 0; py < diam; py++) {
      const ny = (py - r + 0.5) / r;
      for (let px = 0; px < diam; px++) {
        const nx = (px - r + 0.5) / r;
        const dist2 = nx * nx + ny * ny;
        if (dist2 > 1) continue;
        const nz = Math.sqrt(1 - dist2);

        const lon = Math.atan2(nx, nz);
        const lat = Math.asin(ny);
        const u = ((0.66 + lon / (2 * Math.PI)) % 1 + 1) % 1;
        const v = Math.max(0, Math.min(1, 0.5 + lat / Math.PI));

        const sx = Math.min(sw - 1, Math.floor(u * sw));
        const sy = Math.min(sh - 1, Math.floor(v * sh));
        const si = (sy * sw + sx) * 4;
        const base = srcData[si];

        // Relieve de cráteres y terminador suave
        const dot = nx * lx + ny * ly + nz * lz;
        const iluminado = Math.max(0, Math.min(1, (dot + 0.08) / 0.18));
        const intensidadSol = Math.pow(Math.max(0, dot), 0.72);
        const limb = 0.72 + 0.28 * Math.pow(nz, 0.45);

        // Lado iluminado (tono perlado/dorado cálido) vs lado nocturno (brillo ceniciento violeta espacial)
        const solR = base * 1.24 * (0.35 + 0.75 * intensidadSol) * limb;
        const solG = base * 1.16 * (0.35 + 0.75 * intensidadSol) * limb;
        const solB = base * 1.02 * (0.35 + 0.75 * intensidadSol) * limb;

        const nocheR = (base * 0.42 + 42) * limb;
        const nocheG = (base * 0.34 + 28) * limb;
        const nocheB = (base * 0.65 + 78) * limb;

        const oi = (py * diam + px) * 4;
        out[oi] = Math.min(255, nocheR + (solR - nocheR) * iluminado);
        out[oi + 1] = Math.min(255, nocheG + (solG - nocheG) * iluminado);
        out[oi + 2] = Math.min(255, nocheB + (solB - nocheB) * iluminado);
        // Suavizado antialias en el borde del círculo
        const alphaBorde = Math.max(0, Math.min(1, (1 - Math.sqrt(dist2)) * r));
        out[oi + 3] = Math.round(alphaBorde * 255);
      }
    }

    const temp = document.createElement('canvas');
    temp.width = diam;
    temp.height = diam;
    temp.getContext('2d').putImageData(imgFase, 0, 0);
    ctx.drawImage(temp, cx - r, cy - r);

    // Contorno luminoso fino para definir cada luna
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

$('btn-iniciar').addEventListener('click', () => iniciarExperiencia(true));
$('btn-sin-camara')?.addEventListener('click', () => iniciarExperiencia(false));
$('btn-anterior').addEventListener('click', () => fijarFase(faseActual - 1));
$('btn-siguiente').addEventListener('click', () => fijarFase(faseActual + 1));
$('btn-reproducir').addEventListener('click', alternarAnimacion);
window.addEventListener('pagehide', desactivarCamara);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) anteriorTimestamp = 0;
});

dibujarLunaPortada();
dibujarMiniFasesPortada();
fijarFase(2, false);
