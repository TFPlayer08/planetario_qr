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
const btnCompartir = document.getElementById('btn-compartir');
const panelCompartir = document.getElementById('panel-compartir');
const btnCerrarCompartir = document.getElementById('cerrar-compartir');
const textoPublicacion = document.getElementById('texto-publicacion');
const redInstagram = document.getElementById('red-instagram');
const redFacebook = document.getElementById('red-facebook');
const redWhatsapp = document.getElementById('red-whatsapp');
const aviso = document.getElementById('aviso');

const TEXTO_POR_DEFECTO = '¡Mira la foto que tomé en el Planetario Tuxtla! 🚀🌌✨ #PlanetarioTuxtla';
let temporizadorAviso;

// --- RUTAS DE LAS IMÁGENES 2D DEL ASTRONAUTA ---
const RUTA_ASTRONAUTA_NORMAL = '../assets/base.png';
const RUTA_ASTRONAUTA_PAZ = '../assets/signo-paz.png';

// Precargar la versión del signo de paz para que el cambio sea instantáneo sin parpadeo
const precargaPaz = new Image();
precargaPaz.src = RUTA_ASTRONAUTA_PAZ;

// --- AJUSTE FINO DE PROPORCIONES DEL ASTRONAUTA ---
const ESCALA_CASCO = 1.48;
const PROPORCION_CASCO_IMG = 0.56;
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

function puntoPoseVisible(pose, idx, m, minVis = 0.5) {
  const lm = pose && pose[idx];
  if (!lm) return null;
  if (typeof lm.visibility === 'number' && lm.visibility < minVis) return null;
  const pt = aPantalla(lm, m);
  const enPantalla =
    pt.x >= -m.anchoPantalla * 0.12 &&
    pt.x <= m.anchoPantalla * 1.12 &&
    pt.y >= -m.altoPantalla * 0.05 &&
    pt.y <= m.altoPantalla * 1.04;
  return enPantalla ? pt : null;
}

function promedioY(puntos) {
  const validos = puntos.filter(Boolean);
  if (validos.length === 0) return null;
  return validos.reduce((acc, p) => acc + p.y, 0) / validos.length;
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
    const pose = tienePose ? resultados.poseLandmarks : null;
    let anchoCabezaPx = 0;
    let altoCabezaPx = 0;
    let centroCabezaX = m.anchoPantalla * 0.5;
    let centroCabezaY = m.altoPantalla * 0.4;
    let topCabezaY = null;
    let distHombrosPx = 0;

    if (pose) {
      const hombroIzq = puntoPoseVisible(pose, 11, m, 0.4);
      const hombroDer = puntoPoseVisible(pose, 12, m, 0.4);
      if (hombroIzq && hombroDer) {
        distHombrosPx = Math.hypot(hombroIzq.x - hombroDer.x, hombroIzq.y - hombroDer.y);
      }
    }

    if (tieneCara) {
      // Medición exacta del rostro (sienes 234-454 y frente-mentón 10-152)
      const caraIzq = aPantalla(resultados.faceLandmarks[234], m);
      const caraDer = aPantalla(resultados.faceLandmarks[454], m);
      const frente  = aPantalla(resultados.faceLandmarks[10], m);
      const menton  = aPantalla(resultados.faceLandmarks[152], m);
      const nariz   = aPantalla(resultados.faceLandmarks[1], m);

      const anchoCaraPx = Math.hypot(caraIzq.x - caraDer.x, caraIzq.y - caraDer.y);
      altoCabezaPx = Math.hypot(frente.x - menton.x, frente.y - menton.y);

      // Usar el mayor evita que el astronauta se encoja si giras un poco la cabeza
      anchoCabezaPx = Math.max(anchoCaraPx, altoCabezaPx * 0.78);
      centroCabezaX = nariz.x;
      centroCabezaY = (frente.y + menton.y) * 0.5;
      topCabezaY = frente.y - altoCabezaPx * 0.25;
    } else if (pose) {
      // Respaldo cuando la persona está lejos y no se detecta malla facial detallada
      const orejaIzq  = aPantalla(pose[7], m);
      const orejaDer  = aPantalla(pose[8], m);
      const hombroIzq = aPantalla(pose[11], m);
      const hombroDer = aPantalla(pose[12], m);
      const nariz     = aPantalla(pose[0], m);

      const distOrejasPx = Math.hypot(orejaIzq.x - orejaDer.x, orejaIzq.y - orejaDer.y);
      const distHombrosRaw = Math.hypot(hombroIzq.x - hombroDer.x, hombroIzq.y - hombroDer.y);
      if (!distHombrosPx) distHombrosPx = distHombrosRaw;

      anchoCabezaPx = Math.max(distOrejasPx, distHombrosRaw * 0.42);
      altoCabezaPx = anchoCabezaPx * 1.25;
      centroCabezaX = nariz.x;
      centroCabezaY = nariz.y;
      topCabezaY = nariz.y - altoCabezaPx * 0.62;
    }

    const ratioAltoAncho = (imgAstronauta.naturalWidth > 0)
      ? (imgAstronauta.naturalHeight / imgAstronauta.naturalWidth)
      : 1.77;

    // Detectar si se ve el cuerpo completo (o gran parte del cuerpo) para igualar la estatura real
    let modoCuerpoCompleto = false;
    let altoCuerpoPx = null;
    let basePiesY = null;

    if (pose && topCabezaY !== null) {
      const piesPts = [
        puntoPoseVisible(pose, 29, m, 0.45),
        puntoPoseVisible(pose, 30, m, 0.45),
        puntoPoseVisible(pose, 31, m, 0.45),
        puntoPoseVisible(pose, 32, m, 0.45)
      ].filter(Boolean);

      const tobillosPts = [
        puntoPoseVisible(pose, 27, m, 0.45),
        puntoPoseVisible(pose, 28, m, 0.45)
      ].filter(Boolean);

      const rodillasY = promedioY([
        puntoPoseVisible(pose, 25, m, 0.5),
        puntoPoseVisible(pose, 26, m, 0.5)
      ]);

      const caderasY = promedioY([
        puntoPoseVisible(pose, 23, m, 0.55),
        puntoPoseVisible(pose, 24, m, 0.55)
      ]);

      if (piesPts.length > 0) {
        basePiesY = Math.max(...piesPts.map(p => p.y));
        altoCuerpoPx = basePiesY - topCabezaY;
        modoCuerpoCompleto = true;
      } else if (tobillosPts.length > 0) {
        const tobilloY = Math.max(...tobillosPts.map(p => p.y));
        const alturaATobillo = tobilloY - topCabezaY;
        altoCuerpoPx = alturaATobillo / 0.94;
        basePiesY = topCabezaY + altoCuerpoPx;
        modoCuerpoCompleto = true;
      } else if (rodillasY !== null && (rodillasY - topCabezaY) > altoCabezaPx * 2.2) {
        // Plano 3/4 (hasta rodillas ≈ 72% de la estatura total)
        altoCuerpoPx = (rodillasY - topCabezaY) / 0.72;
        modoCuerpoCompleto = true;
      } else if (caderasY !== null && (caderasY - topCabezaY) > altoCabezaPx * 1.8) {
        // Plano medio (hasta caderas ≈ 48% de la estatura total)
        altoCuerpoPx = (caderasY - topCabezaY) / 0.48;
        modoCuerpoCompleto = true;
      }
    }

    // 1. Calcular tamaño objetivo (por estatura real en cuerpo completo, o por cabeza en selfie/plano cerrado)
    let anchoObjetivoPx;
    let altoObjetivoPx;

    if (modoCuerpoCompleto && altoCuerpoPx > 80) {
      // En base.png/signo-paz.png el astronauta (casco a botas) ocupa ~95.2% del alto total de la imagen
      const maxAltoPantalla = m.altoPantalla * 1.15;
      altoObjetivoPx = Math.min(maxAltoPantalla, altoCuerpoPx / 0.952);
      anchoObjetivoPx = altoObjetivoPx / ratioAltoAncho;
    } else {
      anchoObjetivoPx = (anchoCabezaPx * ESCALA_CASCO) / PROPORCION_CASCO_IMG;
      altoObjetivoPx = anchoObjetivoPx * ratioAltoAncho;
    }

    const minAnchoPx = Math.min(m.anchoPantalla, m.altoPantalla) * 0.14;
    const maxAnchoPx = m.anchoPantalla * 0.95;
    anchoObjetivoPx = Math.max(minAnchoPx, Math.min(maxAnchoPx, anchoObjetivoPx));
    altoObjetivoPx = anchoObjetivoPx * ratioAltoAncho;

    // 2. Elegir lado (con histéresis para evitar parpadeos al estar en el centro)
    if (centroCabezaX < m.anchoPantalla * 0.44) {
      ladoAstronauta = 'derecha';
    } else if (centroCabezaX > m.anchoPantalla * 0.56) {
      ladoAstronauta = 'izquierda';
    }

    // 3. Posición horizontal al lado de la persona sin tapar el rostro ni el cuerpo
    const mitadPersonaPx = modoCuerpoCompleto
      ? Math.max(anchoCabezaPx * 0.72, distHombrosPx * 0.62)
      : anchoCabezaPx * 0.68;
    const separacionPx = mitadPersonaPx + (anchoObjetivoPx * 0.44);
    let leftObjetivoPx = (ladoAstronauta === 'derecha')
      ? centroCabezaX + separacionPx
      : centroCabezaX - separacionPx;

    // Mantener siempre al astronauta visible dentro del encuadre
    leftObjetivoPx = Math.max(
      m.anchoPantalla * 0.16,
      Math.min(m.anchoPantalla * 0.84, leftObjetivoPx)
    );

    // 4. Posición vertical: en cuerpo completo alinear pies/casco; en selfie alinear visor al rostro
    let topObjetivoPx;
    if (modoCuerpoCompleto && basePiesY !== null) {
      // Plantar las botas del astronauta (98.7% del alto de la imagen) al mismo nivel del piso que tus pies
      topObjetivoPx = basePiesY - (altoObjetivoPx * 0.987);
    } else if (modoCuerpoCompleto && topCabezaY !== null) {
      // Alinear la corona del casco (~3.5% desde arriba) con la parte superior de tu cabeza
      topObjetivoPx = topCabezaY - (altoObjetivoPx * 0.035);
    } else {
      topObjetivoPx = centroCabezaY - (altoObjetivoPx * POSICION_VISOR_Y);
    }

    topObjetivoPx = Math.max(
      -altoObjetivoPx * 0.10,
      Math.min(m.altoPantalla - altoObjetivoPx * 0.30, topObjetivoPx)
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
  cerrarPanelCompartir();
  canvasFoto.classList.add('oculto');
  vistaRevision.classList.add('oculto');

  videoCamara.classList.remove('oculto');
  vistaCaptura.classList.remove('oculto');
  tituloPrincipal.classList.remove('oculto');
  btnVoltear.classList.remove('oculto');
  imgAstronauta.classList.remove('oculto');
});

// --- 5. COMPARTIR EN INSTAGRAM, FACEBOOK Y WHATSAPP (IGUAL QUE foto_astronauta) ---
function mostrarAviso(texto) {
  if (!aviso) return;
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => {
    aviso.hidden = true;
  }, 3200);
}

function obtenerArchivoFoto() {
  return new Promise((resolve) => {
    canvasFoto.toBlob((blob) => {
      if (!blob) {
        resolve(null);
        return;
      }
      const archivo = new File([blob], 'foto-corredor-planetario-tuxtla.png', { type: 'image/png' });
      resolve(archivo);
    }, 'image/png');
  });
}

function descargarFoto() {
  const dataURL = canvasFoto.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `foto-planetario-tuxtla-${new Date().toISOString().slice(0, 10)}.png`;
  link.href = dataURL;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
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
  if (!navigator.share) return false;
  try {
    const archivo = await obtenerArchivoFoto();
    if (!archivo) return false;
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
  btnCompartir?.setAttribute('aria-expanded', 'true');
}

function cerrarPanelCompartir() {
  if (!panelCompartir) return;
  panelCompartir.hidden = true;
  btnCompartir?.setAttribute('aria-expanded', 'false');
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

btnCompartir?.addEventListener('click', abrirPanelCompartir);
btnCerrarCompartir?.addEventListener('click', cerrarPanelCompartir);
panelCompartir?.addEventListener('click', (ev) => {
  if (ev.target === panelCompartir) cerrarPanelCompartir();
});
redInstagram?.addEventListener('click', () => compartirEnRed('instagram'));
redFacebook?.addEventListener('click', () => compartirEnRed('facebook'));
redWhatsapp?.addEventListener('click', () => compartirEnRed('whatsapp'));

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