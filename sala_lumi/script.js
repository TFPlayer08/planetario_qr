import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const visor = document.querySelector('#visor-espectro');
const slider = document.querySelector('#spectrum-slider');
const btnSpectrumMode = document.querySelector('#btn-spectrum-mode');
const hotspots = document.querySelectorAll('.hotspot');

const spectrumCaption = document.querySelector('#spectrum-caption');
const zoomBubble = document.querySelector('#zoom-bubble');
const zoomBubbleText = document.querySelector('#zoom-bubble-text');
const wavelengthText = document.querySelector('#wavelength-text');

let modoActual = 'ir';
let parteSeleccionada = null;

function actualizarTextoEspectro(texto) {
  if (spectrumCaption) {
    spectrumCaption.textContent = texto;
  }
}

function mostrarBurbujaZoom(texto) {
  if (!zoomBubble || !zoomBubbleText) return;
  zoomBubbleText.textContent = texto;
  zoomBubble.hidden = false;
  if (spectrumCaption) spectrumCaption.hidden = true;
  // Reiniciar animación suave al cambiar de objeto
  zoomBubble.style.animation = 'none';
  void zoomBubble.offsetWidth;
  zoomBubble.style.animation = '';
}

function ocultarBurbujaZoom() {
  if (zoomBubble) {
    zoomBubble.hidden = true;
  }
  if (spectrumCaption) {
    spectrumCaption.hidden = false;
  }
}

// ====================================================
// 1. CREACIÓN DEL MODELO 3D BIOLUMINISCENTE (Three.js)
// ====================================================
function crearCapsulaBiologica() {
  const escena = new THREE.Scene();
  const grupo = new THREE.Group();

  const matBase = new THREE.MeshStandardMaterial({ name: 'Mat_Base', color: 0x334155, roughness: 0.5, metalness: 0.6 });
  const matTallo = new THREE.MeshStandardMaterial({ name: 'Mat_Tallo', color: 0x16a34a, roughness: 0.5, transparent: true, opacity: 1 });
  const matPetalos = new THREE.MeshStandardMaterial({ name: 'Mat_Petalos', color: 0xf43f5e, roughness: 0.3, transparent: true, opacity: 1 });
  const matNectar = new THREE.MeshStandardMaterial({ name: 'Mat_Nectar', color: 0xfacc15, roughness: 0.2, transparent: true, opacity: 1 });
  const matMinerales = new THREE.MeshStandardMaterial({ name: 'Mat_Minerales', color: 0x64748b, roughness: 0.2, metalness: 0.4 });
  const matAbeja = new THREE.MeshStandardMaterial({ name: 'Mat_Abeja', color: 0xf59e0b, roughness: 0.3, transparent: true, opacity: 1 });
  const matNucleoX = new THREE.MeshStandardMaterial({ name: 'Mat_NucleoX', color: 0x00ffff, roughness: 0.1, transparent: true, opacity: 0.01 });

  const matNegroAbeja = new THREE.MeshStandardMaterial({ name: 'Mat_NegroAbeja', color: 0x111827, roughness: 0.4, transparent: true, opacity: 1 });
  const matAlas = new THREE.MeshStandardMaterial({ name: 'Mat_Alas', color: 0xe0f2fe, transparent: true, opacity: 0.65, roughness: 0.1 });

  // 1. Base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.5, 24), matBase);
  base.position.y = -1.0;
  grupo.add(base);

  // 2. Cristales Minerales
  const geoCristal = new THREE.OctahedronGeometry(0.32, 0);
  const posCristales = [[-0.55, -0.65, 0.55], [0.7, -0.65, -0.4], [-0.4, -0.65, -0.6], [0.5, -0.65, 0.6]];
  posCristales.forEach(([x, y, z], i) => {
    const cristal = new THREE.Mesh(geoCristal, matMinerales);
    cristal.position.set(x, y, z);
    cristal.scale.set(0.8, 1.4, 0.8);
    cristal.rotation.set(i * 0.4, i, 0.2);
    grupo.add(cristal);
  });

  // 3. Tallo + Hojas
  const tallo = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.0, 16), matTallo);
  tallo.position.y = 0.1;
  grupo.add(tallo);

  for (let side of [-1, 1]) {
    const hoja = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), matTallo);
    hoja.scale.set(1.5, 0.2, 0.7);
    hoja.position.set(side * 0.35, 0.1 + (side * 0.15), 0);
    hoja.rotation.z = side * 0.4;
    grupo.add(hoja);
  }

  // 4. Estructura Interna (Rayos X)
  const venaInterna = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 12), matNucleoX);
  venaInterna.position.y = 0.1;
  const semillaInterna = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), matNucleoX);
  semillaInterna.position.y = 1.12;
  grupo.add(venaInterna, semillaInterna);

  // 5. Flor
  const nectar = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 20), matNectar);
  nectar.scale.set(1, 0.6, 1);
  nectar.position.y = 1.15;
  grupo.add(nectar);

  const numPetalos = 8;
  for (let i = 0; i < numPetalos; i++) {
    const angulo = (i / numPetalos) * Math.PI * 2;
    const petalo = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), matPetalos);
    petalo.scale.set(1.3, 0.25, 0.65);
    petalo.position.set(Math.cos(angulo) * 0.55, 1.12, Math.sin(angulo) * 0.55);
    petalo.rotation.y = -angulo;
    petalo.rotation.z = 0.25;
    grupo.add(petalo);
  }

  // 6. Abeja 3D (Con mayor separación arriba y a la derecha de la flor)
  const grupoAbeja = new THREE.Group();
  grupoAbeja.position.set(1.28, 1.98, 0.45);
  grupoAbeja.rotation.y = -0.5;
  grupoAbeja.rotation.z = -0.15;

  const cuerpoAbeja = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 20), matAbeja);
  cuerpoAbeja.scale.set(1.45, 1, 1);
  grupoAbeja.add(cuerpoAbeja);

  const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), matNegroAbeja);
  cabeza.position.set(-0.26, 0.03, 0);
  grupoAbeja.add(cabeza);

  for (let zSide of [-1, 1]) {
    const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), matNectar);
    ojo.position.set(-0.33, 0.06, zSide * 0.08);
    grupoAbeja.add(ojo);
  }

  [-0.08, 0.06].forEach((posX) => {
    const franja = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.055, 20), matNegroAbeja);
    franja.rotation.z = Math.PI / 2;
    franja.position.set(posX, 0, 0);
    grupoAbeja.add(franja);
  });

  const aguijon = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 12), matNegroAbeja);
  aguijon.rotation.z = -Math.PI / 2;
  aguijon.position.set(0.32, 0, 0);
  grupoAbeja.add(aguijon);

  for (let zSide of [-1, 1]) {
    const ala = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), matAlas);
    ala.scale.set(0.7, 0.08, 1.5);
    ala.position.set(-0.04, 0.22, zSide * 0.18);
    ala.rotation.x = zSide * 0.45;
    ala.rotation.y = zSide * 0.2;
    grupoAbeja.add(ala);
  }

  const nucleoAbeja = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), matNucleoX);
  nucleoAbeja.scale.set(1.6, 0.8, 0.8);
  grupoAbeja.add(nucleoAbeja);

  grupo.add(grupoAbeja);
  escena.add(grupo);

  const exporter = new GLTFExporter();
  exporter.parse(
    escena,
    (glb) => {
      const blob = new Blob([glb], { type: 'model/gltf-binary' });
      visor.src = URL.createObjectURL(blob);
    },
    (err) => console.error(err),
    { binary: true }
  );
}

crearCapsulaBiologica();

// ====================================================
// 2. MOTOR DE AUDIO SINTÉTICO (Optimizado para móvil)
// ====================================================
let audioCtx = null;

function activarAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

window.addEventListener('pointerdown', activarAudio, { once: true });
window.addEventListener('touchstart', activarAudio, { once: true });

function sonarFrecuencia(hz, duracion = 0.18, tipo = 'triangle', volumen = 0.22) {
  try {
    activarAudio();
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = tipo;
    osc.frequency.setValueAtTime(hz, audioCtx.currentTime);

    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(volumen, audioCtx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duracion);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + duracion);
  } catch (err) {
    console.warn("Audio:", err);
  }
}

function sonarChime(tipo) {
  activarAudio();
  if (!audioCtx) return;

  const acordes = {
    flor: [523.25, 659.25, 783.99],
    abeja: [440.0, 554.37, 659.25],
    mineral: [659.25, 880.0, 1046.5]
  };

  const notas = acordes[tipo] || [520, 780];
  notas.forEach((nota, i) => {
    setTimeout(() => {
      sonarFrecuencia(nota, 0.22, 'sine', 0.2);
    }, i * 65);
  });
}

// ====================================================
// 3. LÓGICA DE TRANSFORMACIÓN DEL ESPECTRO
// ====================================================
const textosGeneralesModo = {
  ir: "El espectro infrarrojo detecta el calor térmico en la abeja y la flor.",
  visible: "Luz visible: así perciben nuestros ojos los colores naturales.",
  uv: "Luz ultravioleta: revela patrones neón que guían a las abejas.",
  xray: "Rayos X: ondas de alta energía que revelan el interior oculto."
};

const infoHotspots = {
  flor: {
    ir: "🌸 Flor (Infrarrojo): Su centro guarda calor para evaporar aroma y atraer polinizadores.",
    visible: "🌸 Flor (Luz Visible): Pétalos rosados y centro amarillo ante el ojo humano.",
    uv: "🌸 Flor (Ultravioleta): Brilla como pista de aterrizaje neón para guiar hacia el néctar.",
    xray: "🌸 Flor (Rayos X): Atraviesa los pétalos y revela la semilla y el tallo interno."
  },
  abeja: {
    ir: "🐝 Abeja (Infrarrojo): Su músculo de vuelo supera los 40 °C y brilla al rojo vivo.",
    visible: "🐝 Abeja (Luz Visible): Franjas amarillas y negras de advertencia en la naturaleza.",
    uv: "🐝 Abeja (Ultravioleta): Sus ojos compuestos detectan flores fluorescentes en UV.",
    xray: "🐝 Abeja (Rayos X): El exoesqueleto translúcido muestra el núcleo interno de su tórax."
  },
  mineral: {
    ir: "💎 Roca Mineral (Infrarrojo): Disipa el calor rápidamente y se mantiene fría.",
    visible: "💎 Roca Mineral (Luz Visible): Cristales grises de calcita y fluorita.",
    uv: "💎 Roca Mineral (Ultravioleta): Emite fluorescencia cian brillante bajo luz negra.",
    xray: "💎 Roca Mineral (Rayos X): Su estructura cristalina densa absorbe la radiación."
  }
};

// Target calibrado para que al hacer zoom la pieza quede cerca de la burbuja sin dejar hueco negro
const datosCamaraHotspots = {
  flor: {
    target: "0m 1.02m 0.15m",
    orbita: "25deg 72deg 2.8m"
  },
  abeja: {
    target: "1.15m 1.82m 0.35m",
    orbita: "-10deg 74deg 2.4m"
  },
  mineral: {
    target: "-0.45m -0.75m 0.45m",
    orbita: "32deg 68deg 2.5m"
  }
};

const barraLogos = document.querySelector('.barra-logos-hud');

function actualizarOpacidadLogos() {
  if (!barraLogos || typeof visor.getCameraOrbit !== 'function') return;
  const orbit = visor.getCameraOrbit();
  const fov = typeof visor.getFieldOfView === 'function' ? visor.getFieldOfView() : 39;

  const zoomRadio = Math.max(0, Math.min(1, (8.0 - orbit.radius) / (8.0 - 2.4)));
  const zoomFov = Math.max(0, Math.min(1, (38.5 - fov) / (38.5 - 22)));
  const nivelZoom = Math.max(zoomRadio, zoomFov);

  barraLogos.style.opacity = (1 - nivelZoom * 0.88).toFixed(3);
}

visor.addEventListener('camera-change', actualizarOpacidadLogos);

function encuadrarEspectroCompleto(inmediato = false) {
  visor.setAttribute('camera-controls', '');
  visor.minCameraOrbit = "auto 45deg 2.2m";
  visor.maxCameraOrbit = "auto 92deg 8.4m";
  visor.minFieldOfView = "22deg";
  visor.maxFieldOfView = "39deg";
  visor.cameraTarget = "0.15m -0.32m 0m";
  visor.cameraOrbit = "25deg 75deg 8.2m";
  visor.fieldOfView = "39deg";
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
  encuadrarEspectroCompleto(true);
  requestAnimationFrame(() => encuadrarEspectroCompleto(true));
  setTimeout(() => encuadrarEspectroCompleto(true), 80);

  const mats = visor.model.materials;
  const mBase = mats.find(m => m.name === 'Mat_Base');
  const mTallo = mats.find(m => m.name === 'Mat_Tallo');
  const mPetalos = mats.find(m => m.name === 'Mat_Petalos');
  const mNectar = mats.find(m => m.name === 'Mat_Nectar');
  const mMinerales = mats.find(m => m.name === 'Mat_Minerales');
  const mAbeja = mats.find(m => m.name === 'Mat_Abeja');
  const mNegroAbeja = mats.find(m => m.name === 'Mat_NegroAbeja');
  const mAlas = mats.find(m => m.name === 'Mat_Alas');
  const mNucleoX = mats.find(m => m.name === 'Mat_NucleoX');

  function aplicarEspectro(valor) {
    const v = parseInt(valor);

    // --- 1. INFRARROJO / TÉRMICO (1 a 28) ---
    if (v <= 28) {
      modoActual = 'ir';
      document.body.className = 'theme-ir';
      wavelengthText.textContent = `${950 - v * 5} nm (infrarrojo)`;
      btnSpectrumMode.textContent = "Infrarrojo";

      mBase.pbrMetallicRoughness.setBaseColorFactor([0.05, 0.05, 0.25, 1]);
      mTallo.pbrMetallicRoughness.setBaseColorFactor([0.05, 0.15, 0.6, 1]);
      mMinerales.pbrMetallicRoughness.setBaseColorFactor([0.1, 0.05, 0.35, 1]);
      mPetalos.pbrMetallicRoughness.setBaseColorFactor([0.9, 0.15, 0.05, 1]);
      mNectar.pbrMetallicRoughness.setBaseColorFactor([1, 0.9, 0.2, 1]);
      mAbeja.pbrMetallicRoughness.setBaseColorFactor([1, 1, 0.3, 1]);
      if (mNegroAbeja) mNegroAbeja.pbrMetallicRoughness.setBaseColorFactor([0.9, 0.2, 0.05, 1]);
      if (mAlas) mAlas.pbrMetallicRoughness.setBaseColorFactor([0.2, 0.4, 0.9, 0.5]);

      mPetalos.setEmissiveFactor([0.6, 0.05, 0]);
      mNectar.setEmissiveFactor([1.2, 0.7, 0]);
      mAbeja.setEmissiveFactor([1.5, 0.9, 0.1]);
      if (mNegroAbeja) mNegroAbeja.setEmissiveFactor([0.8, 0.1, 0.0]);
      if (mAlas) mAlas.setEmissiveFactor([0, 0, 0]);
      mMinerales.setEmissiveFactor([0, 0, 0]);
      mNucleoX.pbrMetallicRoughness.setBaseColorFactor([0, 1, 1, 0.01]);
      mNucleoX.setEmissiveFactor([0, 0, 0]);
    }

    // --- 2. LUZ VISIBLE (29 a 58) ---
    else if (v <= 58) {
      modoActual = 'visible';
      document.body.className = 'theme-visible';
      wavelengthText.textContent = `${700 - (v - 28) * 10} nm (visible)`;
      btnSpectrumMode.textContent = "Luz Visible";

      mBase.pbrMetallicRoughness.setBaseColorFactor([0.2, 0.25, 0.33, 1]);
      mTallo.pbrMetallicRoughness.setBaseColorFactor([0.08, 0.64, 0.29, 1]);
      mPetalos.pbrMetallicRoughness.setBaseColorFactor([0.95, 0.24, 0.36, 1]);
      mNectar.pbrMetallicRoughness.setBaseColorFactor([0.98, 0.8, 0.08, 1]);
      mMinerales.pbrMetallicRoughness.setBaseColorFactor([0.4, 0.45, 0.54, 1]);
      mAbeja.pbrMetallicRoughness.setBaseColorFactor([0.96, 0.62, 0.04, 1]);
      if (mNegroAbeja) mNegroAbeja.pbrMetallicRoughness.setBaseColorFactor([0.07, 0.09, 0.15, 1]);
      if (mAlas) mAlas.pbrMetallicRoughness.setBaseColorFactor([0.88, 0.95, 0.99, 0.65]);

      [mPetalos, mNectar, mAbeja, mMinerales, mNucleoX].forEach(m => m.setEmissiveFactor([0, 0, 0]));
      mNucleoX.pbrMetallicRoughness.setBaseColorFactor([0, 1, 1, 0.01]);
      if (mNegroAbeja) mNegroAbeja.setEmissiveFactor([0, 0, 0]);
      if (mAlas) mAlas.setEmissiveFactor([0, 0, 0]);
    }

    // --- 3. ULTRAVIOLETA (59 a 84) ---
    else if (v <= 84) {
      modoActual = 'uv';
      document.body.className = 'theme-uv';
      wavelengthText.textContent = `${390 - (v - 58) * 8} nm (ultravioleta)`;
      btnSpectrumMode.textContent = "Ultravioleta";

      mBase.pbrMetallicRoughness.setBaseColorFactor([0.05, 0.02, 0.1, 1]);
      mTallo.pbrMetallicRoughness.setBaseColorFactor([0.05, 0.02, 0.15, 1]);
      mPetalos.pbrMetallicRoughness.setBaseColorFactor([0.35, 0.05, 0.7, 1]);
      mNectar.pbrMetallicRoughness.setBaseColorFactor([0.1, 1, 0.3, 1]);
      mMinerales.pbrMetallicRoughness.setBaseColorFactor([0.1, 0.9, 1, 1]);
      mAbeja.pbrMetallicRoughness.setBaseColorFactor([0.2, 0.1, 0.4, 1]);
      if (mNegroAbeja) mNegroAbeja.pbrMetallicRoughness.setBaseColorFactor([0.02, 0.02, 0.05, 1]);
      if (mAlas) mAlas.pbrMetallicRoughness.setBaseColorFactor([0.6, 0.2, 1.0, 0.75]);

      mPetalos.setEmissiveFactor([0.5, 0.0, 1.0]);
      mNectar.setEmissiveFactor([0.1, 1.8, 0.3]);
      mMinerales.setEmissiveFactor([0.0, 1.2, 1.6]);
      mAbeja.setEmissiveFactor([0, 0, 0]);
      if (mNegroAbeja) mNegroAbeja.setEmissiveFactor([0, 0, 0]);
      if (mAlas) mAlas.setEmissiveFactor([0.4, 0.1, 0.9]);
      mNucleoX.pbrMetallicRoughness.setBaseColorFactor([0, 1, 1, 0.01]);
      mNucleoX.setEmissiveFactor([0, 0, 0]);
    }

    // --- 4. RAYOS X (85 a 100) ---
    else {
      modoActual = 'xray';
      document.body.className = 'theme-xray';
      wavelengthText.textContent = `1.2 nm (rayos x)`;
      btnSpectrumMode.textContent = "Rayos X";

      mTallo.pbrMetallicRoughness.setBaseColorFactor([0.1, 0.4, 0.5, 0.18]);
      mPetalos.pbrMetallicRoughness.setBaseColorFactor([0.1, 0.5, 0.6, 0.15]);
      mNectar.pbrMetallicRoughness.setBaseColorFactor([0.1, 0.8, 1, 0.2]);
      mAbeja.pbrMetallicRoughness.setBaseColorFactor([0.1, 0.5, 0.6, 0.18]);
      if (mNegroAbeja) mNegroAbeja.pbrMetallicRoughness.setBaseColorFactor([0.1, 0.4, 0.5, 0.2]);
      if (mAlas) mAlas.pbrMetallicRoughness.setBaseColorFactor([0.1, 0.5, 0.6, 0.08]);
      mMinerales.pbrMetallicRoughness.setBaseColorFactor([0.8, 0.9, 1, 1]);
      
      mPetalos.setEmissiveFactor([0, 0.2, 0.3]);
      mNectar.setEmissiveFactor([0, 0, 0]);
      mAbeja.setEmissiveFactor([0, 0.1, 0.2]);
      if (mNegroAbeja) mNegroAbeja.setEmissiveFactor([0, 0, 0]);
      if (mAlas) mAlas.setEmissiveFactor([0, 0, 0]);
      mMinerales.setEmissiveFactor([0.2, 0.4, 0.5]);
      mNucleoX.pbrMetallicRoughness.setBaseColorFactor([0.2, 1, 1, 0.95]);
      mNucleoX.setEmissiveFactor([0.2, 1.8, 2.0]);
    }

    // Actualizar el texto general del espectro abajo
    actualizarTextoEspectro(textosGeneralesModo[modoActual]);

    // Si hay un objeto enfocado (flor, abeja o roca), actualizar también su burbuja de zoom
    if (parteSeleccionada && infoHotspots[parteSeleccionada]) {
      mostrarBurbujaZoom(infoHotspots[parteSeleccionada][modoActual]);
    }
  }

  aplicarEspectro(slider.value);

  // Sonido en tiempo real mientras se mueve la barra
  let ultimoSonido = 0;
  slider.addEventListener('input', (e) => {
    const val = e.target.value;
    aplicarEspectro(val);

    const ahora = performance.now();
    if (ahora - ultimoSonido > 60) {
      ultimoSonido = ahora;
      const freq = 220 + parseInt(val) * 11;
      sonarFrecuencia(freq, 0.09, 'triangle', 0.2);
    }
  });

  // Al tocar el botón grande cambia al siguiente modo del espectro
  const secuenciaModos = [
    { modo: 'ir', val: 12, freq: 240, type: 'sawtooth', dur: 0.24 },
    { modo: 'visible', val: 42, freq: 440, type: 'triangle', dur: 0.22 },
    { modo: 'uv', val: 72, freq: 780, type: 'sine', dur: 0.26 },
    { modo: 'xray', val: 95, freq: 1200, type: 'triangle', dur: 0.22 }
  ];

  btnSpectrumMode.addEventListener('click', () => {
    const idxActual = secuenciaModos.findIndex(m => m.modo === modoActual);
    const siguiente = secuenciaModos[(idxActual + 1) % secuenciaModos.length];
    slider.value = siguiente.val;
    sonarFrecuencia(siguiente.freq, siguiente.dur, siguiente.type, 0.24);
    aplicarEspectro(siguiente.val);
  });

  function volverVistaGeneral() {
    parteSeleccionada = null;
    hotspots.forEach(h => h.classList.remove('selected'));
    encuadrarEspectroCompleto(false);
    sonarFrecuencia(350, 0.15, 'sine', 0.15);
    ocultarBurbujaZoom();
  }

  hotspots.forEach(h => {
    h.addEventListener('click', () => {
      const parte = h.dataset.part;

      // Toggle al volver a tocar el mismo punto -> desenfoca y oculta la burbuja
      if (parteSeleccionada === parte) {
        volverVistaGeneral();
        return;
      }

      parteSeleccionada = parte;
      hotspots.forEach(btn => btn.classList.remove('selected'));
      h.classList.add('selected');

      sonarChime(parte);

      const cam = datosCamaraHotspots[parte];
      if (cam) {
        mostrarBurbujaZoom(infoHotspots[parte][modoActual]);
        bloquearCamaraEnPunto(cam.target, cam.orbita, "38deg");
      }
    });
  });
});
