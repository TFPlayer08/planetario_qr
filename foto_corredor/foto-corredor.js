// --- REFERENCIAS AL DOM ---
const videoCamara = document.getElementById('camara-feed');
const canvasFoto = document.getElementById('canvas-foto');
const imgAstronauta = document.getElementById('astronauta-ar');
const vistaCaptura = document.getElementById('vista-captura');
const vistaRevision = document.getElementById('vista-revision');
const tituloPrincipal = document.querySelector('.titulo-principal');

const btnVoltear = document.getElementById('btn-voltear');
const btnTomarFoto = document.getElementById('btn-tomar-foto');
const btnRepetir = document.getElementById('btn-repetir');
const btnGuardar = document.getElementById('btn-guardar');
const btnWhatsapp = document.getElementById('btn-whatsapp');

// --- RUTAS DE TUS IMÁGENES ---
const RUTA_ASTRONAUTA_NORMAL = '../assets/base.png';
const RUTA_ASTRONAUTA_PAZ = '../assets/signo-paz.png';

// --- AJUSTE FINO DE PROPORCIONES DEL ASTRONAUTA ---
// Qué tan grande es el casco respecto al ancho de la cara (1.45 = igual o ligeramente más grande que la cabeza con cabello)
const ESCALA_CASCO = 1.48;
// Qué fracción del ancho total de la imagen PNG ocupa el casco (~58%)
const PROPORCION_CASCO_IMG = 0.58;
// Altura del centro del visor desde la parte superior de la imagen PNG (~20%)
const POSICION_VISOR_Y = 0.20;

// --- VARIABLES DE ESTADO ---
let camaraFrontal = true;
let streamActual = null;
let procesandoIA = false;

let personaDetectada = false;
let ladoAstronauta = 'derecha';
let anchoSuavizado = null;
let leftSuavizado = null;
let topSuavizado = null;

// 1. Iniciar y cambiar entre cámara frontal y trasera de forma real
async function iniciarCamara() {
  if (streamActual) {
    streamActual.getTracks().forEach(track => track.stop());
    videoCamara.srcObject = null;
  }

  const modoDeseado = camaraFrontal ? 'user' : 'environment';

  try {
    streamActual = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { exact: modoDeseado },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });
  } catch (err) {
    try {
      const dispositivos = await navigator.mediaDevices.enumerateDevices();
      const camaras = dispositivos.filter(d => d.kind === 'videoinput');
      let camaraElegida = null;

      if (camaras.length > 1) {
        camaraElegida = camaras.find(c =>
          camaraFrontal
            ? /front|user|frontal/i.test(c.label)
            : /back|rear|environment|trasera/i.test(c.label)
        ) || camaras[camaraFrontal ? 0 : 1];
      }

      streamActual = await navigator.mediaDevices.getUserMedia({
        video: camaraElegida
          ? { deviceId: { exact: camaraElegida.deviceId } }
          : { facingMode: modoDeseado },
        audio: false
      });
    } catch (err2) {
      console.error("Error al cambiar de cámara:", err2);
      return;
    }
  }

  videoCamara.srcObject = streamActual;
  await videoCamara.play();
  videoCamara.style.transform = camaraFrontal ? 'scaleX(-1)' : 'scaleX(1)';
}

btnVoltear.addEventListener('click', () => {
  camaraFrontal = !camaraFrontal;
  iniciarCamara();
});

// --- UTILIDAD: CONVERTIR LANDMARKS DE MEDIAPIPE A PÍXELES REALES DE PANTALLA ---
function obtenerMetricasVideo() {
  const anchoPantalla = window.innerWidth;
  const altoPantalla = window.innerHeight;
  const vW = videoCamara.videoWidth || anchoPantalla;
  const vH = videoCamara.videoHeight || altoPantalla;

  // Mismo cálculo que usa CSS object-fit: cover
  const escalaVideo = Math.max(anchoPantalla / vW, altoPantalla / vH);
  const drawW = vW * escalaVideo;
  const drawH = vH * escalaVideo;
  const offsetX = (anchoPantalla - drawW) / 2;
  const offsetY = (altoPantalla - drawH) / 2;

  return { anchoPantalla, altoPantalla, drawW, drawH, offsetX, offsetY };
}

function aPantalla(landmark, m) {
  const xNorm = camaraFrontal ? (1.0 - landmark.x) : landmark.x;
  return {
    x: m.offsetX + xNorm * m.drawW,
    y: m.offsetY + landmark.y * m.drawH
  };
}

function suavizar(actual, objetivo, factor = 0.35) {
  return actual === null ? objetivo : actual + (objetivo - actual) * factor;
}

// --- 2. DETECCIÓN DEL SIGNO DE LA PAZ ✌️ ---
function manoHaceSignoPaz(landmarks) {
  if (!landmarks) return false;

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const muneca = landmarks[0];

  const indiceEstirado = dist(landmarks[8], muneca) > dist(landmarks[6], muneca) * 1.12;
  const medioEstirado  = dist(landmarks[12], muneca) > dist(landmarks[10], muneca) * 1.12;
  const anularDoblado  = dist(landmarks[16], muneca) < dist(landmarks[14], muneca) * 1.05;
  const meniqueDoblado = dist(landmarks[20], muneca) < dist(landmarks[18], muneca) * 1.05;

  return indiceEstirado && medioEstirado && anularDoblado && meniqueDoblado;
}

// --- 3. IA: POSICIÓN, ESCALA POR TAMAÑO DE CABEZA Y MANOS ---
const holistic = new Holistic({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`
});

holistic.setOptions({
  modelComplexity: 0,
  smoothLandmarks: true,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

let historialPaz = [];
const HISTORIAL_MAX_FRAMES = 4;

holistic.onResults((resultados) => {
  const tienePose = resultados.poseLandmarks && resultados.poseLandmarks.length > 0;
  const tieneCara = resultados.faceLandmarks && resultados.faceLandmarks.length > 454;

  if (tienePose || tieneCara) {
    personaDetectada = true;
    imgAstronauta.style.opacity = '1';

    const m = obtenerMetricasVideo();
    let anchoCabezaPx = 0;
    let centroCabezaX = m.anchoPantalla * 0.5;
    let centroCabezaY = m.altoPantalla * 0.4;

    if (tieneCara) {
      // Medición exacta del rostro (sienes 234-454 y frente-mentón 10-152)
      const caraIzq = aPantalla(resultados.faceLandmarks[234], m);
      const caraDer = aPantalla(resultados.faceLandmarks[454], m);
      const frente  = aPantalla(resultados.faceLandmarks[10], m);
      const menton  = aPantalla(resultados.faceLandmarks[152], m);
      const nariz   = aPantalla(resultados.faceLandmarks[1], m);

      const anchoCaraPx = Math.hypot(caraIzq.x - caraDer.x, caraIzq.y - caraDer.y);
      const altoCaraPx  = Math.hypot(frente.x - menton.x, frente.y - menton.y);

      // Usar el mayor evita que el astronauta se encoja si giras un poco la cabeza
      anchoCabezaPx = Math.max(anchoCaraPx, altoCaraPx * 0.78);
      centroCabezaX = nariz.x;
      centroCabezaY = (frente.y + menton.y) * 0.5;
    } else if (tienePose) {
      // Respaldo cuando la persona está lejos y no se detecta malla facial detallada
      const orejaIzq  = aPantalla(resultados.poseLandmarks[7], m);
      const orejaDer  = aPantalla(resultados.poseLandmarks[8], m);
      const hombroIzq = aPantalla(resultados.poseLandmarks[11], m);
      const hombroDer = aPantalla(resultados.poseLandmarks[12], m);
      const nariz     = aPantalla(resultados.poseLandmarks[0], m);

      const distOrejasPx  = Math.hypot(orejaIzq.x - orejaDer.x, orejaIzq.y - orejaDer.y);
      const distHombrosPx = Math.hypot(hombroIzq.x - hombroDer.x, hombroIzq.y - hombroDer.y);

      anchoCabezaPx = Math.max(distOrejasPx, distHombrosPx * 0.42);
      centroCabezaX = nariz.x;
      centroCabezaY = nariz.y;
    }

    // 1. Calcular el ancho del astronauta para que el casco iguale o supere ligeramente tu cabeza
    let anchoObjetivoPx = (anchoCabezaPx * ESCALA_CASCO) / PROPORCION_CASCO_IMG;
    const minAnchoPx = Math.min(m.anchoPantalla, m.altoPantalla) * 0.16;
    const maxAnchoPx = m.anchoPantalla * 0.95;
    anchoObjetivoPx = Math.max(minAnchoPx, Math.min(maxAnchoPx, anchoObjetivoPx));

    // 2. Calcular la altura real del astronauta según su proporción original
    const ratioAltoAncho = (imgAstronauta.naturalWidth > 0)
      ? (imgAstronauta.naturalHeight / imgAstronauta.naturalWidth)
      : 1.55;
    const altoObjetivoPx = anchoObjetivoPx * ratioAltoAncho;

    // 3. Elegir lado (con histéresis para evitar parpadeos al estar en el centro)
    if (centroCabezaX < m.anchoPantalla * 0.44) {
      ladoAstronauta = 'derecha';
    } else if (centroCabezaX > m.anchoPantalla * 0.56) {
      ladoAstronauta = 'izquierda';
    }

    // 4. Posición horizontal al lado de la persona sin tapar el rostro
    const separacionPx = (anchoCabezaPx * 0.68) + (anchoObjetivoPx * 0.42);
    let leftObjetivoPx = (ladoAstronauta === 'derecha')
      ? centroCabezaX + separacionPx
      : centroCabezaX - separacionPx;

    // Mantener siempre el casco visible dentro del encuadre
    leftObjetivoPx = Math.max(
      m.anchoPantalla * 0.18,
      Math.min(m.anchoPantalla * 0.82, leftObjetivoPx)
    );

    // 5. Alinear el visor del casco a la altura del rostro de la persona
    let topObjetivoPx = centroCabezaY - (altoObjetivoPx * POSICION_VISOR_Y);
    topObjetivoPx = Math.max(
      -altoObjetivoPx * 0.08,
      Math.min(m.altoPantalla - altoObjetivoPx * 0.35, topObjetivoPx)
    );

    // Suavizado ligero para evitar saltos entre frames
    anchoSuavizado = suavizar(anchoSuavizado, anchoObjetivoPx);
    leftSuavizado  = suavizar(leftSuavizado, leftObjetivoPx);
    topSuavizado   = suavizar(topSuavizado, topObjetivoPx);

    imgAstronauta.style.width = `${anchoSuavizado}px`;
    imgAstronauta.style.left  = `${leftSuavizado}px`;
    imgAstronauta.style.top   = `${topSuavizado}px`;
  } else {
    personaDetectada = false;
    imgAstronauta.style.opacity = '0';
    anchoSuavizado = null;
    leftSuavizado = null;
    topSuavizado = null;
  }

  const pazIzquierda = manoHaceSignoPaz(resultados.leftHandLandmarks);
  const pazDerecha = manoHaceSignoPaz(resultados.rightHandLandmarks);
  const esPazActual = pazIzquierda || pazDerecha;

  historialPaz.push(esPazActual);
  if (historialPaz.length > HISTORIAL_MAX_FRAMES) {
    historialPaz.shift();
  }

  const votosPaz = historialPaz.filter(Boolean).length;
  const mostrarPaz = votosPaz >= 2;

  const rutaDeseada = mostrarPaz ? RUTA_ASTRONAUTA_PAZ : RUTA_ASTRONAUTA_NORMAL;
  if (imgAstronauta.getAttribute('src') !== rutaDeseada) {
    imgAstronauta.setAttribute('src', rutaDeseada);
  }
});

async function bucleDeteccion() {
  if (!videoCamara.classList.contains('oculto') && videoCamara.readyState >= 2 && !procesandoIA) {
    procesandoIA = true;
    try {
      await holistic.send({ image: videoCamara });
    } catch (e) {
      console.warn("Frame omitido:", e);
    }
    procesandoIA = false;
  }
  requestAnimationFrame(bucleDeteccion);
}

// --- 4. CAPTURA DE FOTO ---
btnTomarFoto.addEventListener('click', () => {
  const m = obtenerMetricasVideo();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvasFoto.width = m.anchoPantalla * dpr;
  canvasFoto.height = m.altoPantalla * dpr;
  const ctx = canvasFoto.getContext('2d');
  ctx.scale(dpr, dpr);

  // 1. Dibujar el video de fondo
  ctx.save();
  if (camaraFrontal) {
    ctx.translate(m.anchoPantalla, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(videoCamara, m.offsetX, m.offsetY, m.drawW, m.drawH);
  ctx.restore();

  // 2. Dibujar al astronauta exactamente donde aparece en pantalla
  if (personaDetectada) {
    const rectAstro = imgAstronauta.getBoundingClientRect();
    ctx.drawImage(imgAstronauta, rectAstro.left, rectAstro.top, rectAstro.width, rectAstro.height);
  }

  // 3. Dibujar marca de agua en la foto
  const esHorizontal = m.anchoPantalla > m.altoPantalla;
  const tamanoFuente = esHorizontal ? 38 : 46;
  ctx.fillStyle = "white";
  ctx.font = `bold ${tamanoFuente}px 'Jersey 10', sans-serif`;
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 8;

  const posYTexto = m.altoPantalla * 0.14;
  ctx.fillText("Mira, estoy en el", m.anchoPantalla / 2, posYTexto);
  ctx.fillText("Planetario Tuxtla!", m.anchoPantalla / 2, posYTexto + tamanoFuente);

  // Ocultar elementos de la cámara en vivo
  videoCamara.classList.add('oculto');
  vistaCaptura.classList.add('oculto');
  tituloPrincipal.classList.add('oculto');
  btnVoltear.classList.add('oculto');
  imgAstronauta.classList.add('oculto');

  // Mostrar foto final y botones de revisión
  canvasFoto.classList.remove('oculto');
  vistaRevision.classList.remove('oculto');
});

btnRepetir.addEventListener('click', () => {
  canvasFoto.classList.add('oculto');
  vistaRevision.classList.add('oculto');

  videoCamara.classList.remove('oculto');
  vistaCaptura.classList.remove('oculto');
  tituloPrincipal.classList.remove('oculto');
  btnVoltear.classList.remove('oculto');
  imgAstronauta.classList.remove('oculto');
});

// --- 5. GUARDAR Y COMPARTIR EN WHATSAPP ---
function obtenerArchivoFoto() {
  return new Promise((resolve) => {
    canvasFoto.toBlob((blob) => {
      const archivo = new File([blob], 'Planetario-Tuxtla.png', { type: 'image/png' });
      resolve(archivo);
    }, 'image/png');
  });
}

btnGuardar.addEventListener('click', () => {
  const dataURL = canvasFoto.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `Planetario-Tuxtla-${Date.now()}.png`;
  link.href = dataURL;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

btnWhatsapp.addEventListener('click', async () => {
  const textoMensaje = "¡Mira la foto que tomé en el Planetario Tuxtla!! Visítanos también 🚀🌌";

  try {
    const archivoFoto = await obtenerArchivoFoto();
    if (navigator.canShare && navigator.canShare({ files: [archivoFoto] })) {
      await navigator.share({
        files: [archivoFoto],
        title: 'Planetario Tuxtla',
        text: textoMensaje
      });
      return;
    }
  } catch (err) {
    console.warn("Compartir nativo cancelado o no disponible:", err);
  }

  btnGuardar.click();
  const urlWa = `https://api.whatsapp.com/send?text=${encodeURIComponent(textoMensaje)}`;
  window.open(urlWa, '_blank');
});

// --- INICIO DESDE LA CARTA DE BIENVENIDA ---
const welcomeView = document.getElementById('welcome-view');
const contenedorApp = document.getElementById('contenedor-app');
const btnActivarCamara = document.getElementById('btn-activar-camara');

btnActivarCamara.addEventListener('click', async () => {
  welcomeView.classList.add('oculto');
  contenedorApp.classList.remove('oculto');

  await iniciarCamara();
  bucleDeteccion();
});