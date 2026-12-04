import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const visor = document.querySelector('#visor-tesla');
const loadingScreen = document.querySelector('#loading-screen');
const loadingText = document.querySelector('#loading-text');

const statusCaption = document.querySelector('#status-caption');
const zoomBubble = document.querySelector('#zoom-bubble');
const zoomBubbleText = document.querySelector('#zoom-bubble-text');
const variacStatus = document.querySelector('#variac-status');
const slider = document.querySelector('#voltage-slider');

const btnPower = document.querySelector('#btn-power');
const btnTube = document.querySelector('#btn-tube');
const btnMusic = document.querySelector('#btn-music');
const hotspots = document.querySelectorAll('.hotspot');
const barraLogos = document.querySelector('.barra-logos-hud');

function actualizarOpacidadLogos() {
  if (!barraLogos || typeof visor.getCameraOrbit !== 'function') return;
  const orbit = visor.getCameraOrbit();
  const fov = typeof visor.getFieldOfView === 'function' ? visor.getFieldOfView() : 39;

  const zoomRadio = Math.max(0, Math.min(1, (8.6 - orbit.radius) / (8.6 - 2.4)));
  const zoomFov = Math.max(0, Math.min(1, (38.5 - fov) / (38.5 - 22)));
  const nivelZoom = Math.max(zoomRadio, zoomFov);

  barraLogos.style.opacity = (1 - nivelZoom * 0.88).toFixed(3);
}

visor.addEventListener('camera-change', actualizarOpacidadLogos);

const TEXTO_DEFAULT_CAPTION = "¿Sabías que la bobina de Tesla enciende focos sin cables con su campo eléctrico?";

// Estado interactivo de la simulación
let kvActual = 0;
let tuboActivo = false;
let modoMusical = false;
let audioMuted = false;
let sparkTimer = null;
let musicTimer = null;

// Diccionario educativo calibrado para que al hacer zoom la pieza quede cerca de la burbuja sin hueco negro
const datosAnatomia = {
  toroide: {
    texto: "1. Toroide: Acumula cientos de miles de voltios en la cima y dispara rayos de plasma al aire.",
    target: "0m 1.72m 0.2m",
    orbita: "15deg 74deg 2.6m"
  },
  secundaria: {
    texto: "2. Bobina Secundaria: Miles de vueltas de alambre de cobre fino que elevan el voltaje por resonancia.",
    target: "0.15m 0.25m 0.1m",
    orbita: "45deg 78deg 3.0m"
  },
  primaria: {
    texto: "3. Bobina Primaria: Espiral gruesa de cobre que induce el campo magnético de alta frecuencia.",
    target: "0.35m -1.05m 0.25m",
    orbita: "42deg 68deg 3.0m"
  },
  explosor: {
    texto: "4. Explosor (Spark Gap): Esferas de bronce donde salta la chispa rápida que activa el circuito.",
    target: "0m -1.35m 0.85m",
    orbita: "0deg 78deg 2.2m"
  }
};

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

// =========================================================================
// 1. GENERADOR PBR HIPERREALISTA DE BOBINA DE TESLA (Three.js -> GLB)
// =========================================================================
function construirBobinaRealistaPBR() {
  const escena = new THREE.Scene();
  const root = new THREE.Group();

  const matMaderaBase = new THREE.MeshStandardMaterial({
    name: 'Mat_BaseGabinete', color: 0x1e2430, roughness: 0.4, metalness: 0.7
  });
  const matBronce = new THREE.MeshStandardMaterial({
    name: 'Mat_Bronce', color: 0xd97706, roughness: 0.25, metalness: 0.9
  });
  const matCobrePrimario = new THREE.MeshStandardMaterial({
    name: 'Mat_CobrePrimario', color: 0xb45309, roughness: 0.2, metalness: 0.95
  });
  const matCobreSecundario = new THREE.MeshStandardMaterial({
    name: 'Mat_CobreSecundario', color: 0x9a3412, roughness: 0.32, metalness: 0.85
  });
  const matAcrilico = new THREE.MeshStandardMaterial({
    name: 'Mat_Acrilico', color: 0xe2e8f0, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.65
  });
  const matAluminioToroide = new THREE.MeshStandardMaterial({
    name: 'Mat_Toroide', color: 0xd1d5db, roughness: 0.18, metalness: 0.96
  });
  const matCapacitor = new THREE.MeshStandardMaterial({
    name: 'Mat_Capacitor', color: 0x1d4ed8, roughness: 0.3, metalness: 0.5
  });

  const matChispaGap = new THREE.MeshStandardMaterial({
    name: 'Mat_ChispaGap', color: 0x000000, transparent: true, opacity: 0.01
  });
  const matArcoPrincipal = new THREE.MeshStandardMaterial({
    name: 'Mat_ArcoPrincipal', color: 0x000000, transparent: true, opacity: 0.01
  });
  const matArcoSecundario = new THREE.MeshStandardMaterial({
    name: 'Mat_ArcoSecundario', color: 0x000000, transparent: true, opacity: 0.01
  });
  const matTuboFluorescente = new THREE.MeshStandardMaterial({
    name: 'Mat_TuboGas', color: 0xf1f5f9, roughness: 0.2, transparent: true, opacity: 0.01
  });
  const matCasquilloTubo = new THREE.MeshStandardMaterial({
    name: 'Mat_CasquilloTubo', color: 0x94a3b8, roughness: 0.3, metalness: 0.9, transparent: true, opacity: 0.01
  });

  // Base
  const zocalo = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 0.38, 32), matMaderaBase);
  zocalo.position.y = -1.65;
  root.add(zocalo);

  const platoSuperiorBase = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.48, 0.12, 32), matMaderaBase);
  platoSuperiorBase.position.y = -1.4;
  root.add(platoSuperiorBase);

  // Capacitores
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.5;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 16), matCapacitor);
    cap.position.set(Math.cos(ang) * 1.12, -1.2, Math.sin(ang) * 1.12);
    root.add(cap);
  }

  // Explosor
  for (let side of [-0.16, 0.16]) {
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 12), matBronce);
    poste.position.set(side, -1.25, 1.15);
    const esfera = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 20), matBronce);
    esfera.position.set(side * 0.75, -1.12, 1.15);
    root.add(poste, esfera);
  }
  const chispaGap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), matChispaGap);
  chispaGap.rotation.z = Math.PI / 2;
  chispaGap.position.set(0, -1.12, 1.15);
  root.add(chispaGap);

  // Bobina Primaria
  const puntosEspiral = [];
  const vueltas = 5.5;
  const pasos = 140;
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    const angulo = t * vueltas * Math.PI * 2;
    const radio = 0.56 + t * 0.68;
    const altura = -1.12 + t * 0.34;
    puntosEspiral.push(new THREE.Vector3(Math.cos(angulo) * radio, altura, Math.sin(angulo) * radio));
  }
  const curvaPrimaria = new THREE.CatmullRomCurve3(puntosEspiral);
  const geoPrimaria = new THREE.TubeGeometry(curvaPrimaria, 160, 0.032, 14, false);
  const mallaPrimaria = new THREE.Mesh(geoPrimaria, matCobrePrimario);
  root.add(mallaPrimaria);

  // Soportes dieléctricos
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const soporte = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.38, 0.05), matAcrilico);
    soporte.position.set(Math.cos(ang) * 0.88, -1.08, Math.sin(ang) * 0.88);
    soporte.rotation.y = -ang;
    root.add(soporte);
  }

  // Bobina Secundaria
  const secundaria = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 2.95, 40), matCobreSecundario);
  secundaria.position.y = 0.25;
  root.add(secundaria);

  const collarInferior = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.18, 32), matBronce);
  collarInferior.position.y = -1.18;
  const collarSuperior = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 32), matBronce);
  collarSuperior.position.y = 1.68;
  root.add(collarInferior, collarSuperior);

  // Toroide
  const toroide = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.28, 32, 72), matAluminioToroide);
  toroide.rotation.x = Math.PI / 2;
  toroide.position.y = 2.02;
  root.add(toroide);

  const platoToroide = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.55, 0.16, 32), matAluminioToroide);
  platoToroide.position.y = 1.98;
  root.add(platoToroide);

  const breakout = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 16), matAluminioToroide);
  breakout.position.set(0, 2.28, 0);
  root.add(breakout);

  // Rayos 3D
  function crearRayoQuebrado(origen, direccion, longitud, segmentos, material) {
    const pts = [origen.clone()];
    const actual = origen.clone();
    const paso = longitud / segmentos;

    for (let i = 1; i <= segmentos; i++) {
      actual.addScaledVector(direccion, paso);
      const jitter = 0.18 * (1 - (i / segmentos) * 0.3);
      const puntoZigZag = actual.clone().add(new THREE.Vector3(
        (Math.random() - 0.5) * jitter * 2.2,
        (Math.random() - 0.5) * jitter * 2.2,
        (Math.random() - 0.5) * jitter * 2.2
      ));
      pts.push(puntoZigZag);
    }
    const curvaRayo = new THREE.CatmullRomCurve3(pts);
    const radioBase = material === matArcoPrincipal ? 0.022 : 0.013;
    const geoRayo = new THREE.TubeGeometry(curvaRayo, segmentos * 3, radioBase, 6, false);
    return new THREE.Mesh(geoRayo, material);
  }

  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + (Math.random() * 0.2);
    const desdeBorde = new THREE.Vector3(Math.cos(ang) * 0.95, 2.05 + (Math.random() * 0.15), Math.sin(ang) * 0.95);
    const dir = new THREE.Vector3(
      Math.cos(ang) * (0.8 + Math.random() * 0.4),
      0.25 + (Math.random() - 0.35) * 0.8,
      Math.sin(ang) * (0.8 + Math.random() * 0.4)
    ).normalize();

    const esPrincipal = i % 2 === 0;
    const largo = esPrincipal ? (1.35 + Math.random() * 0.75) : (0.85 + Math.random() * 0.55);
    const mat = esPrincipal ? matArcoPrincipal : matArcoSecundario;

    const mallaRayo = crearRayoQuebrado(desdeBorde, dir, largo, 9, mat);
    root.add(mallaRayo);
  }

  // Tubo Fluorescente (ubicado junto a la bobina para verse completo en la vista general)
  const grupoTubo = new THREE.Group();
  grupoTubo.position.set(1.32, 0.65, 0.35);
  grupoTubo.rotation.z = 0.14;

  const cilindroVidrio = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.65, 24), matTuboFluorescente);
  grupoTubo.add(cilindroVidrio);

  for (let yEnd of [-0.85, 0.85]) {
    const casquillo = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 20), matCasquilloTubo);
    casquillo.position.y = yEnd;
    const pin1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 8), matCasquilloTubo);
    pin1.position.set(-0.025, yEnd + (yEnd > 0 ? 0.06 : -0.06), 0);
    const pin2 = pin1.clone();
    pin2.position.x = 0.025;
    grupoTubo.add(casquillo, pin1, pin2);
  }
  root.add(grupoTubo);

  escena.add(root);

  const exporter = new GLTFExporter();
  exporter.parse(
    escena,
    (glbBuffer) => {
      const blob = new Blob([glbBuffer], { type: 'model/gltf-binary' });
      visor.src = URL.createObjectURL(blob);
    },
    (err) => console.error('Error exportando Bobina PBR:', err),
    { binary: true }
  );
}

// =========================================================================
// 2. CARGADOR DE MODELO
// =========================================================================
async function inicializarModelo() {
  try {
    const respuesta = await fetch('./bobina_tesla.glb', { method: 'HEAD' });
    if (respuesta.ok) {
      loadingText.textContent = "Cargando modelo 3D...";
      visor.src = './bobina_tesla.glb';
      return;
    }
  } catch (e) {
    // Si no existe, genera la bobina PBR
  }
  construirBobinaRealistaPBR();
}

inicializarModelo();

// =========================================================================
// 3. SINTETIZADOR DE ARCO ELÉCTRICO Y BOBINA MUSICAL (Web Audio API)
// =========================================================================
let audioCtx = null;
let oscArco = null;
let filtroArco = null;
let gainArco = null;

function iniciarMotorAudio() {
  if (audioMuted) return;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  if (audioCtx && !oscArco) {
    oscArco = audioCtx.createOscillator();
    oscArco.type = 'sawtooth';
    oscArco.frequency.setValueAtTime(120, audioCtx.currentTime);

    filtroArco = audioCtx.createBiquadFilter();
    filtroArco.type = 'bandpass';
    filtroArco.frequency.setValueAtTime(950, audioCtx.currentTime);
    filtroArco.Q.setValueAtTime(1.8, audioCtx.currentTime);

    gainArco = audioCtx.createGain();
    gainArco.gain.setValueAtTime(0, audioCtx.currentTime);

    oscArco.connect(filtroArco);
    filtroArco.connect(gainArco);
    gainArco.connect(audioCtx.destination);
    oscArco.start();
  }
}

window.addEventListener('pointerdown', () => {
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}, { once: true });
window.addEventListener('touchstart', () => {
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}, { once: true });

const notasMusicales = [
  220.0, 261.63, 329.63, 440.0, 329.63, 261.63,
  246.94, 293.66, 369.99, 493.88, 369.99, 293.66,
  261.63, 329.63, 392.00, 523.25, 392.00, 329.63,
  196.00, 246.94, 293.66, 392.00, 293.66, 246.94
];
let indiceNota = 0;

// =========================================================================
// 4. CONTROL EN TIEMPO REAL DE MATERIALES Y ARCOS
// =========================================================================
function encuadrarBobinaCompleta(inmediato = false) {
  visor.setAttribute('camera-controls', '');
  visor.minCameraOrbit = "auto 25deg 2.0m";
  visor.maxCameraOrbit = "auto 90deg 9.0m";
  visor.minFieldOfView = "22deg";
  visor.maxFieldOfView = "39deg";
  visor.cameraTarget = "0m -0.55m 0m";
  visor.cameraOrbit = "30deg 74deg 8.8m";
  visor.fieldOfView = "39deg";
  if (inmediato && typeof visor.jumpCameraToGoal === 'function') {
    visor.jumpCameraToGoal();
  }
  actualizarOpacidadLogos();
}

function bloquearCamaraEnPunto(target, orbita, fov = "38deg") {
  // No restringimos min/max al punto exacto para que model-viewer haga la transición suave,
  // y desactivamos camera-controls para que el usuario no pueda mover ni desfigurar la vista enfocada.
  visor.removeAttribute('camera-controls');
  visor.cameraTarget = target;
  visor.cameraOrbit = orbita;
  visor.fieldOfView = fov;
}

visor.addEventListener('load', () => {
  loadingScreen.style.opacity = '0';
  setTimeout(() => { loadingScreen.style.display = 'none'; }, 450);

  encuadrarBobinaCompleta(true);
  requestAnimationFrame(() => encuadrarBobinaCompleta(true));
  setTimeout(() => encuadrarBobinaCompleta(true), 80);

  const mats = visor.model.materials;
  const mChispaGap = mats.find(m => m.name === 'Mat_ChispaGap');
  const mArcoPrin = mats.find(m => m.name === 'Mat_ArcoPrincipal');
  const mArcoSec = mats.find(m => m.name === 'Mat_ArcoSecundario');
  const mTuboGas = mats.find(m => m.name === 'Mat_TuboGas');
  const mCasquillo = mats.find(m => m.name === 'Mat_CasquilloTubo');
  const mToroide = mats.find(m => m.name === 'Mat_Toroide');

  if (sparkTimer) clearInterval(sparkTimer);
  sparkTimer = setInterval(() => {
    const ratio = kvActual / 250;

    // 1. Tubo Fluorescente
    if (mTuboGas && mCasquillo) {
      if (tuboActivo) {
        mCasquillo.pbrMetallicRoughness.setBaseColorFactor([0.6, 0.65, 0.72, 1]);
        const brilloTubo = ratio * 2.8;
        mTuboGas.pbrMetallicRoughness.setBaseColorFactor([0.85, 0.98, 1.0, 0.92]);
        mTuboGas.setEmissiveFactor([brilloTubo * 0.35, brilloTubo * 0.95, brilloTubo * 1.1]);
      } else {
        mTuboGas.pbrMetallicRoughness.setBaseColorFactor([0, 0, 0, 0.01]);
        mTuboGas.setEmissiveFactor([0, 0, 0]);
        mCasquillo.pbrMetallicRoughness.setBaseColorFactor([0, 0, 0, 0.01]);
      }
    }

    // 2. Apagado
    if (kvActual <= 0) {
      [mChispaGap, mArcoPrin, mArcoSec].forEach(m => {
        if (m) {
          m.pbrMetallicRoughness.setBaseColorFactor([0, 0, 0, 0.01]);
          m.setEmissiveFactor([0, 0, 0]);
        }
      });
      if (mToroide) mToroide.setEmissiveFactor([0, 0, 0]);
      return;
    }

    // 3. Destello en Explosor
    if (mChispaGap) {
      const pulsoGap = Math.random() > 0.15 ? (1.5 + Math.random() * 2.5) * ratio : 0.1;
      mChispaGap.pbrMetallicRoughness.setBaseColorFactor([0.9, 0.95, 1, 0.95]);
      mChispaGap.setEmissiveFactor([pulsoGap * 0.5, pulsoGap * 0.8, pulsoGap * 1.4]);
    }

    // 4. Rayos en Toroide
    if (mToroide) {
      mToroide.setEmissiveFactor([ratio * 0.18, ratio * 0.05, ratio * 0.32]);
    }

    if (mArcoPrin) {
      const azarPrin = Math.random() < (0.35 + ratio * 0.6) ? (1.2 + Math.random() * 3.5) * ratio : 0;
      const opacidadPrin = azarPrin > 0 ? Math.min(1, 0.4 + ratio * 0.6) : 0.01;
      mArcoPrin.pbrMetallicRoughness.setBaseColorFactor([0.85, 0.7, 1.0, opacidadPrin]);
      mArcoPrin.setEmissiveFactor([azarPrin * 0.65, azarPrin * 0.25, azarPrin * 1.35]);
    }

    if (mArcoSec) {
      const umbralSec = kvActual >= 80 ? (kvActual - 70) / 180 : 0;
      const azarSec = Math.random() < (umbralSec * 0.75) ? (1.0 + Math.random() * 3.0) * umbralSec : 0;
      const opacidadSec = azarSec > 0 ? Math.min(0.9, umbralSec) : 0.01;
      mArcoSec.pbrMetallicRoughness.setBaseColorFactor([0.6, 0.85, 1.0, opacidadSec]);
      mArcoSec.setEmissiveFactor([azarSec * 0.4, azarSec * 0.6, azarSec * 1.4]);
    }
  }, 45);
});

// Función para actualizar el voltaje simulado
function fijarVoltaje(nuevoKv) {
  iniciarMotorAudio();
  kvActual = Math.max(0, Math.min(250, parseInt(nuevoKv)));
  slider.value = kvActual;

  if (kvActual > 0) {
    document.body.classList.add('high-voltage-bg');
    btnPower.textContent = "Apagar";
    btnPower.classList.add('active-power');

    if (kvActual < 75) {
      variacStatus.textContent = `${kvActual} kv (corona)`;
    } else if (kvActual < 170) {
      variacStatus.textContent = `${kvActual} kv (arcos)`;
    } else {
      variacStatus.textContent = `${kvActual} kv (máx plasma)`;
    }

    if (gainArco && filtroArco && !audioMuted && audioCtx) {
      const vol = (kvActual / 250) * 0.22;
      gainArco.gain.cancelScheduledValues(audioCtx.currentTime);
      gainArco.gain.setValueAtTime(gainArco.gain.value, audioCtx.currentTime);
      gainArco.gain.linearRampToValueAtTime(vol, audioCtx.currentTime + 0.04);
      if (!modoMusical && oscArco) {
        oscArco.frequency.setValueAtTime(110 + (kvActual * 0.35), audioCtx.currentTime);
        filtroArco.frequency.setValueAtTime(600 + (kvActual * 6), audioCtx.currentTime);
      }
    }
  } else {
    document.body.classList.remove('high-voltage-bg');
    variacStatus.textContent = "0 kv (apagada)";
    btnPower.textContent = "Encender";
    btnPower.classList.remove('active-power');

    if (gainArco && audioCtx) {
      gainArco.gain.cancelScheduledValues(audioCtx.currentTime);
      gainArco.gain.setValueAtTime(gainArco.gain.value, audioCtx.currentTime);
      gainArco.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.04);
    }
  }
}

slider.addEventListener('input', (e) => {
  fijarVoltaje(e.target.value);
});

btnPower.addEventListener('click', () => {
  if (kvActual > 0) {
    if (modoMusical) toggleModoMusical();
    fijarVoltaje(0);
  } else {
    fijarVoltaje(180);
  }
});

btnTube.addEventListener('click', () => {
  tuboActivo = !tuboActivo;
  btnTube.classList.toggle('active-tube', tuboActivo);

  if (tuboActivo) {
    if (kvActual === 0) fijarVoltaje(160);
    if (parteSeleccionada) {
      volverVistaGeneral();
    }
    actualizarCaption("💡 Tubo de Gas: El campo eléctrico lo enciende en el aire a distancia sin cables.");
  } else {
    actualizarCaption(modoMusical
      ? "🎵 Bobina Musical: Las chispas vibran en el aire y crean notas musicales."
      : TEXTO_DEFAULT_CAPTION
    );
  }
});

function toggleModoMusical() {
  modoMusical = !modoMusical;
  btnMusic.classList.toggle('active-music', modoMusical);

  if (modoMusical) {
    if (kvActual < 140) fijarVoltaje(200);
    actualizarCaption("🎵 Bobina Musical: Las chispas vibran en el aire y crean notas musicales.");

    indiceNota = 0;
    musicTimer = setInterval(() => {
      if (!audioCtx || kvActual === 0 || audioMuted) return;
      const notaHz = notasMusicales[indiceNota % notasMusicales.length];
      oscArco.frequency.setValueAtTime(notaHz, audioCtx.currentTime);
      filtroArco.frequency.setValueAtTime(notaHz * 3.2, audioCtx.currentTime);
      indiceNota++;
    }, 190);
  } else {
    if (musicTimer) clearInterval(musicTimer);
    if (kvActual > 0) fijarVoltaje(kvActual);
    actualizarCaption(tuboActivo
      ? "💡 Tubo de Gas: El campo eléctrico lo enciende en el aire a distancia sin cables."
      : TEXTO_DEFAULT_CAPTION
    );
  }
}

btnMusic.addEventListener('click', toggleModoMusical);

// Hotspots: Enfoque y Desenfoque (Toggle al hacer clic de nuevo)
let parteSeleccionada = null;

function volverVistaGeneral() {
  parteSeleccionada = null;
  hotspots.forEach(h => h.classList.remove('selected'));
  encuadrarBobinaCompleta(false);
  ocultarBurbujaZoom();
}

hotspots.forEach(btn => {
  btn.addEventListener('click', () => {
    const parte = btn.dataset.part;

    // Si ya estaba enfocado este número y lo vuelve a tocar -> desenfoca y oculta la burbuja
    if (parteSeleccionada === parte) {
      volverVistaGeneral();
      return;
    }

    parteSeleccionada = parte;
    hotspots.forEach(h => h.classList.remove('selected'));
    btn.classList.add('selected');

    const info = datosAnatomia[parte];
    if (info) {
      mostrarBurbujaZoom(info.texto);
      bloquearCamaraEnPunto(info.target, info.orbita, "38deg");
    }
  });
});
