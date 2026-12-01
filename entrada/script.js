const videoCamara = document.getElementById('camara-fondo');
const videoConoceras = document.getElementById('video-conoceras');
const audioFondo = document.getElementById('audio-fondo');

const vistaEscaneo = document.getElementById('vista-escaneo');
const vistaEntrada = document.getElementById('vista-entrada');
const vistaConoceras = document.getElementById('vista-conoceras');

const btnEscanear = document.getElementById('btn-escanear');
const btnConoceras = document.getElementById('btn-conoceras');
const btnRegresar = document.getElementById('btn-regresar');

// 1. Activar cámara
navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
  .then(stream => { videoCamara.srcObject = stream; })
  .catch(err => console.warn('Cámara no disponible:', err));

// 2. Pantalla Escaneo a Vista Entrada (Activa audio de fondo)
btnEscanear.addEventListener('click', () => {
  vistaEscaneo.classList.add('oculto');
  vistaEntrada.classList.remove('oculto');
  
  audioFondo.currentTime = 0;
  audioFondo.play().catch(err => console.log('Interacción requerida:', err));
});

// 3. Vista Entrada a Vista Video (Pausa audio, reproduce video)
btnConoceras.addEventListener('click', () => {
  audioFondo.pause();

  vistaEntrada.classList.add('oculto');
  vistaConoceras.classList.remove('oculto');
  
  videoConoceras.play().catch(err => console.log('Reproducción requerida:', err));
});

// 4. Regresar (Pausa/reinicia video, reanuda audio)
btnRegresar.addEventListener('click', () => {
  videoConoceras.pause();
  videoConoceras.currentTime = 0;

  vistaConoceras.classList.add('oculto');
  vistaEntrada.classList.remove('oculto');

  audioFondo.play().catch(err => console.log('Error al reanudar audio:', err));
});