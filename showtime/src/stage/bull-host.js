import * as THREE from "three";

/** Steel bull host rig — matches Droid Factory hero texture. */
export function createBullHost(canvas, textureUrl) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050503, 0.04);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0.15, 3.6);

  let mech;
  let leftEye;
  let rightEye;
  let speaking = false;
  let level = 0;
  let raf = 0;
  let t0 = performance.now();

  function resize() {
    const w = canvas.clientWidth || 160;
    const h = canvas.clientHeight || 160;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  function build(tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    mech = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), mat);
    mech.position.y = -0.3;
    scene.add(mech);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffb020 });
    const geo = new THREE.SphereGeometry(0.035, 10, 10);
    leftEye = new THREE.Mesh(geo, eyeMat.clone());
    rightEye = leftEye.clone();
    leftEye.position.set(-0.11, 0.48, 0.32);
    rightEye.position.set(0.11, 0.48, 0.32);
    mech.add(leftEye, rightEye);
    resize();
    if (!reducedMotion) animate();
  }

  new THREE.TextureLoader().load(textureUrl, build, undefined, () => {
    resize();
  });

  function setSpeaking(on, audioLevel = 0.5) {
    speaking = on;
    level = audioLevel;
  }

  function animate(now = 0) {
    raf = requestAnimationFrame(animate);
    const t = (now - t0) / 1000;
    camera.position.x = Math.sin(t * 0.22) * 0.12;
    camera.position.y = 0.15 + Math.sin(t * 0.3) * 0.035;
    camera.lookAt(0, 0.05, 0);
    if (mech) {
      mech.rotation.y = Math.sin(t * 0.18) * 0.025;
      const breathe = 1 + Math.sin(t * 1.6) * 0.02;
      mech.scale.set(breathe, breathe, 1);
    }
    if (leftEye && rightEye) {
      const base = speaking ? 0.7 + level * 0.5 + Math.sin(t * 12) * 0.25 : 0.35 + Math.sin(t * 2.5) * 0.2;
      leftEye.material.opacity = base;
      rightEye.material.opacity = base;
      leftEye.material.color.setHex(speaking ? 0xffc850 : 0xffb020);
      rightEye.material.color.copy(leftEye.material.color);
    }
    renderer.render(scene, camera);
  }

  function destroy() {
    cancelAnimationFrame(raf);
    ro.disconnect();
    renderer.dispose();
  }

  return { setSpeaking, destroy };
}