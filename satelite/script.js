import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const visor = document.querySelector('#visor-satelite');
const btnTransmit = document.querySelector('#btn-transmit');
const btnScan = document.querySelector('#btn-scan');
const hotspots = document.querySelectorAll('.hotspot');

const statusCaption = document.querySelector('#status-caption');
const zoomBubble = document.querySelector('#zoom-bubble');
const zoomBubbleText = document.querySelector('#zoom-bubble-text');

const txProgressPill = document.querySelector('#tx-progress-pill');
const txTimerLabel = document.querySelector('#tx-timer-label');
const txBarFill = document.querySelector('#tx-bar-fill');

const conusModal = document.querySelector('#conus-modal');
const conusImg = document.querySelector('#conus-img');
const btnCloseModal = document.querySelector('#btn-close-modal');
const btnCloseModalX = document.querySelector('#btn-close-modal-x');

const TEXTO_DEFAULT_CAPTION = "El satélite GOES vigila huracanes y el clima de la Tierra a 35,786 km.";

function actualizarCaption(texto) {
  if (statusCaption) {
    statusCaption.textContent = texto;
  }
}

function mostrarBurbujaZoom(texto) {
  if (!zoomBubble || !zoomBubbleText) return;
  zoomBubbleText.textContent = texto;
  zoomBubble.hidden = false;
  if (statusCaption) statusCaption.hidden = true;
  zoomBubble.style.animation = 'none';
  void zoomBubble.offsetWidth;
  zoomBubble.style.animation = '';
}

function ocultarBurbujaZoom() {
  if (zoomBubble) {
    zoomBubble.hidden = true;
  }
  if (statusCaption) {
    statusCaption.hidden = false;
  }
}

// =========================================================
// DETECTOR AUTOMÁTICO DE LA IMAGEN EN LA CARPETA ./img/
// =========================================================
async function detectarImagenConus() {
  const carpetas = ['./img/', './img/img/', '../img/'];
  for (const dir of carpetas) {
    try {
      const res = await fetch(dir);
      if (res.ok) {
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const enlaces = Array.from(doc.querySelectorAll('a'));
        const imgEnlace = enlaces.find(a => {
          const href = a.getAttribute('href') || '';
          return /\.(jpg|jpeg|png|webp|gif|avif)$/i.test(href);
        });
        if (imgEnlace) {
          const href = imgEnlace.getAttribute('href');
          const urlFinal = href.startsWith('http') || href.startsWith('/') ? href : dir + href;
          conusImg.src = urlFinal;
          return;
        }
      }
    } catch (e) {}
  }

  const nombresComunes = [
    './img/vista-mexico.jpg', './img/conus.jpg', './img/conus.png', './img/conus.jpeg', './img/conus.webp',
    './img/goes.jpg', './img/goes.png', './img/satelite.jpg', './img/satelite.png',
    './img/img.jpg', './img/img.png', './img/imagen.jpg', './img/imagen.png'
  ];
  for (const ruta of nombresComunes) {
    try {
      const r = await fetch(ruta, { method: 'HEAD' });
      if (r.ok) {
        conusImg.src = ruta;
        return;
      }
    } catch (e) {}
  }
}

detectarImagenConus();

// Diccionario educativo de las 3 partes del satélite GOES (acerca la pieza a la burbuja sin dejar hueco negro)
const datosPartes = {
  paneles: {
    texto: "1. Paneles Solares: Alas fotovoltaicas articuladas que siguen al Sol para alimentar al satélite.",
    target: "2.15m -0.05m 0.05m",
    orbita: "12deg 70deg 4.9m"
  },
  antena: {
    texto: "2. Antena de Banda L: Plato parabólico de alta ganancia que transmite imágenes CONUS a la Tierra.",
    target: "0m 0.95m 0.15m",
    orbita: "15deg 66deg 3.2m"
  },
  sensor: {
    texto: "3. Cámara ABI (Sensor): Telescopio óptico e infrarrojo que fotografía continentes y huracanes.",
    target: "0m -1.15m 0.25m",
    orbita: "12deg 82deg 3.1m"
  }
};

// =========================================================================
// TEXTURAS PROCEDURALES PBR (Lámina de Oro MLI Arrugada + Celdas Solares)
// =========================================================================
function crearTexturaOroMLI() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Fondo dorado Kapton
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#eab308');
  grad.addColorStop(0.5, '#ca8a04');
  grad.addColorStop(1, '#facc15');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Pliegues térmicos de la manta espacial MLI
  for (let i = 0; i < 160; i++) {
    const x1 = Math.random() * 256;
    const y1 = Math.random() * 256;
    const x2 = x1 + (Math.random() - 0.5) * 48;
    const y2 = y1 + (Math.random() - 0.5) * 48;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.38)' : 'rgba(133, 77, 14, 0.42)';
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Costuras de paneles térmicos
  ctx.strokeStyle = 'rgba(113, 63, 18, 0.65)';
  ctx.lineWidth = 2;
  for (let p = 64; p < 256; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function crearTexturaPanelSolar() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Fondo azul zafiro fotovoltaico
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#172554');
  grad.addColorStop(0.5, '#1e40af');
  grad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Retícula fina de obleas solares
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
  ctx.lineWidth = 1;
  const pasoX = 16;
  const pasoY = 32;
  for (let x = 0; x <= 256; x += pasoX) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += pasoY) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Busbars plateados principales
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.lineWidth = 3;
  for (let y = 64; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ==========================================================
// 1. GENERADOR DEL SATÉLITE ESPACIAL DETALLADO (Three.js)
// ==========================================================
function crearSateliteGOES3D() {
  const escena = new THREE.Scene();
  const satelite = new THREE.Group();

  const texOro = crearTexturaOroMLI();
  const texSolar = crearTexturaPanelSolar();

  const matOroMLI = new THREE.MeshStandardMaterial({
    name: 'Mat_Cuerpo',
    map: texOro,
    color: 0xf5b014,
    roughness: 0.26,
    metalness: 0.86
  });
  const matPlataAero = new THREE.MeshStandardMaterial({
    name: 'Mat_Plata',
    color: 0xdbe4ef,
    roughness: 0.22,
    metalness: 0.92
  });
  const matCarbono = new THREE.MeshStandardMaterial({
    name: 'Mat_Carbono',
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.75
  });
  const matPaneles = new THREE.MeshStandardMaterial({
    name: 'Mat_Paneles',
    map: texSolar,
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.82
  });
  const matMarcoPanel = new THREE.MeshStandardMaterial({
    name: 'Mat_MarcoPanel',
    color: 0x94a3b8,
    roughness: 0.32,
    metalness: 0.85
  });
  const matAntena = new THREE.MeshStandardMaterial({
    name: 'Mat_Antena',
    color: 0xf1f5f9,
    roughness: 0.28,
    metalness: 0.72,
    side: THREE.DoubleSide
  });
  const matLente = new THREE.MeshStandardMaterial({
    name: 'Mat_Lente',
    color: 0x0ea5e9,
    roughness: 0.06,
    metalness: 0.96
  });
  const matHaz = new THREE.MeshStandardMaterial({
    name: 'Mat_Haz',
    color: 0x000000,
    transparent: true,
    opacity: 0.01,
    roughness: 1
  });

  // -----------------------------------------------------------------
  // A. BUS PRINCIPAL AEROESPACIAL (Inspirado en las fotos de referencia)
  // -----------------------------------------------------------------
  // Cuerpo central compuesto (módulo de propulsión y aviónica con manta dorada MLI)
  const busCore = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.55, 1.12), matOroMLI);
  satelite.add(busCore);

  // Chaflanes / Módulos laterales octogonales en lámina dorada
  const busOct = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.48, 8), matOroMLI);
  busOct.rotation.y = Math.PI / 8;
  satelite.add(busOct);

  // Costillas estructurales de titanio/carbono en las esquinas y anillos
  for (let yPos of [-0.78, 0.0, 0.78]) {
    const marcoBus = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 1.18), matCarbono);
    marcoBus.position.y = yPos;
    satelite.add(marcoBus);
  }

  for (let xCorner of [-0.59, 0.59]) {
    for (let zCorner of [-0.56, 0.56]) {
      const vigaV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.58, 0.07), matCarbono);
      vigaV.position.set(xCorner, 0, zCorner);
      satelite.add(vigaV);
    }
  }

  // Radiadores térmicos de aluminio con rejillas (Louvers frontales y traseros)
  for (let zSide of [-1, 1]) {
    const placaRad = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.06), matPlataAero);
    placaRad.position.set(0, 0.08, zSide * 0.58);
    satelite.add(placaRad);

    // Persianas térmicas (Louvers)
    for (let l = -3; l <= 3; l++) {
      const rejilla = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.08), matCarbono);
      rejilla.position.set(0, 0.08 + l * 0.11, zSide * 0.59);
      satelite.add(rejilla);
    }
  }

  // Tanques esféricos laterales de hidracina y sensores estelares (Star Trackers)
  for (let zPos of [-0.26, 0.26]) {
    const domo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), matPlataAero);
    domo.position.set(-0.62, 0.35, zPos);
    satelite.add(domo);
  }

  // Star Trackers (2 pequeños telescopios de navegación inclinados)
  for (let s of [-1, 1]) {
    const tracker = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.22, 14), matPlataAero);
    tracker.position.set(0.52 * s, 0.58, 0.62);
    tracker.rotation.x = 0.55;
    tracker.rotation.z = -0.3 * s;
    satelite.add(tracker);
  }

  // -----------------------------------------------------------------
  // B. 1. ALAS DE PANELES SOLARES MULTI-SECCIÓN CON BRAZO YOKE (Hotspot 1)
  // -----------------------------------------------------------------
  const grupoAlas = new THREE.Group();
  // Inclinación de 22° hacia la cámara para lucir la retícula azul de celdas solares
  grupoAlas.rotation.x = 0.38;

  for (let side of [-1, 1]) {
    // Eje motorizado (SADA - Solar Array Drive Assembly)
    const motorSolar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.28, 16), matPlataAero);
    motorSolar.rotation.z = Math.PI / 2;
    motorSolar.position.set(side * 0.68, 0.1, 0);
    grupoAlas.add(motorSolar);

    // Brazo triangular Yoke (como en las imágenes de referencia)
    for (let vYoke of [-1, 1]) {
      const tirante = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8), matPlataAero);
      tirante.position.set(side * 0.94, 0.1 + vYoke * 0.14, 0);
      tirante.rotation.z = Math.PI / 2 - (side * vYoke * 0.42);
      grupoAlas.add(tirante);
    }

    // 3 Paneles Fotovoltaicos articulados por ala (con bisagras entre ellos)
    const numSegmentos = 3;
    const anchoSeg = 0.62;
    const altoSeg = 1.12;
    const gap = 0.07;

    for (let seg = 0; seg < numSegmentos; seg++) {
      const xCentro = side * (1.48 + seg * (anchoSeg + gap));

      // Marco estructural de aluminio/carbono
      const marco = new THREE.Mesh(new THREE.BoxGeometry(anchoSeg, 0.038, altoSeg), matMarcoPanel);
      marco.position.set(xCentro, 0.1, 0);
      grupoAlas.add(marco);

      // Reverso térmico dorado/oscuro
      const celdaSolar = new THREE.Mesh(new THREE.BoxGeometry(anchoSeg - 0.04, 0.048, altoSeg - 0.04), matPaneles);
      celdaSolar.position.set(xCentro, 0.1, 0);
      grupoAlas.add(celdaSolar);

      // Bisagras metálicas entre paneles
      if (seg > 0) {
        const xBisagra = xCentro - side * ((anchoSeg + gap) / 2);
        for (let zH of [-0.36, 0.36]) {
          const bisagra = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), matPlataAero);
          bisagra.rotation.z = Math.PI / 2;
          bisagra.position.set(xBisagra, 0.1, zH);
          grupoAlas.add(bisagra);
        }
      }
    }
  }
  satelite.add(grupoAlas);

  // -----------------------------------------------------------------
  // C. 2. ANTENA PARABÓLICA DE MALLA / ALTA GANANCIA + BOOM (Hotspot 2)
  // -----------------------------------------------------------------
  const grupoAntena = new THREE.Group();
  grupoAntena.position.set(0, 0.82, 0);

  // Torre de soporte de telemetría
  const torreBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.28, 12), matCarbono);
  torreBase.position.y = 0.12;
  grupoAntena.add(torreBase);

  const mastilAntena = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 16), matPlataAero);
  mastilAntena.position.y = 0.36;
  grupoAntena.add(mastilAntena);

  // Plato parabólico sólido de doble pared (visible desde cualquier ángulo, arriba y abajo)
  const grupoPlato = new THREE.Group();
  grupoPlato.position.set(0, 0.54, 0.05);
  grupoPlato.rotation.x = 0.22;

  // Perfil parabólico cerrado con grosor real (LatheGeometry)
  const ptsParabola = [];
  const numPasosP = 18;
  // Cara superior cóncava (del centro hacia el borde)
  for (let i = 0; i <= numPasosP; i++) {
    const t = i / numPasosP;
    const r = t * 0.76;
    const y = (t * t) * 0.24;
    ptsParabola.push(new THREE.Vector2(r, y));
  }
  // Cara inferior convexa (del borde de regreso al centro con grosor de 0.045m)
  for (let i = numPasosP; i >= 0; i--) {
    const t = i / numPasosP;
    const r = t * 0.76;
    const y = (t * t) * 0.24 - 0.045;
    ptsParabola.push(new THREE.Vector2(r, y));
  }
  const geoPlatoSolido = new THREE.LatheGeometry(ptsParabola, 36);
  const plato = new THREE.Mesh(geoPlatoSolido, matAntena);
  grupoPlato.add(plato);

  // Aro metálico perimetral en el borde del plato
  const aroBorde = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.024, 12, 36), matPlataAero);
  aroBorde.rotation.x = Math.PI / 2;
  aroBorde.position.y = 0.22;
  grupoPlato.add(aroBorde);

  const basePlato = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.1, 20), matPlataAero);
  basePlato.position.y = -0.06;
  grupoPlato.add(basePlato);

  // Trípode subreflector y Feed Horn central
  for (let t = 0; t < 3; t++) {
    const angT = (t / 3) * Math.PI * 2;
    const pataTripode = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.54, 8), matPlataAero);
    pataTripode.position.set(Math.sin(angT) * 0.22, 0.24, Math.cos(angT) * 0.22);
    pataTripode.rotation.z = Math.sin(angT) * 0.44;
    pataTripode.rotation.x = -Math.cos(angT) * 0.44;
    grupoPlato.add(pataTripode);
  }

  const subReflector = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.08, 20), matPlataAero);
  subReflector.position.y = 0.46;
  const domoReceptor = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), matOroMLI);
  domoReceptor.position.y = 0.52;
  grupoPlato.add(subReflector, domoReceptor);

  grupoAntena.add(grupoPlato);

  // Boom largo diagonal del Magnetómetro (como en la foto inferior izquierda del GOES)
  const grupoBoom = new THREE.Group();
  grupoBoom.position.set(-0.45, 0.05, -0.35);
  grupoBoom.rotation.z = 0.68;
  grupoBoom.rotation.x = -0.25;

  const brazoMag = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 1.55, 8), matPlataAero);
  brazoMag.position.y = 0.75;
  const sensorMag = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), matOroMLI);
  sensorMag.position.y = 1.55;
  grupoBoom.add(brazoMag, sensorMag);
  grupoAntena.add(grupoBoom);

  satelite.add(grupoAntena);

  // -----------------------------------------------------------------
  // D. 3. MÓDULO ÓPTICO ABI + BRAZOS DE RADAR INFERIORES (Hotspot 3)
  // -----------------------------------------------------------------
  const grupoSensor = new THREE.Group();
  grupoSensor.position.set(0, -0.82, 0);

  // Banco óptico de carbono y plata
  const bancoOptico = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.28, 0.92), matCarbono);
  bancoOptico.position.y = -0.12;
  grupoSensor.add(bancoOptico);

  // Brazos laterales inferiores de radar/altímetro (inspirados en la foto superior izquierda)
  for (let sideR of [-1, 1]) {
    const brazoRadar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.055, 0.14), matOroMLI);
    brazoRadar.position.set(sideR * 0.85, -0.18, 0.22);
    brazoRadar.rotation.z = -sideR * 0.18;
    brazoRadar.rotation.y = sideR * 0.22;

    const transductor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.22), matPlataAero);
    transductor.position.set(sideR * 1.35, -0.27, 0.32);
    grupoSensor.add(brazoRadar, transductor);
  }

  // Barril del Telescopio Multiespectral ABI recubierto en plata y oro
  const cilindroABI = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.38, 24), matPlataAero);
  cilindroABI.position.set(0, -0.36, 0.06);
  grupoSensor.add(cilindroABI);

  const parasolABI = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.27, 0.24, 24), matOroMLI);
  parasolABI.position.set(0, -0.58, 0.06);
  grupoSensor.add(parasolABI);

  const anilloLente = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.06, 24), matCarbono);
  anilloLente.position.set(0, -0.69, 0.06);
  grupoSensor.add(anilloLente);

  // Lente óptico/infrarrojo de germanio azul brillante
  const lenteGermanio = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), matLente);
  lenteGermanio.position.set(0, -0.71, 0.06);
  grupoSensor.add(lenteGermanio);

  // Cámaras secundarias de rayos (GLM - Geostationary Lightning Mapper)
  for (let xG of [-0.32, 0.32]) {
    const camGLM = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 16), matPlataAero);
    camGLM.position.set(xG, -0.32, 0.42);
    const lenteGLM = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 16), matLente);
    lenteGLM.position.set(xG, -0.41, 0.42);
    grupoSensor.add(camGLM, lenteGLM);
  }

  // Haz cónico de escaneo multiespectral
  const geoHaz = new THREE.ConeGeometry(1.45, 2.2, 28, 1, true);
  const haz = new THREE.Mesh(geoHaz, matHaz);
  haz.position.set(0, -1.75, 0.06);
  grupoSensor.add(haz);

  satelite.add(grupoSensor);

  escena.add(satelite);

  const exporter = new GLTFExporter();
  exporter.parse(
    escena,
    (glbBuffer) => {
      const blob = new Blob([glbBuffer], { type: 'model/gltf-binary' });
      visor.src = URL.createObjectURL(blob);
    },
    (error) => console.error('Error al generar Satélite GOES GLB:', error),
    { binary: true }
  );
}

crearSateliteGOES3D();

// ==========================================
// 2. AUDIO SINTÉTICO (Web Audio API)
// ==========================================
let audioCtx = null;
let intervalTelemetria = null;

function activarAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

window.addEventListener('pointerdown', activarAudio, { once: true });
window.addEventListener('touchstart', activarAudio, { once: true });

function sonarBeep(frecuencia = 1200, duracion = 0.09, volumen = 0.16) {
  try {
    activarAudio();
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frecuencia, audioCtx.currentTime);

    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(volumen, audioCtx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duracion);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + duracion);
  } catch (e) {}
}

// ==========================================
// 3. INTERACCIONES DEL USUARIO Y MODAL CONUS (6s)
// ==========================================
let transmitiendo = false;
let modoEscaneo = 0;
let parteSeleccionada = null;
let timerCountdown = null;
let timeoutModalConus = null;

function cerrarModalConus() {
  if (conusModal) {
    conusModal.hidden = true;
  }
}

if (btnCloseModal) btnCloseModal.addEventListener('click', cerrarModalConus);
if (btnCloseModalX) btnCloseModalX.addEventListener('click', cerrarModalConus);
if (conusModal) {
  conusModal.addEventListener('click', (e) => {
    if (e.target === conusModal) cerrarModalConus();
  });
}

const barraLogos = document.querySelector('.barra-logos-hud');

function actualizarOpacidadLogos() {
  if (!barraLogos || typeof visor.getCameraOrbit !== 'function') return;
  const orbit = visor.getCameraOrbit();
  const fov = typeof visor.getFieldOfView === 'function' ? visor.getFieldOfView() : 44;

  const zoomRadio = Math.max(0, Math.min(1, (11.0 - orbit.radius) / (11.0 - 2.6)));
  const zoomFov = Math.max(0, Math.min(1, (43.5 - fov) / (43.5 - 24)));
  const nivelZoom = Math.max(zoomRadio, zoomFov);

  barraLogos.style.opacity = (1 - nivelZoom * 0.88).toFixed(3);
}

visor.addEventListener('camera-change', actualizarOpacidadLogos);

function encuadrarSateliteCompleto(inmediato = false) {
  visor.setAttribute('camera-controls', '');
  visor.minCameraOrbit = "auto 35deg 2.4m";
  visor.maxCameraOrbit = "auto 105deg 11.5m";
  visor.minFieldOfView = "24deg";
  visor.maxFieldOfView = "44deg";
  visor.cameraTarget = "0m -0.22m 0m";
  visor.cameraOrbit = "28deg 74deg 11.4m";
  visor.fieldOfView = "44deg";
  if (inmediato && typeof visor.jumpCameraToGoal === 'function') {
    visor.jumpCameraToGoal();
  }
  actualizarOpacidadLogos();
}

function bloquearCamaraEnPunto(target, orbita, fov = "38deg") {
  visor.removeAttribute('camera-controls');
  visor.cameraTarget = target;
  visor.cameraOrbit = orbita;
  visor.fieldOfView = fov;
}

visor.addEventListener('load', () => {
  encuadrarSateliteCompleto(true);
  requestAnimationFrame(() => encuadrarSateliteCompleto(true));
  setTimeout(() => encuadrarSateliteCompleto(true), 80);

  const materiales = visor.model.materials;
  const matAntena = materiales.find(m => m.name === 'Mat_Antena');
  const matLente = materiales.find(m => m.name === 'Mat_Lente');
  const matHaz = materiales.find(m => m.name === 'Mat_Haz');

  function detenerTransmision() {
    transmitiendo = false;
    visor.autoRotate = false;
    if (matAntena) matAntena.setEmissiveFactor([0, 0, 0]);

    btnTransmit.textContent = "Transmitir";
    btnTransmit.classList.remove('active-transmit');
    if (txProgressPill) txProgressPill.hidden = true;
    if (txBarFill) txBarFill.style.width = '0%';

    if (intervalTelemetria) clearInterval(intervalTelemetria);
    if (timerCountdown) clearInterval(timerCountdown);
    if (timeoutModalConus) clearTimeout(timeoutModalConus);
  }

  // A. Botón de Transmisión a Tierra (6 segundos -> Abre Modal CONUS)
  btnTransmit.addEventListener('click', () => {
    if (transmitiendo) {
      detenerTransmision();
      actualizarCaption(TEXTO_DEFAULT_CAPTION);
      sonarBeep(500, 0.14);
      return;
    }

    transmitiendo = true;

    parteSeleccionada = null;
    hotspots.forEach(h => h.classList.remove('selected'));
    ocultarBurbujaZoom();
    encuadrarSateliteCompleto(false);

    visor.autoRotate = true;
    visor.autoRotateDelay = 0;
    if (matAntena) matAntena.setEmissiveFactor([0.5, 0.15, 0.9]);

    btnTransmit.textContent = "Cancelar";
    btnTransmit.classList.add('active-transmit');
    actualizarCaption("📡 Transmitiendo telemetría GOES a la Tierra... espera 6 segundos.");

    let milisegundosTranscurridos = 0;
    const duracionTotalMs = 6000;
    if (txProgressPill) txProgressPill.hidden = false;
    if (txBarFill) txBarFill.style.width = '0%';
    if (txTimerLabel) txTimerLabel.textContent = '6s';

    sonarBeep(1400, 0.1);
    intervalTelemetria = setInterval(() => {
      const freq = 950 + Math.random() * 850;
      sonarBeep(freq, 0.06, 0.14);
    }, 350);

    timerCountdown = setInterval(() => {
      milisegundosTranscurridos += 200;
      const pct = Math.min(100, (milisegundosTranscurridos / duracionTotalMs) * 100);
      const segRestantes = Math.max(0, Math.ceil((duracionTotalMs - milisegundosTranscurridos) / 1000));
      if (txBarFill) txBarFill.style.width = `${pct}%`;
      if (txTimerLabel) txTimerLabel.textContent = `${segRestantes}s`;
    }, 200);

    timeoutModalConus = setTimeout(() => {
      detenerTransmision();
      sonarBeep(880, 0.12, 0.22);
      setTimeout(() => sonarBeep(1320, 0.22, 0.24), 110);
      actualizarCaption("¡Recepción completada! Imagen satelital CONUS descargada.");
      if (conusModal) {
        conusModal.hidden = false;
      }
    }, duracionTotalMs);
  });

  // B. Botón de Escáner Multiespectral ABI
  const modos = [
    {
      color: [0, 0, 0, 0.01],
      emision: [0, 0, 0],
      texto: TEXTO_DEFAULT_CAPTION
    },
    {
      color: [1, 0.2, 0.1, 0.35],
      emision: [1, 0.1, 0.1],
      texto: "🔴 Escáner Infrarrojo: Detecta temperatura de nubes y huracanes de día y noche."
    },
    {
      color: [0.1, 0.7, 1, 0.35],
      emision: [0, 0.5, 1],
      texto: "🔵 Escáner Vapor de Agua: Mide humedad en la atmósfera para predecir tormentas."
    },
    {
      color: [0.2, 1, 0.4, 0.35],
      emision: [0.1, 0.8, 0.3],
      texto: "🟢 Escáner Visible CONUS: Captura fotos reales de continentes, nubes y ciclones."
    }
  ];

  btnScan.addEventListener('click', () => {
    modoEscaneo = (modoEscaneo + 1) % modos.length;
    const actual = modos[modoEscaneo];

    sonarBeep(600 + (modoEscaneo * 250), 0.12);
    actualizarCaption(actual.texto);

    if (matHaz && matLente) {
      matHaz.pbrMetallicRoughness.setBaseColorFactor(actual.color);
      matHaz.setEmissiveFactor(actual.emision);
      matLente.setEmissiveFactor(actual.emision);
    }

    if (modoEscaneo > 0) {
      btnScan.classList.add('active-scan');
      ocultarBurbujaZoom();
      visor.cameraTarget = "0m -1.0m 0m";
      visor.cameraOrbit = "25deg 82deg 9.0m";
    } else {
      btnScan.classList.remove('active-scan');
      volverVistaGeneral();
    }
  });

  // C. Hotspots (1-3): Enfoque y Desenfoque (Toggle al volver a dar clic)
  function volverVistaGeneral() {
    parteSeleccionada = null;
    hotspots.forEach(h => h.classList.remove('selected'));
    encuadrarSateliteCompleto(false);
    ocultarBurbujaZoom();
  }

  hotspots.forEach(btn => {
    btn.addEventListener('click', () => {
      const parte = btn.dataset.part;

      if (parteSeleccionada === parte) {
        volverVistaGeneral();
        return;
      }

      parteSeleccionada = parte;
      hotspots.forEach(h => h.classList.remove('selected'));
      btn.classList.add('selected');

      const info = datosPartes[parte];
      if (info) {
        sonarBeep(1000, 0.07);
        mostrarBurbujaZoom(info.texto);
        bloquearCamaraEnPunto(info.target, info.orbita, "38deg");
      }
    });
  });
});
