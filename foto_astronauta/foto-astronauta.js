/*
  FOTO ASTRONAUTA (AR DETECCIÓN FACIAL) — Planetario Tuxtla
  - Detección automática para 1 o varios rostros sin marcos ni selectores que tapen la toma.
  - Casco espacial blanco 3D realista con antena lateral, borde dorado y visor 100% transparente
    sin filtros de color sobre el rostro.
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
const redNativo = $('#red-nativo');
const redWhatsapp = $('#red-whatsapp');
const redFacebook = $('#red-facebook');
const redX = $('#red-x');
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

// Casco espacial 3D blanco con visor transparente (usa respaldo embebido en file:// para permitir exportar la foto)
const imgCascoAstronauta = new Image();
const imgCascoSeguro = new Image();
const esProtocoloArchivo = window.location.protocol === 'file:';
if (window.CASCO_ASTRONAUTA_DATA_URL) {
  imgCascoSeguro.src = window.CASCO_ASTRONAUTA_DATA_URL;
}
imgCascoAstronauta.src = (esProtocoloArchivo && window.CASCO_ASTRONAUTA_DATA_URL)
  ? window.CASCO_ASTRONAUTA_DATA_URL
  : 'img/casco-astronauta.png';

// Métricas calibradas de la abertura del visor dentro de img/casco-astronauta.png
// para alinear el rostro proporcionalmente al centro del visor y que el casco luzca natural sobre la cabeza
const CASCO_METRICAS = {
  escalaX: 3.24,
  escalaY: 3.60,
  desplazamientoY: -0.05,
  visorCx: 0.5201,
  visorCy: 0.4929,
  visorRx: 0.3459,
  visorRy: 0.2538
};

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

// =========================================================
// CASCO DE ASTRONAUTA 3D REALISTA (IMAGEN CON VISOR TRANSPARENTE)
// =========================================================

function obtenerImagenCasco(permitirImg = true) {
  if (permitirImg && imgCascoAstronauta.complete && imgCascoAstronauta.naturalWidth > 0) {
    return imgCascoAstronauta;
  }
  if (imgCascoSeguro.complete && imgCascoSeguro.naturalWidth > 0) {
    return imgCascoSeguro;
  }
  return null;
}

function dibujarCascoAstronauta(c, cx, cy, radioCara, angulo = 0, mostrarFondoDemo = false, permitirImg = true) {
  const tamX = radioCara * CASCO_METRICAS.escalaX;
  const tamY = radioCara * CASCO_METRICAS.escalaY;
  const tamRef = (tamX + tamY) * 0.5;
  const visorRx = tamX * CASCO_METRICAS.visorRx;
  const visorRy = tamY * CASCO_METRICAS.visorRy;
  const drawX = -CASCO_METRICAS.visorCx * tamX;
  const drawY = -CASCO_METRICAS.visorCy * tamY;

  c.save();
  c.translate(cx, cy);
  c.rotate(angulo);

  // 1. Interior del visor:
  //    - En la portada muestra un visor oscuro con reflejo dorado elegante como el casco original.
  //    - En cámara mantiene el rostro 100% transparente con un destello vítreo muy sutil.
  c.save();
  c.beginPath();
  c.ellipse(0, 0, visorRx * 1.02, visorRy * 1.02, 0, 0, Math.PI * 2);
  c.clip();

  if (mostrarFondoDemo) {
    const gVisor = c.createRadialGradient(-visorRx * 0.15, -visorRy * 0.2, tamRef * 0.04, 0, 0, visorRx * 1.1);
    gVisor.addColorStop(0, '#3e3828');
    gVisor.addColorStop(0.55, '#221f18');
    gVisor.addColorStop(1, '#11100d');
    c.fillStyle = gVisor;
    c.fillRect(-visorRx * 1.1, -visorRy * 1.1, visorRx * 2.2, visorRy * 2.2);

    // Reflejo cálido dorado superior derecho como en el render 3D
    const gRefDorado = c.createRadialGradient(visorRx * 0.42, -visorRy * 0.36, tamRef * 0.02, visorRx * 0.38, -visorRy * 0.25, visorRx * 0.85);
    gRefDorado.addColorStop(0, 'rgba(255, 246, 204, 0.92)');
    gRefDorado.addColorStop(0.45, 'rgba(246, 222, 152, 0.52)');
    gRefDorado.addColorStop(1, 'rgba(246, 222, 152, 0)');
    c.fillStyle = gRefDorado;
    c.beginPath();
    c.ellipse(visorRx * 0.42, -visorRy * 0.22, visorRx * 0.55, visorRy * 0.72, 0.28, 0, Math.PI * 2);
    c.fill();

    // Brillo superior suave
    const gBrilloTop = c.createLinearGradient(-visorRx * 0.35, -visorRy, visorRx * 0.15, -visorRy * 0.1);
    gBrilloTop.addColorStop(0, 'rgba(255, 244, 198, 0.55)');
    gBrilloTop.addColorStop(1, 'rgba(255, 244, 198, 0)');
    c.fillStyle = gBrilloTop;
    c.beginPath();
    c.ellipse(-visorRx * 0.08, -visorRy * 0.58, visorRx * 0.48, visorRy * 0.30, -0.1, 0, Math.PI * 2);
    c.fill();
  } else {
    // Reflejo óptico sutil sobre cristal transparente sin teñir ni tapar el rostro
    const refSup = c.createLinearGradient(-visorRx * 0.85, -visorRy * 0.90, -visorRx * 0.08, -visorRy * 0.12);
    refSup.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    refSup.addColorStop(0.55, 'rgba(255, 255, 255, 0.06)');
    refSup.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = refSup;
    c.beginPath();
    c.ellipse(-visorRx * 0.38, -visorRy * 0.46, visorRx * 0.44, visorRy * 0.22, -0.38, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = 'rgba(255, 246, 214, 0.18)';
    c.lineWidth = Math.max(1.5, tamRef * 0.010);
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, Math.min(visorRx, visorRy) * 0.88, Math.PI * 0.10, Math.PI * 0.30);
    c.stroke();
  }
  c.restore();

  // 2. Casco 3D blanco con logo de Agencia Digital, borde dorado y antena lateral
  const imgCasco = obtenerImagenCasco(permitirImg);
  if (imgCasco) {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.44)';
    c.shadowBlur = tamRef * 0.042;
    c.shadowOffsetY = tamRef * 0.014;
    c.drawImage(imgCasco, drawX, drawY, tamX, tamY);
    c.restore();
  }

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
  c.strokeStyle = 'rgba(7, 18, 38, 0.84)';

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

  // 1. Casco espacial 3D sobre cada rostro detectado
  const cascosAuto = proyectarRostrosAlLienzo(w, h);
  actualizarPastillaRostros();

  cascosAuto.forEach((cara) => {
    dibujarCascoAstronauta(
      c,
      cara.cx,
      cara.cy + cara.radio * CASCO_METRICAS.desplazamientoY,
      cara.radio,
      cara.roll,
      false,
      permitirImg
    );
  });

  // 2. Cascos colocados manualmente (si no hay cámara)
  cascosManuales.forEach((m) => {
    const escalaCasco = esHorizontal ? 0.85 : 1;
    dibujarCascoAstronauta(
      c,
      m.u * w,
      m.v * h,
      m.radio * Math.min(w, h) * escalaCasco,
      m.roll,
      false,
      permitirImg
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
    if (indice % 5 === 0) trazarEstrella(c, x, y, 3.6 * esc, '#38bdf8');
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
  const radioPortada = 65;
  const tamX = radioPortada * CASCO_METRICAS.escalaX;
  const tamY = radioPortada * CASCO_METRICAS.escalaY;
  const cx = canvas.width * 0.5 + (CASCO_METRICAS.visorCx - 0.5) * tamX;
  const cy = canvas.height * 0.5 + (CASCO_METRICAS.visorCy - 0.5) * tamY;
  dibujarCascoAstronauta(c, cx, cy, radioPortada, -0.04, true, true);
}

imgCascoAstronauta.addEventListener('load', dibujarCascoPortada);
imgCascoSeguro.addEventListener('load', dibujarCascoPortada);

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

  // Si hay rostros detectados por cámara, el casco se ajusta automáticamente
  if (rostrosSuavizados.length > 0) {
    return;
  }

  const existenteIdx = cascosManuales.findIndex(
    m => Math.hypot((m.u - u) * rect.width, (m.v - v) * rect.height) < 55
  );
  if (existenteIdx !== -1) {
    if (cascosManuales.length > 1) {
      cascosManuales.splice(existenteIdx, 1);
      actualizarPastillaRostros();
    }
    return;
  }

  cascosManuales.push({
    u,
    v,
    radio: 0.15,
    roll: 0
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

redNativo?.addEventListener('click', async () => {
  const texto = obtenerTextoPublicacion();
  await copiarTextoPortapapeles(texto);
  const compartido = await compartirConArchivoNativo(texto);
  if (compartido) {
    cerrarPanelCompartir();
  } else {
    descargarFoto();
    mostrarAviso('Texto copiado y foto descargada lista para compartir.');
  }
});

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
