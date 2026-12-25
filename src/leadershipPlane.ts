import * as THREE from 'three';

let planePixels: ImageData | undefined;

/** Shared geometry: local +Y is forward, +Z is above the wings. */
export function createJourneyPlaneModel() {
  const model = new THREE.Group();
  const cream = new THREE.MeshPhysicalMaterial({ color: '#f7edd6', roughness: .35, clearcoat: .7 });
  const orange = new THREE.MeshPhysicalMaterial({ color: '#ce6633', roughness: .3, clearcoat: .8 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#27637a', roughness: .2, metalness: .3, clearcoat: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: '#36382f', roughness: .7 });
  function ellipsoid(material: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
    // At an 84px trail footprint (and a similarly small globe footprint),
    // these curved parts do not need the terrain's mesh density.
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), material); mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); model.add(mesh); return mesh;
  }
  function wing(side: number, y: number, width: number, length: number) {
    const shape = new THREE.Shape(); shape.moveTo(.08 * side, y + length);
    shape.quadraticCurveTo(.36 * side, y + length * .55, width * side, y - .12);
    shape.quadraticCurveTo((width + .1) * side, y - .25, (width - .08) * side, y - .25);
    shape.lineTo(.09 * side, y - .06); shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .055, bevelEnabled: true, bevelSize: .035, bevelThickness: .03, bevelSegments: 3, steps: 1 }), orange); model.add(mesh);
  }
  wing(-1, -.03, .87, .25); wing(1, -.03, .87, .25); wing(-1, -.56, .30, .10); wing(1, -.56, .30, .10);
  ellipsoid(cream, 0, 0, .10, .21, .79, .19);
  ellipsoid(glass, 0, .39, .267, .152, .19, .057);
  for (const side of [-1, 1]) {
    ellipsoid(cream, side * .39, -.02, -.02, .11, .26, .10);
    ellipsoid(dark, side * .39, .18, -.02, .075, .025, .07);
    for (let i = 0; i < 3; i++) ellipsoid(glass, side * .145, .12 - i * .18, .235, .035, .052, .027);
  }
  ellipsoid(orange, 0, -.59, .22, .042, .25, .16);
  model.traverse(object => { if (object instanceof THREE.Mesh) { object.castShadow = true; object.receiveShadow = true; } });
  return model;
}

/** Render the actual 3D model once, retaining CPU pixels rather than a GPU buffer. */
function renderPlanePixels() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2); renderer.setSize(80, 80);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.1, 1.1, 1.1, -1.1, .1, 10); camera.position.z = 5;
  scene.add(new THREE.HemisphereLight('#fff7dc', '#544b3c', 2.1));
  const sun = new THREE.DirectionalLight('#fff3d8', 4); sun.position.set(-4.5, 1.8, 4); scene.add(sun);
  const model = createJourneyPlaneModel(); scene.add(model);
  model.rotation.x = -.17; model.rotation.z = -.12;
  renderer.render(scene, camera);
  const snapshot = document.createElement('canvas'); snapshot.width = renderer.domElement.width; snapshot.height = renderer.domElement.height;
  const context = snapshot.getContext('2d')!;
  context.drawImage(renderer.domElement, 0, 0);
  // Read back before releasing the context. Remounts can rebuild all display
  // canvases from these pixels without depending on any old DOM/GPU surface.
  const pixels = context.getImageData(0, 0, snapshot.width, snapshot.height);
  scene.traverse(object => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
  const materials = new Set<THREE.Material>();
  model.traverse(object => { if (object instanceof THREE.Mesh) materials.add(object.material); });
  materials.forEach(material => material.dispose());
  renderer.dispose(); renderer.forceContextLoss();
  return pixels;
}

export function createJourneyPlane(host: HTMLDivElement) {
  const pixels = planePixels ??= renderPlanePixels();
  const displays = [...host.querySelectorAll('.lg-plane-body,.lg-plane-shadow')].map(target => {
    const canvas = document.createElement('canvas'); canvas.width = pixels.width; canvas.height = pixels.height;
    canvas.setAttribute('aria-hidden', 'true'); canvas.getContext('2d')!.putImageData(pixels, 0, 0);
    target.appendChild(canvas); return canvas;
  });
  host.dataset.planeReady = 'true';
  return () => { displays.forEach(canvas => canvas.remove()); delete host.dataset.planeReady; };
}
