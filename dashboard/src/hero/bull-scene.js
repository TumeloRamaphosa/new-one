import * as THREE from "three";

export function createBullIntro(canvas, textureUrl, { reducedMotion = false, onIdle } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050503, 0.035);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.2, 4.2);

  const loader = new THREE.TextureLoader();
  let texture;
  let mech;
  let leftEye;
  let rightEye;
  let beam;
  let burst;
  let raf = 0;
  let phase = "intro";
  let t0 = 0;

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function makeEyes() {
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffb020 });
    const geo = new THREE.SphereGeometry(0.04, 12, 12);
    leftEye = new THREE.Mesh(geo, eyeMat);
    rightEye = leftEye.clone();
    leftEye.position.set(-0.12, 0.55, 0.35);
    rightEye.position.set(0.12, 0.55, 0.35);
    mech.add(leftEye, rightEye);
  }

  function makeBeam() {
    const geo = new THREE.CylinderGeometry(0.02, 0.08, 2.5, 16, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffc850,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    beam = new THREE.Mesh(geo, mat);
    beam.rotation.x = -Math.PI / 2.3;
    beam.position.set(0.05, 0.45, 0.2);
    mech.add(beam);
  }

  function makeBurst() {
    const count = 80;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 2;
      positions[i * 3 + 1] = 0.8 + Math.random() * 1.5;
      positions[i * 3 + 2] = -1 - Math.random() * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffa030,
      size: 0.06,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    burst = new THREE.Points(geo, mat);
    scene.add(burst);
  }

  function buildMech(tex) {
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    const geo = new THREE.PlaneGeometry(2.8, 2.8);
    mech = new THREE.Mesh(geo, mat);
    mech.position.y = -0.35;
    scene.add(mech);
    makeEyes();
    makeBeam();
    makeBurst();
  }

  loader.load(textureUrl, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    texture = tex;
    buildMech(tex);
    resize();
    if (reducedMotion) {
      phase = "idle";
      onIdle?.();
    } else {
      t0 = performance.now();
      animate();
    }
  });

  function animate(now = 0) {
    raf = requestAnimationFrame(animate);
    const t = (now - t0) / 1000;
    camera.position.x = Math.sin(t * 0.25) * 0.15;
    camera.position.y = 0.2 + Math.sin(t * 0.35) * 0.04;
    camera.lookAt(0, 0.1, 0);

    if (mech) {
      mech.rotation.y = Math.sin(t * 0.2) * 0.03;
    }

    if (leftEye && rightEye) {
      const pulse = 0.6 + Math.sin(t * 6) * 0.4;
      leftEye.material.opacity = pulse;
      rightEye.material.opacity = pulse;
    }

    if (phase === "intro") {
      if (beam && t > 1.2 && t < 2.0) {
        beam.material.opacity = Math.min(1, (t - 1.2) * 2);
      } else if (beam && t >= 2.0) {
        beam.material.opacity = Math.max(0, 1 - (t - 2) * 2);
      }
      if (burst && t > 1.9 && t < 3.2) {
        burst.material.opacity = Math.min(0.9, (t - 1.9) * 1.2);
        burst.rotation.z = t * 0.5;
      } else if (burst && t >= 3.2) {
        burst.material.opacity = Math.max(0, 0.9 - (t - 3.2));
      }
      if (t > 4.2) {
        phase = "idle";
        onIdle?.();
      }
    }

    renderer.render(scene, camera);
  }

  function replay() {
    if (reducedMotion) return;
    phase = "intro";
    t0 = performance.now();
    if (beam) beam.material.opacity = 0;
    if (burst) burst.material.opacity = 0;
    cancelAnimationFrame(raf);
    animate();
  }

  function dispose() {
    cancelAnimationFrame(raf);
    renderer.dispose();
    texture?.dispose();
  }

  window.addEventListener("resize", resize);

  return { replay, dispose, resize };
}