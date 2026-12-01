const videoCamara = document.getElementById('camara-fondo');
const vistaEscaneo = document.getElementById('vista-escaneo');
const vistaArHoyo = document.getElementById('vista-ar-hoyo');
const btnEscanear = document.getElementById('btn-escanear');

// 1. Referencia al elemento de audio
const audioFondo = document.getElementById('audio-fondo');

// 2. Activar cámara trasera
navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
  .then(stream => { videoCamara.srcObject = stream; })
  .catch(err => console.warn('Cámara no disponible:', err));

// 3. Al hacer clic en Escanear, cambiamos de vista y activamos el audio
let modeloIniciado = false;
btnEscanear.addEventListener('click', () => {
  vistaEscaneo.classList.add('oculto');
  vistaArHoyo.classList.remove('oculto');

  if (audioFondo) {
    audioFondo.currentTime = 0;
    audioFondo.play().catch(err => console.log('El navegador requiere permiso:', err));
  }

  if (!modeloIniciado) {
    iniciarAgujeroNegro3D();
    modeloIniciado = true;
  }
});

// 4. Generador 3D del Agujero Negro
function iniciarAgujeroNegro3D() {
  const contenedor = document.getElementById('lienzo-3d');
  const escena = new THREE.Scene();

  const camara = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camara.position.set(0, 1.8, 15.0);

  const renderizador = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  renderizador.setClearColor(0x000000, 0);
  renderizador.setSize(window.innerWidth, window.innerHeight);
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
  contenedor.appendChild(renderizador.domElement);

  const controles = new THREE.OrbitControls(camara, renderizador.domElement);
  controles.enableDamping = true;
  controles.dampingFactor = 0.05;
  controles.enablePan = false;
  controles.minDistance = 3.2;
  controles.maxDistance = 18.0;
  controles.minPolarAngle = Math.PI * 0.36;
  controles.maxPolarAngle = Math.PI * 0.64;

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    precision highp float;

    uniform float uTime;
    uniform vec2 uResolution;
    uniform vec3 uCamPos;
    uniform mat4 uCamMatrix;
    uniform float uFov;

    vec2 hash22(vec2 p) {
      p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
      return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
    }

    float perlinNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(dot(hash22(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
            dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
        mix(dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
            dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
        u.y
      ) * 0.5 + 0.5;
    }

    float fbmPlasma(vec2 p) {
      float v = 0.0;
      float amp = 0.55;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 5; i++) {
        float n = perlinNoise(p);
        n = pow(n, 1.35);
        v += amp * n;
        p = rot * p * 2.15;
        amp *= 0.48;
      }
      return v;
    }

    vec2 rot2D(vec2 p, float a) {
      float s = sin(a), c = cos(a);
      return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    }

    vec3 rotarZ(vec3 p, float a) {
      float s = sin(a), c = cos(a);
      return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z);
    }

    vec3 blackbodyHDR(float E) {
      vec3 col = vec3(0.0);
      col.r = smoothstep(0.0, 0.28, E) * 1.35;
      col.g = smoothstep(0.18, 0.68, E) * 1.15;
      col.b = smoothstep(0.52, 1.05, E) * 1.25;
      
      col += vec3(1.0, 0.38, 0.02) * smoothstep(0.1, 0.55, E) * 0.65;
      col += vec3(1.0, 0.95, 0.85) * pow(max(0.0, E - 0.65), 2.0) * 2.2;
      return col;
    }

    void evaluarDisco(vec3 hitPos, vec3 camPos, float diskInner, float diskOuter, out vec3 emission, out float opacity) {
      float r = length(hitPos.xz);
      float normDist = clamp((r - diskInner) / (diskOuter - diskInner), 0.0, 1.0);

      float innerEdge = smoothstep(0.0, 0.04, normDist);
      float outerEdge = pow(1.0 - normDist, 1.25);
      float baseProfile = innerEdge * outerEdge;

      float twist1 = 4.5 / pow(r, 0.62) - uTime * 1.35;
      float twist2 = 7.8 / pow(r, 0.82) - uTime * 2.10;

      vec2 uv1 = rot2D(hitPos.xz, twist1);
      vec2 uv2 = rot2D(hitPos.xz, twist2);

      vec2 radialDir = normalize(hitPos.xz);
      vec2 tangentDir = vec2(-radialDir.y, radialDir.x);

      float warp = fbmPlasma(uv1 * 1.35);
      float streaks1 = fbmPlasma(uv1 * 2.0 + tangentDir * warp * 1.9);
      float streaks2 = fbmPlasma(uv2 * 3.4 - radialDir * streaks1 * 1.5);
      float fineDetail = fbmPlasma(uv2 * 6.5 + vec2(warp));

      float plasmaDensity = streaks1 * 0.52 + streaks2 * 0.33 + fineDetail * 0.25;
      plasmaDensity = smoothstep(0.20, 0.86, plasmaDensity);

      vec3 velDir = normalize(vec3(-hitPos.z, 0.0, hitPos.x));
      vec3 viewDir = normalize(camPos - hitPos);
      float doppler = dot(velDir, viewDir);
      float dopplerFactor = clamp(1.0 + doppler * 0.42, 0.68, 1.55);

      float coreHeat = pow(1.0 - normDist, 1.10);
      float energy = (coreHeat * 0.72 + plasmaDensity * 0.88) * dopplerFactor * innerEdge;

      emission = blackbodyHDR(energy * 1.15);

      // Resplandor rojizo/naranja en el borde exterior de las ondas para enmarcar el disco
      float outerRimTint = smoothstep(0.50, 0.94, normDist) * (1.0 - smoothstep(0.94, 1.0, normDist));
      emission += vec3(0.95, 0.16, 0.02) * outerRimTint * plasmaDensity * 0.60;

      opacity = clamp(baseProfile * (0.20 + pow(plasmaDensity, 1.15) * 0.92), 0.0, 0.98);
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy / uResolution.xy) * 2.0 - 1.0;
      uv.x *= uResolution.x / uResolution.y;

      float tanHalfFov = tan(radians(uFov) * 0.5);
      vec3 rayDirLocal = normalize(vec3(uv.x * tanHalfFov, uv.y * tanHalfFov, -1.0));
      vec3 rayDir = normalize((uCamMatrix * vec4(rayDirLocal, 0.0)).xyz);
      vec3 rayPos = uCamPos;

      float tilt = -0.32;
      rayPos = rotarZ(rayPos, tilt);
      rayDir = rotarZ(rayDir, tilt);
      vec3 rotatedCamPos = rotarZ(uCamPos, tilt);

      float rs = 0.48;
      float diskInner = 0.64;
      float diskOuter = 7.80;

      vec3 accumColor = vec3(0.0);
      float accumAlpha = 0.0;
      bool hitHorizon = false;
      float minRayDist = 100.0;

      const int STEPS = 140;
      for (int i = 0; i < STEPS; i++) {
        float r = length(rayPos);
        minRayDist = min(minRayDist, r);

        if (r < rs) {
          hitHorizon = true;
          break;
        }

        if (r > 22.0 && dot(rayPos, rayDir) > 0.0) {
          break;
        }

        float stepSize = max(0.025, (r - rs) * 0.10);

        vec3 toCenter = -rayPos / r;
        float gravityBend = (2.15 * rs * rs) / (r * r * r);
        rayDir = normalize(rayDir + toCenter * gravityBend * stepSize);

        vec3 nextPos = rayPos + rayDir * stepSize;

        if (rayPos.y * nextPos.y <= 0.0) {
          float tHit = abs(rayPos.y) / (abs(rayPos.y) + abs(nextPos.y) + 1e-6);
          vec3 hitPos = mix(rayPos, nextPos, tHit);
          float dist = length(hitPos.xz);

          if (dist >= diskInner && dist <= diskOuter) {
            vec3 sampleCol;
            float sampleAlpha;
            evaluarDisco(hitPos, rotatedCamPos, diskInner, diskOuter, sampleCol, sampleAlpha);

            vec3 sampleCol2;
            float sampleAlpha2;
            evaluarDisco(hitPos * 0.96, rotatedCamPos, diskInner, diskOuter, sampleCol2, sampleAlpha2);

            vec3 finalDiskCol = mix(sampleCol, sampleCol2, 0.35);
            float finalDiskAlpha = mix(sampleAlpha, sampleAlpha2, 0.35);

            accumColor += (1.0 - accumAlpha) * finalDiskCol * finalDiskAlpha;
            accumAlpha += (1.0 - accumAlpha) * finalDiskAlpha;
          }
        }

        rayPos = nextPos;
      }

      // Contorno de luz roja/naranja alrededor del horizonte de sucesos
      float photonEdge = max(0.0, minRayDist - rs);
      float pulse = 0.93 + 0.07 * sin(uTime * 3.2 + atan(uv.y, uv.x) * 4.0);

      float innerContour = exp(-photonEdge * 25.0) * 1.35 * pulse; // Filo naranja brillante
      float redOrangeRim = exp(-photonEdge * 7.8) * 1.05 * pulse;  // Contorno rojo/naranja principal
      float outerRedGlow = exp(-photonEdge * 2.6) * 0.45;          // Aura rojiza difuminada

      vec3 ringColor =
        vec3(1.0, 0.50, 0.05) * innerContour +
        vec3(1.0, 0.13, 0.01) * redOrangeRim +
        vec3(0.85, 0.03, 0.0) * outerRedGlow;

      float ringAlpha = clamp(innerContour * 0.90 + redOrangeRim * 0.78 + outerRedGlow * 0.55, 0.0, 1.0);

      if (!hitHorizon) {
        accumColor += (1.0 - accumAlpha) * ringColor;
        accumAlpha = clamp(accumAlpha + ringAlpha * (1.0 - accumAlpha), 0.0, 1.0);
      }

      accumColor = (accumColor * (2.51 * accumColor + 0.03)) / (accumColor * (2.43 * accumColor + 0.59) + 0.14);
      accumColor = pow(clamp(accumColor, 0.0, 1.0), vec3(0.92));

      if (hitHorizon) {
        gl_FragColor = vec4(accumColor, 1.0);
      } else {
        float cleanAlpha = smoothstep(0.01, 0.82, accumAlpha);
        vec3 unpremultiplied = accumColor / max(cleanAlpha, 0.25);
        gl_FragColor = vec4(clamp(unpremultiplied, 0.0, 1.0), cleanAlpha);
      }
    }
  `;

  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(window.innerWidth * renderizador.getPixelRatio(), window.innerHeight * renderizador.getPixelRatio()) },
    uCamPos: { value: camara.position },
    uCamMatrix: { value: camara.matrixWorld },
    uFov: { value: camara.fov }
  };

  const materialShader = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false
  });

  const planoPantalla = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), materialShader);
  planoPantalla.frustumCulled = false;
  escena.add(planoPantalla);

  window.addEventListener('resize', () => {
    camara.aspect = window.innerWidth / window.innerHeight;
    camara.updateProjectionMatrix();
    renderizador.setSize(window.innerWidth, window.innerHeight);
    const dpr = renderizador.getPixelRatio();
    uniforms.uResolution.value.set(window.innerWidth * dpr, window.innerHeight * dpr);
  });

  const reloj = new THREE.Clock();

  function animar() {
    requestAnimationFrame(animar);
    
    controles.update();
    camara.updateMatrixWorld();

    uniforms.uTime.value = reloj.getElapsedTime();
    uniforms.uCamPos.value.copy(camara.position);
    uniforms.uCamMatrix.value.copy(camara.matrixWorld);

    renderizador.render(escena, camara);
  }

  animar();
}