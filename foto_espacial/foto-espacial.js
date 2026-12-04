/*
  FOTO ESPACIAL — Planetario Tuxtla
  - Incluye ilustraciones 2D detalladas en Canvas para cada marco:
    1) Explorador: Marco espacial con cohete, astronauta, satélite y Saturno.
    2) Galaxia: Marco cósmico con galaxia espiral, OVNI, cometa, constelación y exoplanetas.
    3) Familia: Diseño abierto SIN cuadro cerrado (máximo espacio horizontal y central
       para que quepa toda la familia), decorado con arco estelar superior e ilustraciones
       panorámicas (Tierra, Luna creciente, cohete, Saturno y familia de astronautas).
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
const btnFiltro = $('#btn-filtro');
const errorTexto = $('#mensaje-error');
const fotoCapturada = $('#foto-capturada');
const aviso = $('#aviso');
const destello = $('#destello');

const TEXTO_POR_DEFECTO = '¡Mira mi foto espacial en el Planetario Tuxtla! 🪐🚀✨ #PlanetarioTuxtla';

const imgAstronautaGlobos = new Image();
imgAstronautaGlobos.src = 'img/astronauta-globos.png';

const disenos = {
  explorador: {
    titulo: ['¡Mira, estoy en el', 'Planetario Tuxtla!'],
    color: '#a5f3fc',
    acento: '#2563eb'
  },
  familia: {
    titulo: ['¡Nuestra familia es', 'de otro planeta!'],
    color: '#a5f3fc',
    acento: '#38bdf8'
  }
};

let marcoActual = 'explorador';
let camaraActual = 'environment';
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
let sinFiltroColor = false;

// Estrellas fijas distribuidas en los bordes para no tapar rostros
const estrellas = Array.from({ length: 38 }, (_, i) => ({
  x: ((i * 61 + 17) % 101) / 101,
  y: ((i * 37 + 11) % 97) / 97,
  r: i % 5 === 0 ? 2.1 : 1.25,
  fase: i * 0.73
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

function trazarEstrella(c, x, y, r, color = '#dcfaff') {
  c.save();
  c.translate(x, y);
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    c.lineTo(Math.cos(ang + Math.PI / 4) * (r * 0.28), Math.sin(ang + Math.PI / 4) * (r * 0.28));
  }
  c.closePath();
  c.fill();
  c.restore();
}

function brillo(c, x, y, radio, colorRGB, opacidad = 0.36) {
  if (sinFiltroColor) return;
  const g = c.createRadialGradient(x, y, 0, x, y, radio);
  g.addColorStop(0, `rgba(${colorRGB},${opacidad})`);
  g.addColorStop(1, `rgba(${colorRGB},0)`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, radio, 0, Math.PI * 2);
  c.fill();
}

// =========================================================
// ILUSTRACIONES 2D ESPACIALES EN CANVAS (ESTILO STICKER DETALLADO)
// =========================================================

function sombraSticker(c, blur = 8) {
  c.shadowColor = 'rgba(10, 6, 28, 0.55)';
  c.shadowBlur = blur;
  c.shadowOffsetY = 3;
}

function limpiarSombra(c) {
  c.shadowColor = 'transparent';
  c.shadowBlur = 0;
  c.shadowOffsetY = 0;
}

function planetaConAnillos(c, x, y, tam, estilo = 'morado') {
  c.save();
  c.translate(x, y);
  c.rotate(-0.24);
  const rgbBrillo = estilo === 'morado' ? '185,85,254' : estilo === 'dorado' ? '255,190,85' : '255,120,210';
  brillo(c, 0, 0, tam * 2.5, rgbBrillo, 0.42);
  sombraSticker(c, 10);

  // Mitad trasera de los anillos con borde oscuro tipo sticker
  c.strokeStyle = '#23113b';
  c.lineWidth = tam * 0.42;
  c.beginPath();
  c.ellipse(0, 2, tam * 1.68, tam * 0.48, -0.08, Math.PI, 2 * Math.PI);
  c.stroke();

  c.strokeStyle = estilo === 'morado' ? '#e2c4ff' : estilo === 'dorado' ? '#ffe599' : '#ffc2f4';
  c.lineWidth = tam * 0.28;
  c.beginPath();
  c.ellipse(0, 2, tam * 1.68, tam * 0.48, -0.08, Math.PI, 2 * Math.PI);
  c.stroke();

  // Esfera del planeta
  const g = c.createRadialGradient(-tam * 0.35, -tam * 0.35, tam * 0.1, 0, 0, tam * 1.05);
  if (estilo === 'morado') {
    g.addColorStop(0, '#ffd6ff');
    g.addColorStop(0.42, '#b84dff');
    g.addColorStop(0.78, '#6d28d9');
    g.addColorStop(1, '#311068');
  } else if (estilo === 'dorado') {
    g.addColorStop(0, '#fff7d6');
    g.addColorStop(0.45, '#fbbf24');
    g.addColorStop(0.8, '#ea580c');
    g.addColorStop(1, '#7c2d12');
  } else {
    g.addColorStop(0, '#ffe4f3');
    g.addColorStop(0.48, '#f43f5e');
    g.addColorStop(1, '#881337');
  }
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, tam, 0, Math.PI * 2);
  c.fill();

  // Franjas atmosféricas y tormenta dentro del planeta
  limpiarSombra(c);
  c.save();
  c.beginPath();
  c.arc(0, 0, tam, 0, Math.PI * 2);
  c.clip();

  c.fillStyle = estilo === 'morado' ? 'rgba(255, 190, 255, 0.28)' : 'rgba(255, 235, 180, 0.32)';
  c.beginPath();
  c.ellipse(0, -tam * 0.28, tam * 1.15, tam * 0.18, 0, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = 'rgba(40, 15, 75, 0.25)';
  c.beginPath();
  c.ellipse(0, tam * 0.22, tam * 1.15, tam * 0.2, 0, 0, Math.PI * 2);
  c.fill();

  // Brillo esférico superior izquierdo
  c.fillStyle = 'rgba(255, 255, 255, 0.42)';
  c.beginPath();
  c.ellipse(-tam * 0.38, -tam * 0.38, tam * 0.36, tam * 0.18, -0.65, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Contorno oscuro de la esfera del planeta
  c.strokeStyle = '#23113b';
  c.lineWidth = Math.max(2, tam * 0.1);
  c.beginPath();
  c.arc(0, 0, tam, 0, Math.PI * 2);
  c.stroke();

  // Mitad frontal de los anillos (doble aro brillante con contorno oscuro)
  c.strokeStyle = '#23113b';
  c.lineWidth = tam * 0.42;
  c.beginPath();
  c.ellipse(0, 2, tam * 1.68, tam * 0.48, -0.08, 0, Math.PI);
  c.stroke();

  const ringGrad = c.createLinearGradient(-tam * 1.6, 0, tam * 1.6, 0);
  if (estilo === 'morado') {
    ringGrad.addColorStop(0, '#f5d0fe');
    ringGrad.addColorStop(0.5, '#fffbeb');
    ringGrad.addColorStop(1, '#c084fc');
  } else {
    ringGrad.addColorStop(0, '#fde68a');
    ringGrad.addColorStop(0.5, '#ffffff');
    ringGrad.addColorStop(1, '#fb923c');
  }
  c.strokeStyle = ringGrad;
  c.lineWidth = tam * 0.27;
  c.beginPath();
  c.ellipse(0, 2, tam * 1.68, tam * 0.48, -0.08, 0, Math.PI);
  c.stroke();

  // Surco interior del anillo (división de Cassini)
  c.strokeStyle = estilo === 'morado' ? '#7e22ce' : '#d97706';
  c.lineWidth = tam * 0.07;
  c.beginPath();
  c.ellipse(0, 2, tam * 1.68, tam * 0.48, -0.08, 0.08, Math.PI - 0.08);
  c.stroke();

  // Pequeña luna orbitando el planeta
  c.fillStyle = '#fef08a';
  c.strokeStyle = '#23113b';
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(tam * 1.38, -tam * 0.62, tam * 0.22, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
}

function tierra(c, x, y, tam) {
  c.save();
  c.translate(x, y);
  brillo(c, 0, 0, tam * 2.2, '56, 189, 248', 0.45);
  sombraSticker(c, 10);

  const g = c.createRadialGradient(-tam * 0.3, -tam * 0.3, tam * 0.1, 0, 0, tam * 1.05);
  g.addColorStop(0, '#a5f3fc');
  g.addColorStop(0.45, '#0284c7');
  g.addColorStop(1, '#1e3a8a');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, tam, 0, Math.PI * 2);
  c.fill();

  limpiarSombra(c);
  c.save();
  c.beginPath();
  c.arc(0, 0, tam, 0, Math.PI * 2);
  c.clip();

  // Continentes verdes vibrantes con borde costero claro
  const contGrad = c.createLinearGradient(-tam, -tam, tam, tam);
  contGrad.addColorStop(0, '#86efac');
  contGrad.addColorStop(0.5, '#22c55e');
  contGrad.addColorStop(1, '#15803d');
  c.fillStyle = contGrad;

  c.beginPath();
  c.moveTo(-tam * 0.85, -tam * 0.46);
  c.quadraticCurveTo(-tam * 0.2, -tam * 0.88, tam * 0.16, -tam * 0.48);
  c.quadraticCurveTo(-tam * 0.02, -tam * 0.12, tam * 0.22, tam * 0.2);
  c.quadraticCurveTo(-tam * 0.25, tam * 0.62, -tam * 0.64, tam * 0.14);
  c.closePath();
  c.fill();

  c.beginPath();
  c.moveTo(tam * 0.42, -tam * 0.14);
  c.quadraticCurveTo(tam * 0.98, tam * 0.08, tam * 0.85, tam * 0.74);
  c.quadraticCurveTo(tam * 0.22, tam * 0.96, tam * 0.34, tam * 0.34);
  c.closePath();
  c.fill();

  // Nubes blancas esponjosas
  c.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  c.lineWidth = tam * 0.14;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-tam * 0.76, -tam * 0.26);
  c.bezierCurveTo(-tam * 0.36, -tam * 0.44, 0, -tam * 0.08, tam * 0.36, -tam * 0.34);
  c.stroke();
  c.beginPath();
  c.moveTo(-tam * 0.26, tam * 0.7);
  c.quadraticCurveTo(tam * 0.2, tam * 0.54, tam * 0.58, tam * 0.74);
  c.stroke();

  // Brillo especular
  c.fillStyle = 'rgba(255, 255, 255, 0.38)';
  c.beginPath();
  c.ellipse(-tam * 0.38, -tam * 0.38, tam * 0.32, tam * 0.16, -0.65, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Contorno tipo sticker
  c.strokeStyle = '#172554';
  c.lineWidth = Math.max(2.2, tam * 0.1);
  c.beginPath();
  c.arc(0, 0, tam, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

function lunaCreciente(c, x, y, tam) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.18);
  brillo(c, 0, 0, tam * 2.2, '255, 220, 100', 0.42);
  sombraSticker(c, 8);

  const g = c.createLinearGradient(-tam, -tam, tam, tam);
  g.addColorStop(0, '#fef9c3');
  g.addColorStop(0.5, '#facc15');
  g.addColorStop(1, '#ea580c');
  c.fillStyle = g;
  c.strokeStyle = '#23113b';
  c.lineWidth = Math.max(2.2, tam * 0.11);
  c.lineJoin = 'round';

  c.beginPath();
  c.arc(0, 0, tam, 0.32 * Math.PI, 1.68 * Math.PI, false);
  c.arc(-tam * 0.28, 0, tam * 0.82, 1.54 * Math.PI, 0.46 * Math.PI, true);
  c.closePath();
  c.fill();
  limpiarSombra(c);
  c.stroke();

  // Cráteres con borde suave
  c.fillStyle = 'rgba(217, 119, 6, 0.42)';
  c.beginPath();
  c.arc(-tam * 0.54, -tam * 0.22, tam * 0.15, 0, Math.PI * 2);
  c.arc(-tam * 0.44, tam * 0.30, tam * 0.11, 0, Math.PI * 2);
  c.arc(-tam * 0.68, tam * 0.08, tam * 0.08, 0, Math.PI * 2);
  c.fill();

  // Estrellita colgante de la punta superior de la luna
  c.strokeStyle = '#fef08a';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(tam * 0.46, -tam * 0.82);
  c.lineTo(tam * 0.46, -tam * 0.42);
  c.stroke();
  trazarEstrella(c, tam * 0.46, -tam * 0.34, tam * 0.24, '#ffffff');
  c.restore();
}

function cohete(c, x, y, escala, rotacion = 0.28) {
  c.save();
  c.translate(x, y);
  c.rotate(rotacion);
  c.scale(escala, escala);
  brillo(c, 0, 10, 80, '255, 140, 60', 0.42);
  sombraSticker(c, 10);

  // Nubes de propulsión en la base
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#23113b';
  c.lineWidth = 2.6;
  [[-16, 48, 10], [16, 48, 10], [-9, 58, 12], [9, 58, 12]].forEach(([nx, ny, nr]) => {
    c.beginPath();
    c.arc(nx, ny, nr, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });

  // Llama propulsora triple capa
  c.fillStyle = '#f97316';
  c.beginPath();
  c.moveTo(-13, 27);
  c.quadraticCurveTo(-12, 65, 0, 82);
  c.quadraticCurveTo(12, 65, 13, 27);
  c.closePath();
  c.fill();
  c.stroke();

  limpiarSombra(c);
  c.fillStyle = '#facc15';
  c.beginPath();
  c.moveTo(-8, 27);
  c.quadraticCurveTo(-7, 56, 0, 68);
  c.quadraticCurveTo(7, 56, 8, 27);
  c.closePath();
  c.fill();

  c.fillStyle = '#fef9c3';
  c.beginPath();
  c.moveTo(-4, 27);
  c.quadraticCurveTo(-3, 44, 0, 52);
  c.quadraticCurveTo(3, 44, 4, 27);
  c.closePath();
  c.fill();

  // Aletas laterales e inferior central
  const aletaGrad = c.createLinearGradient(-32, 10, 32, 38);
  aletaGrad.addColorStop(0, '#ff2be2');
  aletaGrad.addColorStop(1, '#9333ea');
  c.fillStyle = aletaGrad;
  c.strokeStyle = '#23113b';
  c.lineWidth = 2.8;
  c.lineJoin = 'round';

  c.beginPath();
  c.moveTo(-15, 8);
  c.quadraticCurveTo(-33, 20, -32, 38);
  c.lineTo(-12, 30);
  c.closePath();
  c.fill();
  c.stroke();

  c.beginPath();
  c.moveTo(15, 8);
  c.quadraticCurveTo(33, 20, 32, 38);
  c.lineTo(12, 30);
  c.closePath();
  c.fill();
  c.stroke();

  // Tobera metálica inferior
  c.fillStyle = '#475569';
  trazarRedondeado(c, -11, 23, 22, 8, 3);
  c.fill();
  c.stroke();

  // Cuerpo del cohete con volumen 3D
  const g = c.createLinearGradient(-19, 0, 19, 0);
  g.addColorStop(0, '#e0f2fe');
  g.addColorStop(0.35, '#ffffff');
  g.addColorStop(0.75, '#dbeafe');
  g.addColorStop(1, '#93c5fd');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-15, 25);
  c.lineTo(-18, -9);
  c.quadraticCurveTo(-16, -30, 0, -48);
  c.quadraticCurveTo(16, -30, 18, -9);
  c.lineTo(15, 25);
  c.quadraticCurveTo(0, 31, -15, 25);
  c.closePath();
  c.fill();

  // Punta y franja inferior recortadas dentro del fuselaje
  c.save();
  c.clip();
  const puntaGrad = c.createLinearGradient(-14, -48, 14, -18);
  puntaGrad.addColorStop(0, '#ff578a');
  puntaGrad.addColorStop(1, '#e11d48');
  c.fillStyle = puntaGrad;
  c.beginPath();
  c.moveTo(-20, -19);
  c.quadraticCurveTo(0, -14, 20, -19);
  c.lineTo(20, -52);
  c.lineTo(-20, -52);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#b833ff';
  c.fillRect(-18, 15, 36, 7);
  c.strokeRect(-18, 15, 36, 7);
  c.restore();

  // Contorno exterior del fuselaje
  c.strokeStyle = '#23113b';
  c.lineWidth = 2.8;
  c.beginPath();
  c.moveTo(-15, 25);
  c.lineTo(-18, -9);
  c.quadraticCurveTo(-16, -30, 0, -48);
  c.quadraticCurveTo(16, -30, 18, -9);
  c.lineTo(15, 25);
  c.quadraticCurveTo(0, 31, -15, 25);
  c.closePath();
  c.stroke();

  // Aleta central frontal
  c.fillStyle = '#ff2be2';
  trazarRedondeado(c, -3, 12, 6, 22, 3);
  c.fill();
  c.stroke();

  // Ventana escotilla con marco dorado y cristal brillante
  c.fillStyle = '#facc15';
  c.beginPath();
  c.arc(0, -4, 11.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  const vid = c.createLinearGradient(-8, -12, 8, 4);
  vid.addColorStop(0, '#a5f3fc');
  vid.addColorStop(0.5, '#0284c7');
  vid.addColorStop(1, '#1e1b4b');
  c.fillStyle = vid;
  c.beginPath();
  c.arc(0, -4, 8, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(-3, -7, 2.8, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function astronauta(c, x, y, escala, inclinacion = -0.14) {
  c.save();
  c.translate(x, y);
  c.rotate(inclinacion);
  c.scale(escala, escala);
  brillo(c, 0, 0, 86, '168, 85, 255', 0.42);
  sombraSticker(c, 10);
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // Mochila espacial
  c.fillStyle = '#93c5fd';
  c.strokeStyle = '#23113b';
  c.lineWidth = 3;
  trazarRedondeado(c, -31, -12, 62, 44, 10);
  c.fill();
  c.stroke();

  // Brazos y piernas con contorno oscuro
  limpiarSombra(c);
  c.strokeStyle = '#23113b';
  c.lineWidth = 19;
  c.beginPath();
  c.moveTo(-20, 6);
  c.lineTo(-36, 18);
  c.lineTo(-27, 31);
  c.moveTo(20, 6);
  c.lineTo(36, -12);
  c.lineTo(44, -22);
  c.moveTo(-12, 31);
  c.lineTo(-15, 53);
  c.moveTo(12, 31);
  c.lineTo(19, 53);
  c.stroke();

  c.strokeStyle = '#ffffff';
  c.lineWidth = 13.5;
  c.beginPath();
  c.moveTo(-20, 6);
  c.lineTo(-36, 18);
  c.lineTo(-27, 31);
  c.moveTo(20, 6);
  c.lineTo(36, -12);
  c.lineTo(44, -22);
  c.moveTo(-12, 31);
  c.lineTo(-15, 53);
  c.moveTo(12, 31);
  c.lineTo(19, 53);
  c.stroke();

  // Guantes y botas moradas
  c.fillStyle = '#b833ff';
  c.strokeStyle = '#23113b';
  c.lineWidth = 2.6;
  [[-27, 31], [44, -22]].forEach(([gx, gy]) => {
    c.beginPath();
    c.arc(gx, gy, 7, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
  trazarRedondeado(c, -24, 49, 17, 9, 4);
  c.fill();
  c.stroke();
  trazarRedondeado(c, 10, 49, 17, 9, 4);
  c.fill();
  c.stroke();

  // Torso del traje
  c.fillStyle = '#ffffff';
  trazarRedondeado(c, -25, -13, 50, 50, 17);
  c.fill();
  c.stroke();

  // Cinturón y panel de control en el pecho
  c.fillStyle = '#38bdf8';
  c.fillRect(-23, 24, 46, 6);
  c.strokeRect(-23, 24, 46, 6);

  c.fillStyle = '#6d28d9';
  trazarRedondeado(c, -12, 2, 24, 17, 5);
  c.fill();
  c.stroke();
  c.fillStyle = '#67e8f9';
  c.fillRect(-7, 7, 8, 4);
  c.fillStyle = '#facc15';
  c.fillRect(4, 7, 4, 4);

  // Casco
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(0, -34, 34, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Orejeras del casco
  c.fillStyle = '#facc15';
  trazarRedondeado(c, -38, -42, 6, 16, 3);
  c.fill();
  c.stroke();
  trazarRedondeado(c, 32, -42, 6, 16, 3);
  c.fill();
  c.stroke();

  // Visor reflectante profundo
  const visor = c.createLinearGradient(-24, -55, 25, -15);
  visor.addColorStop(0, '#38bdf8');
  visor.addColorStop(0.42, '#1d4ed8');
  visor.addColorStop(1, '#1e1040');
  c.fillStyle = visor;
  c.beginPath();
  c.ellipse(0, -34, 27, 23, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Reflejo brillante en el visor
  c.strokeStyle = '#ffffff';
  c.lineWidth = 3.2;
  c.beginPath();
  c.arc(-4, -39, 15, Math.PI * 1.12, Math.PI * 1.62);
  c.stroke();
  trazarEstrella(c, 14, -39, 5, '#fef08a');
  c.restore();
}

function satelite(c, x, y, escala) {
  c.save();
  c.translate(x, y);
  c.rotate(0.32);
  c.scale(escala, escala);
  brillo(c, 0, 0, 72, '56, 189, 248', 0.42);
  sombraSticker(c, 9);

  c.strokeStyle = '#23113b';
  c.lineWidth = 2.8;
  c.lineJoin = 'round';

  // Brazos conectores
  c.beginPath();
  c.moveTo(-28, 0);
  c.lineTo(28, 0);
  c.stroke();

  // Paneles solares con degradado azul zafiro y borde oscuro
  const solGrad = c.createLinearGradient(0, -15, 0, 15);
  solGrad.addColorStop(0, '#38bdf8');
  solGrad.addColorStop(0.5, '#2563eb');
  solGrad.addColorStop(1, '#1e3a8a');
  c.fillStyle = solGrad;
  trazarRedondeado(c, -66, -14, 42, 28, 4);
  c.fill();
  c.stroke();
  trazarRedondeado(c, 24, -14, 42, 28, 4);
  c.fill();
  c.stroke();

  // Rejilla solar luminosa
  limpiarSombra(c);
  c.strokeStyle = 'rgba(186, 230, 253, 0.75)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-52, -14);
  c.lineTo(-52, 14);
  c.moveTo(-38, -14);
  c.lineTo(-38, 14);
  c.moveTo(-66, 0);
  c.lineTo(-24, 0);
  c.moveTo(38, -14);
  c.lineTo(38, 14);
  c.moveTo(52, -14);
  c.lineTo(52, 14);
  c.moveTo(24, 0);
  c.lineTo(66, 0);
  c.stroke();

  // Cápsula central dorada
  c.strokeStyle = '#23113b';
  c.lineWidth = 2.8;
  const g = c.createLinearGradient(-16, -20, 16, 20);
  g.addColorStop(0, '#fef08a');
  g.addColorStop(0.5, '#facc15');
  g.addColorStop(1, '#d97706');
  c.fillStyle = g;
  trazarRedondeado(c, -16, -20, 32, 40, 7);
  c.fill();
  c.stroke();

  // Franja metálica y lente del satélite
  c.fillStyle = '#e2e8f0';
  c.fillRect(-15, -6, 30, 12);
  c.strokeRect(-15, -6, 30, 12);

  c.fillStyle = '#ff2be2';
  c.beginPath();
  c.arc(0, 0, 4.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Antena parabólica inferior y ondas de transmisión
  c.fillStyle = '#f8fafc';
  c.beginPath();
  c.arc(0, 24, 12, 0, Math.PI, true);
  c.closePath();
  c.fill();
  c.stroke();

  c.strokeStyle = '#67e8f9';
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 24);
  c.lineTo(0, 33);
  c.stroke();
  c.beginPath();
  c.arc(0, 37, 8, 0.22 * Math.PI, 0.78 * Math.PI);
  c.stroke();
  c.beginPath();
  c.arc(0, 40, 15, 0.22 * Math.PI, 0.78 * Math.PI);
  c.stroke();
  c.restore();
}

// Platillo volador (OVNI) con marcianito saludando dentro de la cúpula
function ovni(c, x, y, escala) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.1);
  c.scale(escala, escala);
  brillo(c, 0, 0, 82, '134, 239, 172', 0.4);
  sombraSticker(c, 9);

  // Haz de luz abductor colorido
  const haz = c.createLinearGradient(0, 8, 0, 66);
  haz.addColorStop(0, 'rgba(74, 222, 128, 0.65)');
  haz.addColorStop(0.5, 'rgba(56, 189, 248, 0.35)');
  haz.addColorStop(1, 'rgba(56, 189, 248, 0)');
  c.fillStyle = haz;
  c.beginPath();
  c.moveTo(-18, 10);
  c.lineTo(-40, 66);
  c.lineTo(40, 66);
  c.lineTo(18, 10);
  c.closePath();
  c.fill();

  // Cúpula cristalina trasera
  const domo = c.createRadialGradient(-8, -20, 3, 0, -10, 28);
  domo.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
  domo.addColorStop(0.6, 'rgba(56, 189, 248, 0.82)');
  domo.addColorStop(1, 'rgba(2, 132, 199, 0.9)');
  c.fillStyle = domo;
  c.strokeStyle = '#23113b';
  c.lineWidth = 2.8;
  c.beginPath();
  c.arc(0, -3, 25, Math.PI, 0, false);
  c.closePath();
  c.fill();
  limpiarSombra(c);

  // Marcianito simpático dentro de la cabina
  c.save();
  c.beginPath();
  c.arc(0, -3, 24, Math.PI, 0, false);
  c.clip();

  // Antenitas del marciano
  c.strokeStyle = '#15803d';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-5, -18);
  c.lineTo(-9, -25);
  c.moveTo(5, -18);
  c.lineTo(9, -25);
  c.stroke();
  c.fillStyle = '#4ade80';
  c.beginPath();
  c.arc(-9, -25, 2.5, 0, Math.PI * 2);
  c.arc(9, -25, 2.5, 0, Math.PI * 2);
  c.fill();

  // Cabeza y cuerpo verde brillante
  c.fillStyle = '#4ade80';
  c.strokeStyle = '#14532d';
  c.lineWidth = 1.8;
  c.beginPath();
  c.ellipse(0, -13, 11, 9.5, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Ojos grandes negros con brillo
  c.fillStyle = '#0f172a';
  c.beginPath();
  c.ellipse(-4.2, -13.5, 2.6, 3.4, -0.15, 0, Math.PI * 2);
  c.ellipse(4.2, -13.5, 2.6, 3.4, 0.15, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(-4.8, -14.8, 1.1, 0, Math.PI * 2);
  c.arc(3.6, -14.8, 1.1, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Contorno y brillo del domo
  c.strokeStyle = '#23113b';
  c.lineWidth = 2.8;
  c.beginPath();
  c.arc(0, -3, 25, Math.PI, 0, false);
  c.closePath();
  c.stroke();

  c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, -3, 20, Math.PI * 1.12, Math.PI * 1.45);
  c.stroke();

  // Platillo metálico principal con borde oscuro
  const platillo = c.createLinearGradient(-48, -6, 48, 12);
  platillo.addColorStop(0, '#c084fc');
  platillo.addColorStop(0.5, '#f8fafc');
  platillo.addColorStop(1, '#7c3aed');
  c.fillStyle = platillo;
  c.strokeStyle = '#23113b';
  c.lineWidth = 2.8;
  c.beginPath();
  c.ellipse(0, 3, 48, 15, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Luces de neón alrededor del platillo
  [-30, -15, 0, 15, 30].forEach((lx, idx) => {
    c.fillStyle = idx % 2 === 0 ? '#ff2be2' : '#facc15';
    c.beginPath();
    c.arc(lx, 4, 4.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
  c.restore();
}

// Perrito / Mascota astronauta en casco burbuja (ideal para Familia y Explorador)
function mascotaEspacial(c, x, y, escala, inclinacion = 0.08) {
  c.save();
  c.translate(x, y);
  c.rotate(inclinacion);
  c.scale(escala, escala);
  brillo(c, 0, 0, 72, '250, 204, 21', 0.38);
  sombraSticker(c, 9);

  c.strokeStyle = '#23113b';
  c.lineWidth = 2.8;
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // Trajecito espacial blanco y collar rojo
  c.fillStyle = '#ffffff';
  trazarRedondeado(c, -18, 8, 36, 30, 12);
  c.fill();
  c.stroke();

  // Patitas saludando
  c.beginPath();
  c.arc(-20, 18, 7, 0, Math.PI * 2);
  c.arc(20, 12, 7, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = '#ef4444';
  trazarRedondeado(c, -19, 6, 38, 8, 4);
  c.fill();
  c.stroke();

  // Medallita dorada de estrella en el collar
  c.fillStyle = '#facc15';
  c.beginPath();
  c.arc(0, 15, 6, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Casco burbuja transparente con orejitas de perrito adentro
  limpiarSombra(c);
  const cascoBg = c.createRadialGradient(-8, -20, 3, 0, -14, 28);
  cascoBg.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
  cascoBg.addColorStop(1, 'rgba(56, 189, 248, 0.75)');
  c.fillStyle = cascoBg;
  c.beginPath();
  c.arc(0, -14, 27, 0, Math.PI * 2);
  c.fill();

  // Orejitas caídas cafés
  c.fillStyle = '#b45309';
  c.beginPath();
  c.ellipse(-16, -14, 6, 12, 0.3, 0, Math.PI * 2);
  c.ellipse(16, -14, 6, 12, -0.3, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Carita dorada del perrito
  c.fillStyle = '#fbbf24';
  c.beginPath();
  c.arc(0, -13, 16, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  //Manchita blanca y hocico
  c.fillStyle = '#fef3c7';
  c.beginPath();
  c.ellipse(0, -9, 9, 7, 0, 0, Math.PI * 2);
  c.fill();

  // Ojos brillantes y nariz
  c.fillStyle = '#1e1b4b';
  c.beginPath();
  c.arc(-6, -16, 2.8, 0, Math.PI * 2);
  c.arc(6, -16, 2.8, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(-6.8, -17, 1, 0, Math.PI * 2);
  c.arc(5.2, -17, 1, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#1e1b4b';
  c.beginPath();
  c.ellipse(0, -11, 3.6, 2.5, 0, 0, Math.PI * 2);
  c.fill();

  // Lengüita feliz
  c.fillStyle = '#fb7185';
  c.beginPath();
  c.arc(0, -6.5, 3.2, 0, Math.PI, false);
  c.fill();

  // Borde exterior y reflejo de la burbuja del casco
  c.strokeStyle = '#23113b';
  c.lineWidth = 2.8;
  c.beginPath();
  c.arc(0, -14, 27, 0, Math.PI * 2);
  c.stroke();

  c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  c.lineWidth = 2.8;
  c.beginPath();
  c.arc(0, -14, 22, Math.PI * 1.1, Math.PI * 1.48);
  c.stroke();
  c.restore();
}

function galaxiaEspiral(c, x, y, radio) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.35);
  brillo(c, 0, 0, radio * 1.6, '255, 43, 226', 0.42);
  brillo(c, 0, 0, radio * 0.9, '140, 245, 255', 0.45);

  for (let brazo = 0; brazo < 2; brazo++) {
    c.save();
    c.rotate(brazo * Math.PI);
    c.strokeStyle = brazo === 0 ? 'rgba(255, 140, 245, 0.72)' : 'rgba(140, 245, 255, 0.72)';
    c.lineWidth = radio * 0.14;
    c.lineCap = 'round';
    c.beginPath();
    for (let t = 0.2; t < 3.4; t += 0.15) {
      const r = (t / 3.4) * radio;
      const px = Math.cos(t * 1.7) * r;
      const py = Math.sin(t * 1.7) * r * 0.55;
      if (t === 0.2) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();
    c.restore();
  }

  c.fillStyle = '#ffffff';
  c.beginPath();
  c.ellipse(0, 0, radio * 0.28, radio * 0.16, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function cometa(c, x, y, escala, rotacion = -0.45) {
  c.save();
  c.translate(x, y);
  c.rotate(rotacion);
  c.scale(escala, escala);
  sombraSticker(c, 8);

  // Estela multicolor luminosa
  const g = c.createLinearGradient(-110, 0, 14, 0);
  g.addColorStop(0, 'rgba(56, 189, 248, 0)');
  g.addColorStop(0.45, 'rgba(232, 121, 249, 0.55)');
  g.addColorStop(0.8, 'rgba(103, 232, 249, 0.85)');
  g.addColorStop(1, '#fef08a');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-108, -22);
  c.quadraticCurveTo(-24, -6, 8, -11);
  c.lineTo(8, 11);
  c.quadraticCurveTo(-28, 8, -108, 22);
  c.closePath();
  c.fill();

  limpiarSombra(c);
  brillo(c, 14, 0, 42, '250, 204, 21', 0.5);

  // Estrella brillante en la cabeza del cometa con borde oscuro tipo sticker
  c.fillStyle = '#fde047';
  c.strokeStyle = '#23113b';
  c.lineWidth = 2.6;
  c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const a2 = a1 + Math.PI / 5;
    if (i === 0) c.moveTo(14 + Math.cos(a1) * 21, Math.sin(a1) * 21);
    else c.lineTo(14 + Math.cos(a1) * 21, Math.sin(a1) * 21);
    c.lineTo(14 + Math.cos(a2) * 9.5, Math.sin(a2) * 9.5);
  }
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(11, -4, 3.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function constelacion(c, puntos, color = 'rgba(180, 235, 255, 0.65)') {
  if (puntos.length < 2) return;
  c.save();
  c.strokeStyle = color;
  c.lineWidth = 1.4;
  c.setLineDash([4, 4]);
  c.beginPath();
  puntos.forEach(([px, py], i) => {
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  });
  c.stroke();
  c.setLineDash([]);
  puntos.forEach(([px, py], i) => {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(px, py, i % 2 === 0 ? 3.2 : 2.3, 0, Math.PI * 2);
    c.fill();
  });
  c.restore();
}

// =========================================================
// MARCOS Y COMPOSICIÓN DE LOS 3 ESTILOS
// =========================================================

function bordeEspacial(c, w, h, color, acento, estilo = 'explorador') {
  const inset = 12;
  const r = 24;
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  const anchoMarco = x1 - x0;
  const altoMarco = y1 - y0;

  c.save();

  // 1. Marco exterior degradado con resplandor suave (Cosmos Azul Eléctrico)
  const colNeon = '#38bdf8';
  const colPrim = '#2563eb';
  const colLuz = '#a5f3fc';
  const gradMarco = c.createLinearGradient(x0, y0, x1, y1);
  if (estilo === 'galaxia') {
    gradMarco.addColorStop(0, colNeon);
    gradMarco.addColorStop(0.35, colPrim);
    gradMarco.addColorStop(0.7, colLuz);
    gradMarco.addColorStop(1, colNeon);
  } else {
    gradMarco.addColorStop(0, colLuz);
    gradMarco.addColorStop(0.5, colPrim);
    gradMarco.addColorStop(1, colLuz);
  }

  c.shadowColor = estilo === 'galaxia'
    ? 'rgba(56, 189, 248, 0.55)'
    : 'rgba(165, 243, 252, 0.5)';
  c.shadowBlur = 10;
  c.strokeStyle = gradMarco;
  c.globalAlpha = 0.78;
  c.lineWidth = 2.2;
  trazarRedondeado(c, x0, y0, anchoMarco, altoMarco, r);
  c.stroke();

  // 2. Línea interior fina paralela para dar acabado de cápsula espacial / portal
  c.shadowBlur = 0;
  c.globalAlpha = 0.32;
  c.strokeStyle = '#ffffff';
  c.lineWidth = 1;
  trazarRedondeado(c, x0 + 4, y0 + 4, anchoMarco - 8, altoMarco - 8, r - 3);
  c.stroke();

  // 3. Esquinas curvas continuas que abrazan perfectamente el radio del marco
  c.globalAlpha = 1;
  c.strokeStyle = estilo === 'galaxia' ? '#ff7af0' : '#8cf5ff';
  c.shadowColor = acento || color;
  c.shadowBlur = 8;
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.lineJoin = 'round';

  const brazo = limitar(Math.min(w, h) * 0.085, 24, 42);

  // Superior izquierda
  c.beginPath();
  c.moveTo(x0, y0 + r + brazo);
  c.lineTo(x0, y0 + r);
  c.arcTo(x0, y0, x0 + r, y0, r);
  c.lineTo(x0 + r + brazo, y0);
  c.stroke();

  // Superior derecha
  c.beginPath();
  c.moveTo(x1 - r - brazo, y0);
  c.lineTo(x1 - r, y0);
  c.arcTo(x1, y0, x1, y0 + r, r);
  c.lineTo(x1, y0 + r + brazo);
  c.stroke();

  // Inferior izquierda
  c.beginPath();
  c.moveTo(x0, y1 - r - brazo);
  c.lineTo(x0, y1 - r);
  c.arcTo(x0, y1, x0 + r, y1, r);
  c.lineTo(x0 + r + brazo, y1);
  c.stroke();

  // Inferior derecha
  c.beginPath();
  c.moveTo(x1 - r - brazo, y1);
  c.lineTo(x1 - r, y1);
  c.arcTo(x1, y1, x1, y1 - r, r);
  c.lineTo(x1, y1 - r - brazo);
  c.stroke();

  // 4. Detalles estelares en las 4 esquinas y marcas de telemetría laterales
  c.shadowBlur = 0;
  const colorDetalle = estilo === 'galaxia' ? '#fde047' : '#ffffff';
  [
    [x0 + 11, y0 + 11],
    [x1 - 11, y0 + 11],
    [x0 + 11, y1 - 11],
    [x1 - 11, y1 - 11]
  ].forEach(([cx, cy]) => {
    trazarEstrella(c, cx, cy, 4.2, colorDetalle);
  });

  // Pequeños nodos luminosos al final de cada curva de esquina
  c.fillStyle = '#ffffff';
  [
    [x0 + r + brazo, y0],
    [x1 - r - brazo, y0],
    [x0 + r + brazo, y1],
    [x1 - r - brazo, y1]
  ].forEach(([px, py]) => {
    c.beginPath();
    c.arc(px, py, 2.4, 0, Math.PI * 2);
    c.fill();
  });

  c.restore();
}

function arcoFamiliarAbierto(c, w, h) {
  // Diseño SIN cuadro cerrado para el modo Familia:
  // Solo destellos y arcos abiertos arriba y abajo para dar toda la amplitud horizontal a la familia
  c.save();
  brillo(c, w * 0.14, h * 0.12, w * 0.28, '56, 189, 248', 0.25);
  brillo(c, w * 0.86, h * 0.12, w * 0.28, '250, 204, 21', 0.22);
  brillo(c, w * 0.14, h * 0.82, w * 0.3, '37, 99, 235', 0.25);
  brillo(c, w * 0.86, h * 0.82, w * 0.3, '56, 189, 248', 0.25);

  // Constelación curva superior que conecta de lado a lado sin encerrar a las personas
  constelacion(
    c,
    [
      [w * 0.22, h * 0.065],
      [w * 0.36, h * 0.042],
      [w * 0.5, h * 0.035],
      [w * 0.64, h * 0.042],
      [w * 0.78, h * 0.065]
    ],
    'rgba(158, 255, 217, 0.55)'
  );
  c.restore();
}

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
    c.strokeStyle = '#2e1a47';
    c.lineWidth = 2.2;
    [[14, -22], [22, -16], [10, -14]].forEach(([gx, gy]) => {
      c.beginPath();
      c.moveTo(14, 4);
      c.lineTo(gx, gy);
      c.stroke();
    });
    c.beginPath();
    c.moveTo(14, 4);
    c.quadraticCurveTo(18, 16, 8, 22);
    c.stroke();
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
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#2e1a47';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(-2, 16);
    c.lineTo(14, 4);
    c.lineTo(18, 10);
    c.lineTo(2, 24);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.ellipse(-26, 22, 10, 6, -0.45, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    trazarRedondeado(c, -23, 30, 11, 20, 5);
    c.fill();
    c.stroke();
    trazarRedondeado(c, -9, 32, 11, 20, 5);
    c.fill();
    c.stroke();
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

function titulosFoto(c, w, h, datos) {
  const esHorizontal = w > h;

  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(7, 18, 38, 0.78)';
  c.shadowColor = sinFiltroColor
    ? 'rgba(0, 0, 0, 0.65)'
    : 'rgba(37, 99, 235, 0.55)';
  c.shadowBlur = sinFiltroColor ? 8 : 14;

  if (esHorizontal) {
    // En horizontal se reduce y se coloca en una sola línea superior para no tapar el rostro
    const fuente = Math.round(limitar(h * 0.068, 20, 26));
    const posY = limitar(h * 0.08, 24, 34);
    c.font = `400 ${fuente}px "Jersey 10", sans-serif`;
    c.lineWidth = 4;
    const texto = datos.titulo.join(' ');
    c.strokeText(texto, w * 0.5, posY);
    c.fillStyle = '#ffffff';
    c.fillText(texto, w * 0.5, posY);
  } else {
    const zona = limitar(w / 390, 0.82, 1.25);
    const fuente = Math.round(limitar(40 * zona, 32, 50));
    const y = limitar(h * 0.135, 86, 134);
    c.font = `400 ${fuente}px "Jersey 10", sans-serif`;
    c.lineWidth = 5;
    datos.titulo.forEach((linea, i) => {
      const posY = y + i * (fuente * 0.88);
      c.strokeText(linea, w * 0.5, posY);
      c.fillStyle = '#ffffff';
      c.fillText(linea, w * 0.5, posY);
    });
  }
  c.restore();
}

function decoraciones(c, w, h, tiempo, permitirImg = true) {
  const datos = disenos[marcoActual] || disenos.explorador;
  const esHorizontal = w > h;
  // Escala amplia en horizontal para que los dibujos 2D se vean grandes y definidos
  const esc = esHorizontal
    ? limitar(h / 410, 0.85, 1.12)
    : limitar(w / 390, 0.78, 1.10);

  // Estrellas centelleantes en las orillas
  estrellas.forEach((estrella, indice) => {
    const x = estrella.x * w;
    const y = estrella.y * h;
    const margenX = marcoActual === 'familia' ? 0.14 : 0.20;
    const margenYSup = esHorizontal ? 0.14 : 0.21;
    const margenYInf = esHorizontal ? 0.84 : 0.78;
    if (x > w * margenX && x < w * (1 - margenX) && y > h * margenYSup && y < h * margenYInf) return;
    if (marcoActual === 'familia' && y > h * margenYSup && y < h * (esHorizontal ? 0.80 : 0.72)) return;

    const op = 0.38 + 0.42 * (1 + Math.sin(tiempo * 0.0025 + estrella.fase)) * 0.5;
    c.fillStyle = `rgba(228, 248, 255, ${op})`;
    c.beginPath();
    c.arc(x, y, estrella.r * (esHorizontal ? 0.95 : 1), 0, Math.PI * 2);
    c.fill();
    if (indice % 7 === 0) trazarEstrella(c, x, y, 4.5 * esc, datos.color);
  });

  if (marcoActual === 'explorador') {
    bordeEspacial(c, w, h, datos.color, datos.acento);
    constelacion(
      c,
      [
        [w * 0.09, h * 0.20],
        [w * 0.15, h * 0.16],
        [w * 0.20, h * 0.20]
      ],
      'rgba(140, 245, 255, 0.65)'
    );
    satelite(c, w * (esHorizontal ? 0.10 : 0.13), h * 0.26, 0.68 * esc);
    planetaConAnillos(c, w * (esHorizontal ? 0.90 : 0.87), h * 0.26, 26 * esc, 'morado');
    cometa(c, w * (esHorizontal ? 0.81 : 0.79), h * 0.08, 0.48 * esc, -0.25);

    // Dibujos laterales a media altura
    ovni(c, w * (esHorizontal ? 0.09 : 0.11), h * 0.45, 0.56 * esc);
    lunaCreciente(c, w * (esHorizontal ? 0.91 : 0.89), h * 0.45, 20 * esc);

    // Dibujos inferiores colocados arriba de la zona de los botones para que no se tapen
    cohete(c, w * (esHorizontal ? 0.09 : 0.12), h * 0.64, 0.72 * esc, 0.26);
    dibujarAstronautaGlobos(c, w * (esHorizontal ? 0.89 : 0.86), h * 0.63, 110 * esc, -0.04, permitirImg);

    trazarEstrella(c, w * 0.14, h * 0.36, 9 * esc, '#fef08a');
    trazarEstrella(c, w * 0.84, h * 0.16, 10 * esc, '#8cf5ff');
  } else {
    // MODO FAMILIA: Sin cuadro cerrado y con todas las figuras arriba de los botones
    arcoFamiliarAbierto(c, w, h);

    // Esquinas superiores panorámicas (Tierra, OVNI con marcianito, Luna creciente y Estrella fugaz)
    tierra(c, w * (esHorizontal ? 0.09 : 0.12), h * 0.24, 26 * esc);
    ovni(c, w * (esHorizontal ? 0.22 : 0.25), h * 0.13, 0.50 * esc);
    lunaCreciente(c, w * (esHorizontal ? 0.91 : 0.89), h * 0.23, 24 * esc);
    cometa(c, w * 0.79, h * 0.08, 0.54 * esc, -0.25);

    // Laterales medios (Saturno dorado a la izquierda y Perrito astronauta a la derecha, libres de botones)
    planetaConAnillos(c, w * (esHorizontal ? 0.09 : 0.11), h * 0.45, 20 * esc, 'dorado');
    mascotaEspacial(c, w * (esHorizontal ? 0.91 : 0.89), h * 0.45, 0.58 * esc, -0.06);

    // Laterales inferiores colocados arriba de los botones Explorador y Familia
    cohete(c, w * (esHorizontal ? 0.09 : 0.11), h * 0.64, 0.68 * esc, 0.22);
    astronauta(c, w * (esHorizontal ? 0.91 : 0.89), h * 0.64, 0.66 * esc, -0.12);

    trazarEstrella(c, w * 0.20, h * 0.23, 9 * esc, '#fef08a');
    trazarEstrella(c, w * 0.78, h * 0.16, 9 * esc, '#9effd9');
    trazarEstrella(c, w * 0.15, h * 0.55, 8 * esc, '#ffbe55');
    trazarEstrella(c, w * 0.85, h * 0.55, 8 * esc, '#8cf5ff');
  }

  titulosFoto(c, w, h, datos);
}

function fondoDemostracion(c, w, h, tiempo) {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#071226');
  g.addColorStop(0.54, '#172e59');
  g.addColorStop(1, '#0f1f3d');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  brillo(c, w * 0.88, h * 0.25, w * 0.62, '37, 99, 235', 0.34);
  brillo(c, w * 0.14, h * 0.78, w * 0.64, '165, 243, 252', 0.3);

  estrellas.forEach((estrella) => {
    const op = 0.25 + 0.35 * (1 + Math.sin(tiempo * 0.002 + estrella.fase)) * 0.5;
    c.fillStyle = `rgba(203, 213, 225, ${op})`;
    c.beginPath();
    c.arc(estrella.x * w, estrella.y * h, estrella.r, 0, Math.PI * 2);
    c.fill();
  });
}

function degradadosLegibilidad(c, w, h) {
  if (sinFiltroColor) return;
  const superior = c.createLinearGradient(0, 0, 0, h * 0.26);
  superior.addColorStop(0, 'rgba(5, 8, 26, 0.66)');
  superior.addColorStop(1, 'rgba(5, 8, 26, 0)');
  c.fillStyle = superior;
  c.fillRect(0, 0, w, h * 0.26);

  const inferior = c.createLinearGradient(0, h * 0.74, 0, h);
  inferior.addColorStop(0, 'rgba(5, 8, 26, 0)');
  inferior.addColorStop(1, 'rgba(5, 8, 26, 0.66)');
  c.fillStyle = inferior;
  c.fillRect(0, h * 0.74, w, h * 0.26);
}

function redimensionar() {
  ancho = app.clientWidth || window.innerWidth;
  alto = app.clientHeight || window.innerHeight;
  pixelRatio = limitar(Math.min(window.devicePixelRatio || 1, Math.sqrt(1700000 / (ancho * alto))), 1, 2);
  lienzo.width = Math.round(ancho * pixelRatio);
  lienzo.height = Math.round(alto * pixelRatio);
}

function dibujarCamara(c, w, h) {
  if (!(camaraLista && video.readyState >= 2 && video.videoWidth && video.videoHeight)) return false;
  const vw = video.videoWidth, vh = video.videoHeight;
  const escala = Math.max(w / vw, h / vh);
  const dw = vw * escala, dh = vh * escala;
  const dx = (w - dw) / 2, dy = (h - dh) / 2;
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

  decoraciones(c, w, h, tiempo, permitirImg);
}

function bucle(tiempo) {
  if (!bucleActivo) return;
  if (tiempo - ultimoCuadro >= 32) {
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    dibujarComposicion(ctx, ancho, alto, tiempo, true);
    ultimoCuadro = tiempo;
  }
  requestAnimationFrame(bucle);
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

  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('La cámara requiere HTTPS o localhost.');
    }
    try {
      flujoCamara = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: camaraActual }, width: { ideal: 1920 }, height: { ideal: 1080 } }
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
    mostrarAviso('Modo demostración espacial activo.');
  } finally {
    botonInicio.disabled = false;
    botonCambiar.disabled = false;
    cambiandoCamara = false;
    botonInicio.innerHTML = `${iconoCamaraBtn}<span>Activar camara</span>`;
  }
}

function actualizarMarco(nombre) {
  if (!disenos[nombre]) return;
  marcoActual = nombre;
  document.querySelectorAll('[data-marco]').forEach(boton => {
    const seleccionado = boton.dataset.marco === nombre;
    boton.classList.toggle('activo', seleccionado);
    boton.setAttribute('aria-pressed', String(seleccionado));
  });
}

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
  const aumento = limitar(Math.min(2.6, Math.sqrt(4000000 / (wSeguro * hSeguro))), 1, 2.6);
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
    if (btnFiltro) btnFiltro.hidden = true;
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
  if (btnFiltro) btnFiltro.hidden = false;
}

function descargarFoto() {
  if (!fotoBlob || !fotoUrl) return;
  const link = document.createElement('a');
  link.href = fotoUrl;
  link.download = `mi-foto-planetario-tuxtla-${new Date().toISOString().slice(0, 10)}.png`;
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
    const archivo = new File([fotoBlob], 'foto-espacial-planetario-tuxtla.png', { type: 'image/png' });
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
  botonCompartir?.setAttribute('aria-expanded', 'true');
}

function cerrarPanelCompartir() {
  if (!panelCompartir) return;
  panelCompartir.hidden = true;
  botonCompartir?.setAttribute('aria-expanded', 'false');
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
  await encenderCamara();
});

function alternarFiltroColor() {
  sinFiltroColor = !sinFiltroColor;
  if (btnFiltro) {
    btnFiltro.setAttribute('aria-pressed', String(sinFiltroColor));
    btnFiltro.textContent = sinFiltroColor ? '✨ Con filtro' : '✨ Quitar filtro';
  }
  mostrarAviso(sinFiltroColor ? 'Filtro de color desactivado.' : 'Filtro de color activado.');
}

btnFiltro?.addEventListener('click', alternarFiltroColor);
lienzo.addEventListener('pointerdown', () => {
  if (!bienvenida.hidden || !resultado.hidden) return;
  alternarFiltroColor();
});

botonDisparo.addEventListener('click', capturarFoto);
botonRepetir.addEventListener('click', repetirFoto);
botonGuardar?.addEventListener('click', descargarFoto);
document.querySelectorAll('[data-marco]').forEach(boton => {
  boton.addEventListener('click', () => actualizarMarco(boton.dataset.marco));
});
window.addEventListener('resize', redimensionar);
window.addEventListener('orientationchange', () => setTimeout(redimensionar, 160));
window.addEventListener('pagehide', () => {
  detenerCamara();
  liberarFotoAnterior();
});

redimensionar();
requestAnimationFrame(bucle);
