/*
  FOTO ASTRONAUTA (AR DETECCIÓN FACIAL) — Planetario Tuxtla
  - Detección automática para 1 o varios rostros sin marcos ni selectores que tapen la toma.
  - Casco de astronauta EVA realista con sombreado 3D, acolchado interior,
    visera solar retráctil, bisagras mecánicas laterales, linterna EVA,
    anillo metálico de presión en el cuello y visor 100% transparente sin filtros de color.
  - Dibujos 2D discretos que se reducen automáticamente al girar el celular en horizontal.
*/
'use strict';

const $ = (selector) => document.querySelector(selector);
const app = $('#app');
const video = $('#video-camara');
const lienzo = $('#lienzo-foto');
const ctx = lienzo.getContext('2d', { alpha: false });
const cabecera = $('#cabecera');
const bienvenida = $('#bienvenida');
const controles = $('#controles');
const resultado = $('#resultado');
const botonInicio = $('#iniciar-camara');
const botonCambiar = $('#cambiar-camara');
const botonDisparo = $('#tomar-foto');
const botonRepetir = $('#repetir-foto');
const botonCompartir = $('#compartir-foto');
const botonGuardar = $('#guardar-foto');
const panelCompartir = $('#panel-compartir');
const botonCerrarCompartir = $('#cerrar-compartir');
const textoPublicacion = $('#texto-publicacion');
const redInstagram = $('#red-instagram');
const redFacebook = $('#red-facebook');
const redWhatsapp = $('#red-whatsapp');
const pastillaRostros = $('#estado-rostros');
const textoRostros = $('#texto-rostros');
const errorTexto = $('#mensaje-error');
const fotoCapturada = $('#foto-capturada');
const aviso = $('#aviso');
const destello = $('#destello');

const TEXTO_POR_DEFECTO = '¡Viviendo la Misión Astronauta en el Planetario Tuxtla! 🚀👩‍🚀✨ #PlanetarioTuxtla';

// Ilustración precargada para el lienzo (con respaldo vectorial si aún está cargando)
const imgAstronautaGlobos = new Image();
imgAstronautaGlobos.src = 'img/astronauta-globos.png';

// 9 diseños distintos de cascos inspirados en la colección ilustrada (sin teñir el rostro)
const ESTILOS_CASCO = [
  {
    id: 'comandante',
    domo: ['#ffffff', '#f1f5f9', '#cbd5e1', '#64748b'],
    cresta: 'franja_roja_azul',
    crestaColores: ['#ef4444', '#1d4ed8'],
    orejeraIzq: ['#facc15', '#ea580c'],
    orejeraDer: ['#ef4444', '#2563eb'],
    antena: 'izq_blanca',
    bordeVisor: ['#1e3a8a', '#0f172a'],
    microfono: true,
    cuello: 'v_rayas_rojas',
    led: '#38bdf8'
  },
  {
    id: 'solar_neon',
    domo: ['#f0f9ff', '#e0f2fe', '#93c5fd', '#3b82f6'],
    cresta: 'arco_amarillo_ranuras',
    crestaColores: ['#facc15', '#ea580c'],
    orejeraIzq: ['#facc15', '#d97706'],
    orejeraDer: ['#facc15', '#d97706'],
    antena: 'cable_der',
    bordeVisor: ['#38bdf8', '#0284c7'],
    microfono: false,
    cuello: 'verde_neon_v',
    led: '#4ade80'
  },
  {
    id: 'ciber_violeta',
    domo: ['#f8fafc', '#e2e8f0', '#94a3b8', '#475569'],
    cresta: 'v_azul',
    crestaColores: ['#2563eb', '#38bdf8'],
    orejeraIzq: ['#7c3aed', '#4c1d95'],
    orejeraDer: ['#f59e0b', '#7c3aed'],
    antena: 'tubo_izq_cian',
    bordeVisor: ['#6d28d9', '#3b0764'],
    mentonera: 'morada',
    microfono: false,
    cuello: 'base_morada_luces',
    led: '#f97316'
  },
  {
    id: 'explorador_azul',
    domo: ['#ffffff', '#dbeafe', '#93c5fd', '#2563eb'],
    cresta: 'rejilla_cian',
    crestaColores: ['#1d4ed8', '#38bdf8'],
    orejeraIzq: ['#6d28d9', '#4338ca'],
    orejeraDer: ['#6d28d9', '#4338ca'],
    antena: 'ninguna',
    bordeVisor: ['#5b21b6', '#2e1065'],
    mentonera: 'rejilla_vertical',
    microfono: false,
    cuello: 'aro_dorado_tubos',
    led: '#38bdf8'
  },
  {
    id: 'vanguardia_oro',
    domo: ['#ffffff', '#fef3c7', '#cbd5e1', '#64748b'],
    cresta: 'gajos_amarillo_rojo',
    crestaColores: ['#facc15', '#ef4444', '#1d4ed8'],
    orejeraIzq: ['#38bdf8', '#1e3a8a'],
    orejeraDer: ['#38bdf8', '#1e3a8a'],
    antena: 'orejas_perforadas',
    bordeVisor: ['#f97316', '#dc2626'],
    mentonera: 'malla_plata',
    microfono: true,
    cuello: 'faldon_morado',
    led: '#fde047'
  },
  {
    id: 'bio_esfera',
    domo: ['#ffffff', '#f1f5f9', '#cbd5e1', '#64748b'],
    cresta: 'foco_lateral_amarillo',
    crestaColores: ['#84cc16', '#facc15'],
    orejeraIzq: ['#22c55e', '#15803d'],
    orejeraDer: ['#eab308', '#ca8a04'],
    antena: 'fina_izq',
    bordeVisor: ['#84cc16', '#15803d'],
    microfono: false,
    cuello: 'anillo_morado_tubos',
    led: '#a3e635'
  },
  {
    id: 'orbital_naranja',
    domo: ['#f8fafc', '#cbd5e1', '#94a3b8', '#334155'],
    cresta: 'aro_solar_naranja',
    crestaColores: ['#f59e0b', '#d97706'],
    orejeraIzq: ['#2563eb', '#dc2626'],
    orejeraDer: ['#2563eb', '#dc2626'],
    antena: 'espiral_izq',
    bordeVisor: ['#f59e0b', '#b45309'],
    microfono: false,
    cuello: 'dividido_rojo_blanco',
    led: '#ef4444'
  },
  {
    id: 'sigilo_lunar',
    domo: ['#ffffff', '#f1f5f9', '#cbd5e1', '#475569'],
    cresta: 'sensor_verde_der',
    crestaColores: ['#22c55e', '#2563eb'],
    orejeraIzq: ['#334155', '#0f172a'],
    orejeraDer: ['#334155', '#0f172a'],
    antena: 'ninguna',
    bordeVisor: ['#1e293b', '#0f172a'],
    mentonera: 'malla_plata',
    microfono: false,
    cuello: 'v_azul_rey',
    led: '#22c55e'
  },
  {
    id: 'galaxia_magenta',
    domo: ['#ffffff', '#f3e8ff', '#c084fc', '#6b21a8'],
    cresta: 'cresta_magenta_verde',
    crestaColores: ['#d946ef', '#22c55e'],
    orejeraIzq: ['#a855f7', '#22c55e'],
    orejeraDer: ['#a855f7', '#22c55e'],
    antena: 'mangueras_cian',
    bordeVisor: ['#3b82f6', '#1d4ed8'],
    microfono: false,
    cuello: 'mangueras_dobles_cian',
    led: '#22c55e'
  }
];

let desplazamientoEstilo = 0;

let camaraActual = 'user';
let flujoCamara = null;
let camaraLista = false;
let cambiandoCamara = false;
let fotoBlob = null;
let fotoUrl = null;
let ancho = 0;
let alto = 0;
let pixelRatio = 1;
let ultimoCuadro = 0;
let temporizadorAviso;
let bucleActivo = true;

// Estado de detección facial
let detectorMediaPipe = null;
let detectorNativo = null;
let procesandoRostro = false;
let ultimoEnvioDetector = 0;
let rostrosDetectados = [];
let rostrosSuavizados = [];
let cascosManuales = [];

// Pocas estrellas discretas solo en las orillas
const estrellas = Array.from({ length: 16 }, (_, i) => ({
  x: ((i * 61 + 17) % 101) / 101,
  y: ((i * 37 + 11) % 97) / 97,
  r: i % 4 === 0 ? 1.9 : 1.15,
  fase: i * 0.85
}));

function limitar(valor, min, max) {
  return Math.max(min, Math.min(max, valor));
}

function trazarRedondeado(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function trazarEstrella(c, x, y, r, color = '#ffffff') {
  c.save();
  c.translate(x, y);
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    c.lineTo(Math.cos(ang + Math.PI / 4) * (r * 0.26), Math.sin(ang + Math.PI / 4) * (r * 0.26));
  }
  c.closePath();
  c.fill();
  c.restore();
}

// Trazado suave de la abertura octogonal/ovalada de un visor EVA real
function trazarContornoVisor(c, rx, ry, cy, sentidoHorario = false) {
  const k = 0.58;
  if (!sentidoHorario) {
    c.moveTo(0, cy - ry);
    c.bezierCurveTo(rx * k, cy - ry, rx, cy - ry * 0.62, rx, cy + ry * 0.04);
    c.bezierCurveTo(rx, cy + ry * 0.68, rx * 0.65, cy + ry, 0, cy + ry);
    c.bezierCurveTo(-rx * 0.65, cy + ry, -rx, cy + ry * 0.68, -rx, cy + ry * 0.04);
    c.bezierCurveTo(-rx, cy - ry * 0.62, -rx * k, cy - ry, 0, cy - ry);
  } else {
    c.moveTo(0, cy - ry);
    c.bezierCurveTo(-rx * k, cy - ry, -rx, cy - ry * 0.62, -rx, cy + ry * 0.04);
    c.bezierCurveTo(-rx, cy + ry * 0.68, -rx * 0.65, cy + ry, 0, cy + ry);
    c.bezierCurveTo(rx * 0.65, cy + ry, rx, cy + ry * 0.68, rx, cy + ry * 0.04);
    c.bezierCurveTo(rx, cy - ry * 0.62, rx * k, cy - ry, 0, cy - ry);
  }
  c.closePath();
}

// =========================================================
// COLECCIÓN DE 9 CASCOS ESPACIALES VARIADOS (COMO LA IMAGEN)
// =========================================================

function dibujarCascoAstronauta(c, cx, cy, radioCara, angulo = 0, estilo = ESTILOS_CASCO[0], mostrarFondoDemo = false) {
  const R = radioCara * 1.54;
  const visorRx = R * 0.70;
  const visorRy = R * 0.55;
  const visorY = R * 0.03;

  c.save();
  c.translate(cx, cy);
  c.rotate(angulo);

  // Sombra exterior suave
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.52)';
  c.shadowBlur = R * 0.20;
  c.shadowOffsetY = R * 0.05;

  // 1. Fondo interior solo para el ícono de la portada
  if (mostrarFondoDemo) {
    const gDemo = c.createRadialGradient(-visorRx * 0.25, visorY - visorRy * 0.25, R * 0.05, 0, visorY, visorRx * 1.05);
    gDemo.addColorStop(0, '#38bdf8');
    gDemo.addColorStop(0.45, '#1e3a8a');
    gDemo.addColorStop(0.85, '#090d24');
    gDemo.addColorStop(1, '#020617');
    c.fillStyle = gDemo;
    c.beginPath();
    trazarContornoVisor(c, visorRx * 1.02, visorRy * 1.02, visorY, false);
    c.fill();
  }

  // 2. Módulos laterales / orejeras personalizadas según el modelo de casco
  const dibOrejera = (lado, colores) => {
    c.save();
    c.scale(lado, 1);
    const [col1, col2] = colores || ['#facc15', '#ea580c'];
    const modGrad = c.createLinearGradient(R * 0.86, -R * 0.26, R * 1.13, R * 0.30);
    modGrad.addColorStop(0, col1);
    modGrad.addColorStop(1, col2);
    c.fillStyle = modGrad;
    trazarRedondeado(c, R * 0.87, -R * 0.22, R * 0.21, R * 0.50, R * 0.07);
    c.fill();
    c.strokeStyle = '#0f172a';
    c.lineWidth = Math.max(1.3, R * 0.02);
    c.stroke();

    // Detalle interior de la orejera
    c.fillStyle = col2;
    trazarRedondeado(c, R * 0.92, -R * 0.12, R * 0.11, R * 0.30, R * 0.04);
    c.fill();

    // Luz LED lateral
    c.fillStyle = estilo.led || '#38bdf8';
    c.beginPath();
    c.arc(R * 0.98, R * 0.15, R * 0.032, 0, Math.PI * 2);
    c.fill();
    c.restore();
  };
  dibOrejera(-1, estilo.orejeraIzq);
  dibOrejera(1, estilo.orejeraDer);

  // Antenas, tubos o cables laterales según el diseño del casco
  c.save();
  if (estilo.antena === 'izq_blanca' || estilo.antena === 'fina_izq') {
    c.strokeStyle = '#e2e8f0';
    c.lineWidth = Math.max(2.4, R * 0.034);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-R * 0.98, -R * 0.22);
    c.lineTo(-R * 0.98, -R * 0.72);
    c.stroke();
    c.fillStyle = '#ffffff';
    trazarRedondeado(c, -R * 1.03, -R * 0.80, R * 0.10, R * 0.12, R * 0.04);
    c.fill();
  } else if (estilo.antena === 'tubo_izq_cian') {
    c.strokeStyle = '#38bdf8';
    c.lineWidth = Math.max(4, R * 0.075);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-R * 0.95, R * 0.20);
    c.quadraticCurveTo(-R * 1.12, R * 0.48, -R * 0.72, R * 0.66);
    c.stroke();
  } else if (estilo.antena === 'espiral_izq') {
    c.strokeStyle = '#38bdf8';
    c.lineWidth = Math.max(2, R * 0.028);
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.arc(-R * (0.94 - k * 0.06), R * (0.38 + k * 0.09), R * 0.055, 0, Math.PI * 1.65);
      c.stroke();
    }
  } else if (estilo.antena === 'orejas_perforadas') {
    [-1, 1].forEach((lado) => {
      c.save();
      c.scale(lado, 1);
      c.fillStyle = '#f8fafc';
      c.beginPath();
      c.ellipse(R * 0.78, -R * 0.56, R * 0.16, R * 0.08, 0.65, 0, Math.PI * 2);
      c.fill();
      c.restore();
    });
  }
  c.restore();

  // 3. Cuello / Collarín personalizado según el estilo de la colección
  const cuelloY = R * 0.68;
  c.save();
  if (estilo.cuello === 'verde_neon_v') {
    // Banda morada + cuello en V verde neón con broche rojo
    c.fillStyle = '#7c3aed';
    c.beginPath();
    c.moveTo(-R * 0.68, cuelloY - R * 0.04);
    c.quadraticCurveTo(0, cuelloY + R * 0.12, R * 0.68, cuelloY - R * 0.04);
    c.lineTo(R * 0.72, cuelloY + R * 0.12);
    c.quadraticCurveTo(0, cuelloY + R * 0.26, -R * 0.72, cuelloY + R * 0.12);
    c.closePath();
    c.fill();

    c.fillStyle = '#22c55e';
    c.beginPath();
    c.moveTo(-R * 0.74, cuelloY + R * 0.08);
    c.quadraticCurveTo(0, cuelloY + R * 0.24, R * 0.74, cuelloY + R * 0.08);
    c.lineTo(0, cuelloY + R * 0.34);
    c.closePath();
    c.fill();

    c.fillStyle = '#ef4444';
    trazarRedondeado(c, -R * 0.18, cuelloY + R * 0.08, R * 0.36, R * 0.10, R * 0.04);
    c.fill();
  } else if (estilo.cuello === 'aro_dorado_tubos') {
    const gOro = c.createLinearGradient(-R * 0.76, cuelloY, R * 0.76, cuelloY);
    gOro.addColorStop(0, '#d97706');
    gOro.addColorStop(0.5, '#facc15');
    gOro.addColorStop(1, '#b45309');
    c.fillStyle = gOro;
    trazarRedondeado(c, -R * 0.74, cuelloY, R * 1.48, R * 0.24, R * 0.12);
    c.fill();
    c.fillStyle = '#38bdf8';
    trazarRedondeado(c, -R * 0.12, cuelloY + R * 0.07, R * 0.24, R * 0.09, R * 0.04);
    c.fill();
  } else if (estilo.cuello === 'faldon_morado' || estilo.cuello === 'anillo_morado_tubos' || estilo.cuello === 'mangueras_dobles_cian') {
    const gMor = c.createLinearGradient(-R * 0.76, cuelloY, R * 0.76, cuelloY);
    gMor.addColorStop(0, '#4c1d95');
    gMor.addColorStop(0.5, '#9333ea');
    gMor.addColorStop(1, '#3b0764');
    c.fillStyle = gMor;
    c.beginPath();
    c.moveTo(-R * 0.68, cuelloY - R * 0.02);
    c.quadraticCurveTo(0, cuelloY + R * 0.14, R * 0.68, cuelloY - R * 0.02);
    c.lineTo(R * 0.78, cuelloY + R * 0.20);
    c.quadraticCurveTo(0, cuelloY + R * 0.36, -R * 0.78, cuelloY + R * 0.20);
    c.closePath();
    c.fill();

    if (estilo.cuello === 'mangueras_dobles_cian') {
      c.strokeStyle = '#06b6d4';
      c.lineWidth = Math.max(4, R * 0.08);
      c.lineCap = 'round';
      [-1, 1].forEach((l) => {
        c.beginPath();
        c.moveTo(l * R * 0.68, cuelloY + R * 0.02);
        c.quadraticCurveTo(l * R * 0.76, cuelloY + R * 0.20, l * R * 0.44, cuelloY + R * 0.24);
        c.stroke();
      });
    }
  } else {
    // Cuello blanco/metálico en V con franjas rojas o azules (estilo comandante)
    const cuelloGrad = c.createLinearGradient(-R * 0.75, cuelloY, R * 0.75, cuelloY);
    cuelloGrad.addColorStop(0, '#64748b');
    cuelloGrad.addColorStop(0.25, '#e2e8f0');
    cuelloGrad.addColorStop(0.5, '#ffffff');
    cuelloGrad.addColorStop(0.75, '#e2e8f0');
    cuelloGrad.addColorStop(1, '#64748b');
    c.fillStyle = cuelloGrad;
    c.beginPath();
    c.moveTo(-R * 0.68, cuelloY);
    c.quadraticCurveTo(0, cuelloY + R * 0.14, R * 0.68, cuelloY);
    c.lineTo(R * 0.74, cuelloY + R * 0.18);
    c.quadraticCurveTo(0, cuelloY + R * 0.38, -R * 0.74, cuelloY + R * 0.18);
    c.closePath();
    c.fill();

    c.fillStyle = estilo.cuello === 'v_azul_rey' ? '#2563eb' : '#ef4444';
    [-0.36, 0.26].forEach((fx) => {
      c.fillRect(R * fx, cuelloY + R * 0.05, R * 0.10, R * 0.17);
    });
  }
  c.restore();

  // 4. Acolchado interno oscuro alrededor del visor
  c.save();
  const acolchadoGrad = c.createRadialGradient(0, visorY, visorRx * 0.88, 0, visorY, R * 0.88);
  acolchadoGrad.addColorStop(0, '#0f172a');
  acolchadoGrad.addColorStop(0.6, '#1e293b');
  acolchadoGrad.addColorStop(1, '#090d16');
  c.fillStyle = acolchadoGrad;
  c.beginPath();
  trazarContornoVisor(c, visorRx * 1.09, visorRy * 1.10, visorY, false);
  trazarContornoVisor(c, visorRx * 0.98, visorRy * 0.98, visorY, true);
  c.fill('evenodd');
  c.restore();

  // 5. Cúpula principal 3D del casco con los colores del diseño
  const colsDomo = estilo.domo || ['#ffffff', '#f8fafc', '#cbd5e1', '#475569'];
  const domoGrad = c.createRadialGradient(-R * 0.30, -R * 0.36, R * 0.08, 0, -R * 0.02, R * 1.04);
  domoGrad.addColorStop(0, colsDomo[0]);
  domoGrad.addColorStop(0.42, colsDomo[1]);
  domoGrad.addColorStop(0.76, colsDomo[2]);
  domoGrad.addColorStop(1, colsDomo[3]);

  c.fillStyle = domoGrad;
  c.beginPath();
  c.ellipse(0, -R * 0.03, R * 0.96, R * 0.94, 0, 0, Math.PI * 2, false);
  trazarContornoVisor(c, visorRx * 1.06, visorRy * 1.06, visorY, true);
  c.fill('evenodd');
  c.restore(); // Fin de la sombra exterior

  // 6. Decoración superior de la frente (crestas, franjas V, rejillas o luces según cada casco)
  c.save();
  const [c1, c2, c3] = estilo.crestaColores || ['#ef4444', '#1d4ed8', '#facc15'];
  if (estilo.cresta === 'franja_roja_azul') {
    // Franja roja en V y cuadro central azul (casco principal de la imagen)
    c.fillStyle = c1;
    c.beginPath();
    c.moveTo(-R * 0.56, -R * 0.78);
    c.lineTo(-R * 0.26, -R * 0.92);
    c.lineTo(0, -R * 0.76);
    c.lineTo(R * 0.26, -R * 0.92);
    c.lineTo(R * 0.56, -R * 0.78);
    c.lineTo(R * 0.42, -R * 0.62);
    c.lineTo(0, -R * 0.64);
    c.lineTo(-R * 0.42, -R * 0.62);
    c.closePath();
    c.fill();

    c.fillStyle = c2;
    trazarRedondeado(c, -R * 0.14, -R * 0.78, R * 0.28, R * 0.20, R * 0.03);
    c.fill();
  } else if (estilo.cresta === 'arco_amarillo_ranuras') {
    c.fillStyle = c1;
    c.beginPath();
    c.ellipse(0, -R * 0.05, R * 0.98, R * 0.95, 0, Math.PI * 1.18, Math.PI * 1.82, false);
    c.quadraticCurveTo(0, -R * 0.72, -R * 0.82, -R * 0.52);
    c.closePath();
    c.fill();
    c.fillStyle = c2;
    [-0.18, -0.06, 0.06, 0.18].forEach((rx) => {
      c.fillRect(R * rx - R * 0.02, -R * 0.92, R * 0.04, R * 0.12);
    });
  } else if (estilo.cresta === 'v_azul' || estilo.cresta === 'rejilla_cian') {
    c.fillStyle = c1;
    c.beginPath();
    c.moveTo(-R * 0.36, -R * 0.88);
    c.quadraticCurveTo(0, -R * 0.98, R * 0.36, -R * 0.88);
    c.lineTo(R * 0.20, -R * 0.56);
    c.quadraticCurveTo(0, -R * 0.52, -R * 0.20, -R * 0.56);
    c.closePath();
    c.fill();
    if (estilo.cresta === 'rejilla_cian') {
      c.fillStyle = c2;
      [-0.82, -0.72, -0.62].forEach((ry) => {
        trazarRedondeado(c, -R * 0.12, R * ry, R * 0.24, R * 0.055, R * 0.025);
        c.fill();
      });
    }
  } else if (estilo.cresta === 'gajos_amarillo_rojo') {
    c.fillStyle = c1;
    c.beginPath();
    c.ellipse(0, -R * 0.03, R * 0.95, R * 0.93, 0, Math.PI * 1.12, Math.PI * 1.88, false);
    c.quadraticCurveTo(0, -R * 0.54, -R * 0.88, -R * 0.38);
    c.closePath();
    c.fill();
    c.fillStyle = c3;
    c.fillRect(-R * 0.06, -R * 0.95, R * 0.12, R * 0.32);
  } else if (estilo.cresta === 'cresta_magenta_verde') {
    c.fillStyle = c1;
    trazarRedondeado(c, -R * 0.16, -R * 0.95, R * 0.32, R * 0.34, R * 0.06);
    c.fill();
    c.fillStyle = c2;
    [-1, 1].forEach((l) => {
      c.beginPath();
      c.ellipse(l * R * 0.46, -R * 0.72, R * 0.13, R * 0.06, l * 0.45, 0, Math.PI * 2);
      c.fill();
    });
  } else if (estilo.cresta === 'foco_lateral_amarillo' || estilo.cresta === 'sensor_verde_der') {
    c.fillStyle = estilo.cresta === 'sensor_verde_der' ? c1 : c2;
    c.beginPath();
    c.arc(R * 0.58, -R * 0.64, R * 0.09, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  // 7. Marco biselado del visor con los colores distintivos de cada casco
  c.save();
  const [bv1, bv2] = estilo.bordeVisor || ['#1e3a8a', '#0f172a'];
  const biselGrad = c.createLinearGradient(-visorRx, visorY - visorRy, visorRx, visorY + visorRy);
  biselGrad.addColorStop(0, bv1);
  biselGrad.addColorStop(1, bv2);

  c.strokeStyle = biselGrad;
  c.lineWidth = Math.max(4, R * 0.068);
  c.beginPath();
  trazarContornoVisor(c, visorRx * 1.01, visorRy * 1.01, visorY, false);
  c.stroke();

  c.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  c.lineWidth = Math.max(1.2, R * 0.016);
  c.beginPath();
  trazarContornoVisor(c, visorRx * 0.96, visorRy * 0.96, visorY, false);
  c.stroke();
  c.restore();

  // Mentonera o micrófono interno si el modelo lo incluye (en la parte baja sin tapar los ojos/nariz)
  if (estilo.mentonera === 'malla_plata' || estilo.mentonera === 'morada') {
    c.save();
    c.fillStyle = estilo.mentonera === 'morada' ? '#6d28d9' : '#94a3b8';
    c.beginPath();
    c.ellipse(0, R * 0.58, R * 0.25, R * 0.13, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#e2e8f0';
    c.lineWidth = Math.max(1.5, R * 0.02);
    c.stroke();
    c.restore();
  } else if (estilo.mentonera === 'rejilla_vertical') {
    c.save();
    c.fillStyle = '#1e1b4b';
    [-0.12, -0.06, 0, 0.06, 0.12].forEach((rx) => {
      trazarRedondeado(c, R * rx - R * 0.015, R * 0.48, R * 0.03, R * 0.14, R * 0.015);
      c.fill();
    });
    c.restore();
  }

  if (estilo.microfono) {
    c.save();
    c.strokeStyle = '#1e3a8a';
    c.lineWidth = Math.max(3, R * 0.045);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-visorRx * 0.92, visorY + visorRy * 0.36);
    c.quadraticCurveTo(-visorRx * 0.52, visorY + visorRy * 0.68, -visorRx * 0.16, visorY + visorRy * 0.58);
    c.stroke();
    c.fillStyle = '#2563eb';
    c.beginPath();
    c.ellipse(-visorRx * 0.12, visorY + visorRy * 0.56, R * 0.11, R * 0.065, -0.15, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // 8. Reflejos ópticos cristalinos sobre el visor (100% transparente en el rostro)
  c.save();
  c.beginPath();
  trazarContornoVisor(c, visorRx * 0.95, visorRy * 0.95, visorY, false);
  c.clip();

  const refSup = c.createLinearGradient(-visorRx * 0.85, visorY - visorRy * 0.85, -visorRx * 0.1, visorY - visorRy * 0.1);
  refSup.addColorStop(0, 'rgba(255, 255, 255, 0.54)');
  refSup.addColorStop(0.55, 'rgba(255, 255, 255, 0.14)');
  refSup.addColorStop(1, 'rgba(255, 255, 255, 0)');
  c.fillStyle = refSup;
  c.beginPath();
  c.ellipse(-visorRx * 0.36, visorY - visorRy * 0.42, visorRx * 0.50, visorRy * 0.26, -0.42, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  c.lineWidth = Math.max(2, R * 0.03);
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, visorY, visorRx * 0.82, Math.PI * 0.12, Math.PI * 0.34);
  c.stroke();

  c.restore();
  c.restore();
}

// =========================================================
// ILUSTRACIONES 2D DISCRETAS EN LAS ESQUINAS
// =========================================================

function planetaConAnillos(c, x, y, tam, estilo = 'morado') {
  c.save();
  c.translate(x, y);
  c.rotate(-0.24);

  c.strokeStyle = estilo === 'morado' ? '#d9b7ff' : '#ffe599';
  c.lineWidth = tam * 0.22;
  c.beginPath();
  c.ellipse(0, 2, tam * 1.55, tam * 0.42, -0.08, Math.PI, 2 * Math.PI);
  c.stroke();

  const g = c.createLinearGradient(-tam, -tam, tam, tam);
  if (estilo === 'morado') {
    g.addColorStop(0, '#f5d0fe');
    g.addColorStop(0.5, '#9333ea');
    g.addColorStop(1, '#3b0764');
  } else {
    g.addColorStop(0, '#fef3c7');
    g.addColorStop(0.5, '#f59e0b');
    g.addColorStop(1, '#92400e');
  }
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, tam, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = 'rgba(255, 244, 224, 0.9)';
  c.lineWidth = tam * 0.20;
  c.beginPath();
  c.ellipse(0, 2, tam * 1.55, tam * 0.42, -0.08, 0, Math.PI);
  c.stroke();
  c.restore();
}

function coheteDiscreto(c, x, y, escala, rotacion = 0.25) {
  c.save();
  c.translate(x, y);
  c.rotate(rotacion);
  c.scale(escala, escala);

  c.fillStyle = '#ffbe3d';
  c.beginPath();
  c.moveTo(-9, 26);
  c.quadraticCurveTo(-8, 54, 0, 65);
  c.quadraticCurveTo(8, 54, 9, 26);
  c.closePath();
  c.fill();

  c.fillStyle = '#b833ff';
  c.beginPath();
  c.moveTo(-14, 10);
  c.lineTo(-27, 33);
  c.lineTo(-10, 28);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(14, 10);
  c.lineTo(27, 33);
  c.lineTo(10, 28);
  c.closePath();
  c.fill();

  c.fillStyle = '#f8fafc';
  c.beginPath();
  c.moveTo(-14, 24);
  c.lineTo(-16, -8);
  c.quadraticCurveTo(-14, -26, 0, -42);
  c.quadraticCurveTo(14, -26, 16, -8);
  c.lineTo(14, 24);
  c.closePath();
  c.fill();

  c.fillStyle = '#ff2be2';
  c.beginPath();
  c.moveTo(-11, -19);
  c.quadraticCurveTo(0, -46, 11, -19);
  c.closePath();
  c.fill();

  c.fillStyle = '#38bdf8';
  c.beginPath();
  c.arc(0, -4, 7.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// Dibuja el astronauta flotando con globos de colores (imagen oficial + respaldo vectorial seguro para captura)
function dibujarAstronautaGlobos(c, x, y, tam, rotacion = 0, permitirImg = true) {
  c.save();
  c.translate(x, y);
  c.rotate(rotacion);
  if (permitirImg && imgAstronautaGlobos.complete && imgAstronautaGlobos.naturalWidth > 0) {
    c.drawImage(imgAstronautaGlobos, -tam * 0.5, -tam * 0.5, tam, tam);
  } else {
    const s = tam / 120;
    c.scale(s, s);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    // Hilos de los globos
    c.strokeStyle = '#2e1a47';
    c.lineWidth = 2.2;
    [[14, -22], [22, -16], [10, -14]].forEach(([gx, gy]) => {
      c.beginPath();
      c.moveTo(14, 4);
      c.lineTo(gx, gy);
      c.stroke();
    });
    // Cuerda suelta
    c.beginPath();
    c.moveTo(14, 4);
    c.quadraticCurveTo(18, 16, 8, 22);
    c.stroke();

    // 4 globos (celeste, rojo, azul, amarillo) con brillo
    const globos = [
      [14, -46, 14, '#06b6d4'],
      [2, -34, 14, '#ef4444'],
      [26, -34, 14, '#2563eb'],
      [14, -26, 15, '#facc15']
    ];
    globos.forEach(([gx, gy, gr, col]) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(gx, gy, gr * 0.85, gr, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#2e1a47';
      c.lineWidth = 2.6;
      c.stroke();
      c.fillStyle = 'rgba(255, 255, 255, 0.55)';
      c.beginPath();
      c.ellipse(gx - gr * 0.28, gy - gr * 0.34, gr * 0.22, gr * 0.36, -0.45, 0, Math.PI * 2);
      c.fill();
    });

    // Piernas y brazos del astronauta
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#2e1a47';
    c.lineWidth = 2.8;
    // Brazo derecho sosteniendo globos
    c.beginPath();
    c.moveTo(-2, 16);
    c.lineTo(14, 4);
    c.lineTo(18, 10);
    c.lineTo(2, 24);
    c.closePath();
    c.fill();
    c.stroke();
    // Brazo izquierdo
    c.beginPath();
    c.ellipse(-26, 22, 10, 6, -0.45, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Piernas
    trazarRedondeado(c, -23, 30, 11, 20, 5);
    c.fill();
    c.stroke();
    trazarRedondeado(c, -9, 32, 11, 20, 5);
    c.fill();
    c.stroke();

    // Torso blanco y cinturón
    trazarRedondeado(c, -24, 12, 27, 25, 9);
    c.fill();
    c.stroke();
    trazarRedondeado(c, -13, 21, 14, 10, 3);
    c.fill();
    c.stroke();
    c.fillStyle = '#38bdf8';
    c.beginPath();
    c.arc(-7, 26, 2.8, 0, Math.PI * 2);
    c.fill();

    // Casco y visor oscuro con reflejo
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(-11, -1, 19, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#2e1a47';
    c.beginPath();
    c.ellipse(-10, -1, 14, 12.5, -0.1, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(-11, -2, 9.5, Math.PI * 1.15, Math.PI * 1.6);
    c.stroke();
  }
  c.restore();
}

function titulosFoto(c, w, h) {
  const esHorizontal = w > h;

  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(8, 10, 28, 0.84)';

  if (esHorizontal) {
    // En horizontal se reduce y se coloca en una sola línea superior para no tapar el casco
    const fuente = Math.round(limitar(h * 0.058, 16, 22));
    const posY = limitar(h * 0.075, 22, 32);
    c.font = `400 ${fuente}px "Jersey 10", sans-serif`;
    c.lineWidth = 3.5;
    const texto = '¡Misión Astronauta · Planetario Tuxtla!';
    c.strokeText(texto, w * 0.5, posY);
    c.fillStyle = '#ffffff';
    c.fillText(texto, w * 0.5, posY);
  } else {
    const zona = limitar(w / 390, 0.78, 1.12);
    const fuente = Math.round(limitar(32 * zona, 25, 38));
    const y = limitar(h * 0.105, 66, 98);
    c.font = `400 ${fuente}px "Jersey 10", sans-serif`;
    c.lineWidth = 4.2;
    const lineas = ['¡Misión Astronauta', 'Planetario Tuxtla!'];
    lineas.forEach((linea, i) => {
      const posY = y + i * (fuente * 0.88);
      c.strokeText(linea, w * 0.5, posY);
      c.fillStyle = '#ffffff';
      c.fillText(linea, w * 0.5, posY);
    });
  }
  c.restore();
}

// =========================================================
// DETECCIÓN DE ROSTROS EN TIEMPO REAL (INDIVIDUAL Y FAMILIA)
// =========================================================

function actualizarPastillaRostros() {
  // Contador de astronautas eliminado para mantener despejada la parte superior
}

function inicializarDetectores() {
  if (typeof window.FaceDetection !== 'undefined' && !detectorMediaPipe) {
    try {
      detectorMediaPipe = new window.FaceDetection({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection@0.4/${file}`
      });
      detectorMediaPipe.setOptions({
        model: 'full',
        minDetectionConfidence: 0.42
      });
      detectorMediaPipe.onResults((resultados) => {
        procesandoRostro = false;
        if (!resultados || !resultados.detections) return;
        rostrosDetectados = resultados.detections.map((det) => {
          const b = det.boundingBox;
          let roll = 0;
          if (det.landmarks && det.landmarks.length >= 2) {
            const ojoDer = det.landmarks[0];
            const ojoIzq = det.landmarks[1];
            const dx = ojoIzq.x - ojoDer.x;
            const dy = ojoIzq.y - ojoDer.y;
            roll = Math.atan2(dy, dx);
          }
          return {
            x: b.xCenter,
            y: b.yCenter,
            w: b.width,
            h: b.height,
            roll
          };
        });
      });
    } catch (err) {
      console.warn('MediaPipe no pudo iniciarse:', err);
      detectorMediaPipe = null;
    }
  }

  if ('FaceDetector' in window && !detectorNativo) {
    try {
      detectorNativo = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 8 });
    } catch (e) {
      detectorNativo = null;
    }
  }
}

async function detectarFotograma(tiempo) {
  if (!camaraLista || video.readyState < 2 || procesandoRostro) return;
  if (tiempo - ultimoEnvioDetector < 95) return;
  ultimoEnvioDetector = tiempo;

  if (detectorMediaPipe) {
    try {
      procesandoRostro = true;
      await detectorMediaPipe.send({ image: video });
      return;
    } catch (e) {
      procesandoRostro = false;
    }
  }

  if (detectorNativo) {
    try {
      procesandoRostro = true;
      const caras = await detectorNativo.detect(video);
      const vw = video.videoWidth || 1;
      const vh = video.videoHeight || 1;
      rostrosDetectados = caras.map((cara) => {
        const box = cara.boundingBox;
        return {
          x: (box.x + box.width / 2) / vw,
          y: (box.y + box.height / 2) / vh,
          w: box.width / vw,
          h: box.height / vh,
          roll: 0
        };
      });
    } catch (e) {
      // Silencioso
    } finally {
      procesandoRostro = false;
    }
  }
}

function proyectarRostrosAlLienzo(w, h) {
  if (!(camaraLista && video.videoWidth && video.videoHeight)) return [];
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const escala = Math.max(w / vw, h / vh);
  const dw = vw * escala;
  const dh = vh * escala;
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;
  const espejo = camaraActual === 'user';

  const objetivos = rostrosDetectados.map((r) => {
    const normX = espejo ? 1 - r.x : r.x;
    const cx = dx + normX * dw;
    const cy = dy + r.y * dh;
    const radio = Math.max(r.w * dw, r.h * dh) * 0.56;
    const roll = limitar(espejo ? -r.roll : r.roll, -0.55, 0.55);
    return { cx, cy, radio, roll };
  });

  objetivos.sort((a, b) => a.cx - b.cx);

  if (rostrosSuavizados.length !== objetivos.length) {
    rostrosSuavizados = objetivos.map(o => ({ ...o }));
  } else {
    const f = 0.34;
    for (let i = 0; i < objetivos.length; i++) {
      rostrosSuavizados[i].cx += (objetivos[i].cx - rostrosSuavizados[i].cx) * f;
      rostrosSuavizados[i].cy += (objetivos[i].cy - rostrosSuavizados[i].cy) * f;
      rostrosSuavizados[i].radio += (objetivos[i].radio - rostrosSuavizados[i].radio) * f;
      rostrosSuavizados[i].roll += (objetivos[i].roll - rostrosSuavizados[i].roll) * f;
    }
  }

  return rostrosSuavizados;
}

// =========================================================
// RENDERIZADO PRINCIPAL SIN FILTROS DE COLOR Y CON POCOS DIBUJOS 2D
// =========================================================

function dibujarEscenarioYCascos(c, w, h, tiempo, permitirImg = true) {
  const esHorizontal = w > h;
  // Escala amplia en horizontal para que los dibujos 2D se vean grandes y definidos
  const esc = esHorizontal
    ? limitar(h / 410, 0.85, 1.12)
    : limitar(w / 390, 0.78, 1.10);

  // 1. Cascos variados sobre rostros detectados (cada persona recibe un diseño distinto de los 9)
  const cascosAuto = proyectarRostrosAlLienzo(w, h);
  actualizarPastillaRostros();

  cascosAuto.forEach((cara, idx) => {
    const estilo = ESTILOS_CASCO[(idx + desplazamientoEstilo) % ESTILOS_CASCO.length];
    dibujarCascoAstronauta(c, cara.cx, cara.cy - cara.radio * 0.05, cara.radio, cara.roll, estilo, false);
  });

  // 2. Cascos colocados manualmente (si no hay cámara)
  cascosManuales.forEach((m, idx) => {
    const estiloIndex = m.estiloIdx !== undefined
      ? m.estiloIdx
      : (cascosAuto.length + idx + desplazamientoEstilo);
    const estilo = ESTILOS_CASCO[estiloIndex % ESTILOS_CASCO.length];
    const escalaCasco = esHorizontal ? 0.85 : 1;
    dibujarCascoAstronauta(
      c,
      m.u * w,
      m.v * h,
      m.radio * Math.min(w, h) * escalaCasco,
      m.roll,
      estilo,
      false
    );
  });

  // 3. Estrellas discretas únicamente en las orillas superiores e inferiores
  const limiteSup = esHorizontal ? h * 0.13 : h * 0.18;
  const limiteInf = esHorizontal ? h * 0.86 : h * 0.79;
  estrellas.forEach((estrella, indice) => {
    const x = estrella.x * w;
    const y = estrella.y * h;
    if (y > limiteSup && y < limiteInf) return;
    const op = 0.32 + 0.32 * (1 + Math.sin(tiempo * 0.002 + estrella.fase)) * 0.5;
    c.fillStyle = `rgba(255, 255, 255, ${op})`;
    c.beginPath();
    c.arc(x, y, estrella.r * (esHorizontal ? 0.72 : 1), 0, Math.PI * 2);
    c.fill();
    if (indice % 5 === 0) {
      trazarEstrella(c, x, y, 3.6 * esc, '#38bdf8');
    }
  });

  // 4. Dibujos 2D sin marco y reducidos en horizontal (incluye el nuevo astronauta con globos)
  const posPlanetaX = esHorizontal ? w * 0.93 : w * 0.88;
  const posPlanetaY = esHorizontal ? h * 0.25 : h * 0.21;
  const posCoheteX = esHorizontal ? w * 0.07 : w * 0.11;
  const posCoheteY = esHorizontal ? h * 0.79 : h * 0.75;
  const posAstroGlobosX = esHorizontal ? w * 0.91 : w * 0.86;
  const posAstroGlobosY = esHorizontal ? h * 0.78 : h * 0.74;

  planetaConAnillos(c, posPlanetaX, posPlanetaY, 17 * esc, 'morado');
  coheteDiscreto(c, posCoheteX, posCoheteY, 0.45 * esc, 0.24);
  dibujarAstronautaGlobos(c, posAstroGlobosX, posAstroGlobosY, 96 * esc, -0.05, permitirImg);

  titulosFoto(c, w, h);
}

function fondoDemostracion(c, w, h, tiempo) {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#071226');
  g.addColorStop(0.5, '#0f1f3d');
  g.addColorStop(1, '#172e59');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);

  estrellas.forEach((estrella) => {
    const op = 0.25 + 0.35 * (1 + Math.sin(tiempo * 0.002 + estrella.fase)) * 0.5;
    c.fillStyle = `rgba(255, 255, 255, ${op})`;
    c.beginPath();
    c.arc(estrella.x * w, estrella.y * h, estrella.r, 0, Math.PI * 2);
    c.fill();
  });
}

function degradadosLegibilidad(c, w, h) {
  // Solo sombra neutra sutil arriba y abajo para leer el título sin alterar los colores de la cámara
  const superior = c.createLinearGradient(0, 0, 0, h * 0.19);
  superior.addColorStop(0, 'rgba(0, 0, 0, 0.48)');
  superior.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = superior;
  c.fillRect(0, 0, w, h * 0.19);

  const inferior = c.createLinearGradient(0, h * 0.80, 0, h);
  inferior.addColorStop(0, 'rgba(0, 0, 0, 0)');
  inferior.addColorStop(1, 'rgba(0, 0, 0, 0.48)');
  c.fillStyle = inferior;
  c.fillRect(0, h * 0.80, w, h * 0.20);
}

function dibujarCamara(c, w, h) {
  if (!(camaraLista && video.readyState >= 2 && video.videoWidth && video.videoHeight)) return false;
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const escala = Math.max(w / vw, h / vh);
  const dw = vw * escala;
  const dh = vh * escala;
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;
  c.save();
  if (camaraActual === 'user') {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  c.drawImage(video, dx, dy, dw, dh);
  c.restore();
  return true;
}

function dibujarComposicion(c, w, h, tiempo, permitirImg = true) {
  c.clearRect(0, 0, w, h);
  const videoDisponible = dibujarCamara(c, w, h);

  if (bienvenida && !bienvenida.hidden) {
    fondoDemostracion(c, w, h, tiempo);
    return;
  }

  if (!videoDisponible) {
    fondoDemostracion(c, w, h, tiempo);
  } else {
    degradadosLegibilidad(c, w, h);
  }

  dibujarEscenarioYCascos(c, w, h, tiempo, permitirImg);
}

function bucle(tiempo) {
  if (!bucleActivo) return;
  detectarFotograma(tiempo);
  if (tiempo - ultimoCuadro >= 32) {
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    dibujarComposicion(ctx, ancho, alto, tiempo, true);
    ultimoCuadro = tiempo;
  }
  requestAnimationFrame(bucle);
}

function dibujarCascoPortada() {
  const canvas = $('#casco-portada');
  if (!canvas) return;
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, canvas.width, canvas.height);
  dibujarCascoAstronauta(c, 130, 132, 66, -0.05, ESTILOS_CASCO[0], true);
}

function redimensionar() {
  ancho = app.clientWidth || window.innerWidth;
  alto = app.clientHeight || window.innerHeight;
  pixelRatio = limitar(Math.min(window.devicePixelRatio || 1, Math.sqrt(1700000 / (ancho * alto))), 1, 2);
  lienzo.width = Math.round(ancho * pixelRatio);
  lienzo.height = Math.round(alto * pixelRatio);
}

function detenerCamara() {
  if (flujoCamara) {
    flujoCamara.getTracks().forEach(pista => pista.stop());
    flujoCamara = null;
  }
  camaraLista = false;
  video.srcObject = null;
}

function mostrarAviso(mensaje) {
  aviso.textContent = mensaje;
  aviso.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => {
    aviso.hidden = true;
  }, 3000);
}

const iconoCamaraBtn = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-2.5h6L17 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" fill="currentColor"/><circle cx="12" cy="13.5" r="3.6" fill="var(--color-primario)"/></svg>';

async function encenderCamara() {
  if (cambiandoCamara) return;
  cambiandoCamara = true;
  botonInicio.disabled = true;
  botonCambiar.disabled = true;
  errorTexto.hidden = true;
  detenerCamara();
  inicializarDetectores();

  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('La cámara requiere HTTPS o localhost.');
    }
    try {
      flujoCamara = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: camaraActual }, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
    } catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError' || e.name === 'SecurityError') throw e;
      flujoCamara = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
    }
    video.srcObject = flujoCamara;
    await video.play();
    camaraLista = true;
    bienvenida.hidden = true;
    cabecera.hidden = false;
    controles.hidden = false;
    botonCambiar.hidden = false;
  } catch (e) {
    console.warn('No se pudo activar la cámara:', e);
    detenerCamara();
    bienvenida.hidden = true;
    cabecera.hidden = false;
    controles.hidden = false;
    botonCambiar.hidden = false;
    if (cascosManuales.length === 0) {
      cascosManuales.push({ u: 0.5, v: 0.46, radio: 0.16, roll: 0 });
    }
    mostrarAviso('Modo demostración activo. Toca la pantalla para poner más cascos.');
  } finally {
    botonInicio.disabled = false;
    botonCambiar.disabled = false;
    cambiandoCamara = false;
    botonInicio.innerHTML = `${iconoCamaraBtn}<span>Activar camara</span>`;
  }
}

lienzo.addEventListener('pointerdown', (ev) => {
  if (!bienvenida.hidden || !resultado.hidden) return;
  const rect = lienzo.getBoundingClientRect();
  const u = (ev.clientX - rect.left) / rect.width;
  const v = (ev.clientY - rect.top) / rect.height;

  // Si hay rostros detectados por cámara, tocar la pantalla cambia al siguiente diseño de casco de los 9 disponibles
  if (rostrosSuavizados.length > 0) {
    desplazamientoEstilo = (desplazamientoEstilo + 1) % ESTILOS_CASCO.length;
    return;
  }

  const existenteIdx = cascosManuales.findIndex(
    m => Math.hypot((m.u - u) * rect.width, (m.v - v) * rect.height) < 55
  );
  if (existenteIdx !== -1) {
    // Al tocar un casco manual, rota entre los 9 diseños antes de quitarlo
    const actual = cascosManuales[existenteIdx];
    actual.estiloIdx = ((actual.estiloIdx ?? 0) + 1) % ESTILOS_CASCO.length;
    return;
  }

  cascosManuales.push({
    u,
    v,
    radio: 0.15,
    roll: 0,
    estiloIdx: cascosManuales.length % ESTILOS_CASCO.length
  });
  actualizarPastillaRostros();
});

function liberarFotoAnterior() {
  if (fotoUrl) {
    URL.revokeObjectURL(fotoUrl);
    fotoUrl = null;
  }
  fotoBlob = null;
  fotoCapturada.removeAttribute('src');
}

function exportarCanvasABlob(canvasSalida) {
  return new Promise((resolve, reject) => {
    try {
      canvasSalida.toBlob((blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        try {
          const dataUrl = canvasSalida.toDataURL('image/png');
          const partes = dataUrl.split(',');
          const bin = atob(partes[1]);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          resolve(new Blob([bytes], { type: 'image/png' }));
        } catch (err) {
          reject(err);
        }
      }, 'image/png');
    } catch (err) {
      reject(err);
    }
  });
}

async function renderizarFotoBlob(permitirImg) {
  const wSeguro = Math.max(1, ancho || app.clientWidth || window.innerWidth);
  const hSeguro = Math.max(1, alto || app.clientHeight || window.innerHeight);
  const aumento = limitar(Math.min(2.4, Math.sqrt(4000000 / (wSeguro * hSeguro))), 1, 2.4);
  const salida = document.createElement('canvas');
  salida.width = Math.round(wSeguro * aumento);
  salida.height = Math.round(hSeguro * aumento);
  const salidaCtx = salida.getContext('2d', { alpha: false });
  salidaCtx.scale(aumento, aumento);
  dibujarComposicion(salidaCtx, wSeguro, hSeguro, performance.now(), permitirImg);
  return exportarCanvasABlob(salida);
}

async function capturarFoto() {
  botonDisparo.disabled = true;
  destello.classList.remove('disparar');
  void destello.offsetWidth;
  destello.classList.add('disparar');

  try {
    // En protocolo file:// las imágenes locales contaminan el canvas al exportar;
    // si ocurre SecurityError, reintentamos automáticamente con el dibujo vectorial limpio.
    let nuevaFoto;
    const puedeUsarImg = window.location.protocol !== 'file:';
    try {
      nuevaFoto = await renderizarFotoBlob(puedeUsarImg);
    } catch (errPrimerIntento) {
      if (puedeUsarImg) {
        nuevaFoto = await renderizarFotoBlob(false);
      } else {
        throw errPrimerIntento;
      }
    }
    if (!nuevaFoto) throw new Error('No se pudo crear la imagen.');
    liberarFotoAnterior();
    fotoBlob = nuevaFoto;
    fotoUrl = URL.createObjectURL(nuevaFoto);
    fotoCapturada.src = fotoUrl;
    controles.hidden = true;
    botonCambiar.hidden = true;
    if (panelCompartir) panelCompartir.hidden = true;
    resultado.hidden = false;
  } catch (e) {
    console.warn('Error al capturar foto:', e);
    mostrarAviso('No se pudo capturar. Inténtalo de nuevo.');
  } finally {
    botonDisparo.disabled = false;
  }
}

function repetirFoto() {
  if (panelCompartir) panelCompartir.hidden = true;
  resultado.hidden = true;
  liberarFotoAnterior();
  controles.hidden = false;
  botonCambiar.hidden = false;
}

function descargarFoto() {
  if (!fotoBlob || !fotoUrl) return;
  const link = document.createElement('a');
  link.href = fotoUrl;
  link.download = `astronauta-planetario-tuxtla-${new Date().toISOString().slice(0, 10)}.png`;
  document.body.append(link);
  link.click();
  link.remove();
}

function obtenerTextoPublicacion() {
  const base = (textoPublicacion?.value || TEXTO_POR_DEFECTO).trim();
  if (!base) return TEXTO_POR_DEFECTO;
  if (!/planetario\s+tuxtla/i.test(base)) {
    return `${base} — Planetario Tuxtla`;
  }
  return base;
}

async function copiarTextoPortapapeles(texto) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch (e) {
    // Continuar con alternativa
  }
  return false;
}

async function compartirConArchivoNativo(texto) {
  if (!navigator.share || !fotoBlob) return false;
  try {
    const archivo = new File([fotoBlob], 'mision-astronauta-planetario-tuxtla.png', { type: 'image/png' });
    const datosShare = {
      title: 'Planetario Tuxtla',
      text: texto,
      files: [archivo]
    };
    if (!navigator.canShare || navigator.canShare(datosShare) || navigator.canShare({ files: [archivo] })) {
      await navigator.share(datosShare);
      return true;
    }
    return false;
  } catch (err) {
    if (err && err.name === 'AbortError') return true;
    return false;
  }
}

function abrirPanelCompartir() {
  if (!panelCompartir) return;
  if (textoPublicacion && !textoPublicacion.value.trim()) {
    textoPublicacion.value = TEXTO_POR_DEFECTO;
  }
  panelCompartir.hidden = false;
  botonCompartir.setAttribute('aria-expanded', 'true');
}

function cerrarPanelCompartir() {
  if (!panelCompartir) return;
  panelCompartir.hidden = true;
  botonCompartir.setAttribute('aria-expanded', 'false');
}

async function compartirEnRed(red) {
  const texto = obtenerTextoPublicacion();
  await copiarTextoPortapapeles(texto);

  const compartido = await compartirConArchivoNativo(texto);
  if (compartido) {
    cerrarPanelCompartir();
    return;
  }

  descargarFoto();
  cerrarPanelCompartir();

  if (red === 'instagram') {
    window.open('https://www.instagram.com/', '_blank', 'noopener');
    mostrarAviso('Foto descargada y texto copiado. ¡Compártela en Instagram!');
  } else if (red === 'facebook') {
    window.open(`https://www.facebook.com/sharer/sharer.php?quote=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    mostrarAviso('Foto descargada y texto copiado. ¡Compártela en Facebook!');
  } else if (red === 'whatsapp') {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    mostrarAviso('Foto descargada y texto listo para enviar por WhatsApp.');
  }
}

redInstagram?.addEventListener('click', () => compartirEnRed('instagram'));
redFacebook?.addEventListener('click', () => compartirEnRed('facebook'));
redWhatsapp?.addEventListener('click', () => compartirEnRed('whatsapp'));

botonCompartir?.addEventListener('click', abrirPanelCompartir);
botonCerrarCompartir?.addEventListener('click', cerrarPanelCompartir);
panelCompartir?.addEventListener('click', (ev) => {
  if (ev.target === panelCompartir) cerrarPanelCompartir();
});

botonInicio.addEventListener('click', encenderCamara);
botonCambiar.addEventListener('click', async () => {
  const anterior = camaraActual;
  camaraActual = anterior === 'environment' ? 'user' : 'environment';
  rostrosDetectados = [];
  rostrosSuavizados = [];
  await encenderCamara();
});

botonDisparo.addEventListener('click', capturarFoto);
botonRepetir.addEventListener('click', repetirFoto);
botonGuardar?.addEventListener('click', descargarFoto);
window.addEventListener('resize', redimensionar);
window.addEventListener('orientationchange', () => setTimeout(redimensionar, 160));
window.addEventListener('pagehide', () => {
  detenerCamara();
  liberarFotoAnterior();
});

dibujarCascoPortada();
redimensionar();
requestAnimationFrame(bucle);
