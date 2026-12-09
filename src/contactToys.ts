import * as THREE from 'three';

export const toyKinds = ['softball', 'duck', 'pig', 'book', 'kopi', 'leaf'] as const;
export type ToyKind = typeof toyKinds[number];
export type ToySprite = { canvas: HTMLCanvasElement; bands: { left: number; right: number; top: number; bottom: number }[] };

/** Flat, smooth orthographic miniatures rendered once, then reused by the lightweight 2D physics canvas. */
export function createToySprites(): Map<ToyKind, ToySprite> {
  const output = new Map<ToyKind, ToySprite>();
  let renderer: THREE.WebGLRenderer | undefined;
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch { /* Canvas fallback below. */ }
  if (renderer) {
    renderer.setSize(256, 256);
    renderer.setPixelRatio(1);
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  for (const kind of toyKinds) {
    const source = document.createElement('canvas'); source.width = source.height = 256;
    const ctx = source.getContext('2d', { willReadFrequently: true })!;
    if (renderer) {
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-60, 60, 60, -60, .1, 1000);
      camera.position.set(0, 0, 300);
      scene.add(new THREE.AmbientLight(0xffffff, 1.7));
      const light = new THREE.DirectionalLight(0xfff3d5, 3); light.position.set(-80, 130, 180); scene.add(light);
      const group = new THREE.Group(); scene.add(group);
      const materials: THREE.Material[] = [];
      const mat = (color: string) => { const m = new THREE.MeshBasicMaterial({ color }); materials.push(m); return m; };
      const add = (geometry: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0) => {
        const mesh = new THREE.Mesh(geometry, mat(color)); mesh.position.set(x, y, z); group.add(mesh); return mesh;
      };
      const oval = (color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
        const m = add(new THREE.SphereGeometry(1, 48, 32), color, x, y, z); m.scale.set(sx, sy, sz); return m;
      };
      const line = (points: THREE.Vector3[], color: string, radius = .8) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, radius, 5, false), color);
      if (kind === 'softball') {
        oval('#e2df88', 0, 0, 0, 43, 43, 43);
        for (const side of [-1, 1]) {
          const points: THREE.Vector3[] = [];
          for (let j = 0; j <= 24; j++) {
            const y = -34 + j * 68 / 24, x = side * (17 + 10 * (y / 34) ** 2);
            const z = Math.sqrt(Math.max(0, 43.5 ** 2 - x * x - y * y));
            points.push(new THREE.Vector3(x, y, z));
            if (j % 3 === 0 && Math.abs(y) < 34) line([new THREE.Vector3(x - 3, y - 2, z + .7), new THREE.Vector3(x + 3, y + 2, z + .7)], '#a44f43', .9);
          }
          line(points, '#a44f43', .6);
        }
      } else if (kind === 'duck') {
        oval('#a88353', -5, -10, 0, 36, 25, 23);
        oval('#735a3e', -11, -6, 18, 24, 15, 10);
        oval('#315c45', 20, 20, 3, 18, 21, 18);
        oval('#eee5c9', 18, 1, 6, 16, 5, 14);
        oval('#d49a39', 40, 16, 7, 14, 6, 9);
        oval('#272c27', 26, 27, 19, 2.5, 2.5, 2.5);
        oval('#e9e3d1', 27, 28, 21, .8, .8, .8);
        const tail = add(new THREE.ConeGeometry(11, 25, 4), '#596649', -40, -5); tail.rotation.z = 1;
      } else if (kind === 'pig') {
        oval('#e6a89a', 0, -4, 0, 35, 30, 24);
        for (const x of [-22, 22]) {
          const ear = add(new THREE.ConeGeometry(13, 23, 3), '#c98683', x, 28, 0); ear.rotation.z = -x / 80;
          oval('#b97c71', x, -31, 2, 9, 8, 10);
        }
        oval('#f0b5a4', 3, 4, 18, 27, 24, 16);
        oval('#d98d88', 3, -5, 33, 15, 10, 5);
        for (const x of [-3, 9]) oval('#9f635c', x, -5, 38, 2, 3, 1);
        for (const x of [-10, 17]) oval('#363c32', x, 12, 33, 2, 2.6, 1.5);
      } else if (kind === 'book') {
        add(new THREE.BoxGeometry(64, 78, 15), '#476b51', 0, 0, 0);
        add(new THREE.BoxGeometry(55, 70, 12), '#ede4cc', 3, 0, 8);
        add(new THREE.BoxGeometry(64, 78, 3), '#648269', 0, 0, 16);
        add(new THREE.BoxGeometry(6, 78, 19), '#38583f', -30, 0, 7);
        add(new THREE.BoxGeometry(2, 53, 1), '#b7bc91', -21, 0, 18);
        add(new THREE.BoxGeometry(28, 2, 1), '#c4c9a3', 4, 15, 18);
        add(new THREE.BoxGeometry(20, 2, 1), '#c4c9a3', 4, 8, 18);
        group.rotation.y = -.28; group.rotation.x = .13;
      } else if (kind === 'kopi') {
        add(new THREE.CylinderGeometry(25, 19, 66, 20), '#a67b50', 0, -4);
        add(new THREE.CylinderGeometry(27, 27, 6, 20), '#e0cfa4', 0, 30);
        add(new THREE.CylinderGeometry(23, 23, 2, 20), '#594333', 0, 34);
        const straw = add(new THREE.CylinderGeometry(2, 2, 35, 8), '#e9dfbd', 9, 42, 0); straw.rotation.z = -.12;
        add(new THREE.CylinderGeometry(25.5, 22, 24, 20), '#476b51', 0, -3);
        group.rotation.x = .22;
      } else {
        const shape = new THREE.Shape();
        shape.moveTo(0, -48); shape.bezierCurveTo(-48, -16, -38, 30, 0, 48); shape.bezierCurveTo(38, 30, 48, -16, 0, -48);
        const leaf = add(new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 2, bevelThickness: 3, curveSegments: 7 }), '#34876b');
        leaf.rotation.y = -.25;
        line([new THREE.Vector3(0, -43, 10), new THREE.Vector3(0, 43, 10)], '#bed09a', 1.1);
        for (let y = -25; y < 33; y += 10) for (const side of [-1, 1]) {
          const width = 27 * (1 - Math.abs(y + 2) / 65);
          line([new THREE.Vector3(0, y, 10), new THREE.Vector3(side * width, y + 13, 9)], '#abc68b', .75);
        }
      }
      renderer.render(scene, camera); ctx.drawImage(renderer.domElement, 0, 0);
      group.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      materials.forEach(m => m.dispose());
    } else {
      // The optional decoration never makes contact links depend on WebGL.
      const color = { softball: '#dedb8b', duck: '#587455', pig: '#dfa092', book: '#54745b', kopi: '#a27b52', leaf: '#34876b' }[kind];
      const gradient = ctx.createRadialGradient(95, 80, 10, 128, 128, 100);
      gradient.addColorStop(0, '#eee2bf'); gradient.addColorStop(.35, color); gradient.addColorStop(1, '#45583c');
      ctx.fillStyle = gradient; ctx.beginPath(); ctx.ellipse(128, 128, kind === 'book' ? 72 : 92, 92, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#354735';
      if (kind === 'pig' || kind === 'duck') { ctx.beginPath(); ctx.arc(104, 110, 5, 0, 7); ctx.arc(151, 110, 5, 0, 7); ctx.fill(); }
    }
    const pixels = ctx.getImageData(0, 0, 256, 256).data;
    let left = 256, right = 0, top = 256, bottom = 0;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) if (pixels[(y * 256 + x) * 4 + 3] > 100) {
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    const canvas = document.createElement('canvas'); canvas.width = right - left + 1; canvas.height = bottom - top + 1;
    canvas.getContext('2d')!.drawImage(source, left, top, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    // Narrow silhouette bands follow concavities instead of a padded bounding box.
    const bands: ToySprite['bands'] = [];
    const step = 5;
    for (let y = top; y <= bottom; y += step) {
      let l = 256, r = 0;
      for (let yy = y; yy <= Math.min(bottom, y + step - 1); yy++) for (let x = left; x <= right; x++) if (pixels[(yy * 256 + x) * 4 + 3] > 100) { l = Math.min(l, x); r = Math.max(r, x); }
      if (r >= l) bands.push({ left: l - left, right: r - left + 1, top: y - top, bottom: Math.min(bottom + 1, y + step) - top });
    }
    output.set(kind, { canvas, bands });
  }
  renderer?.dispose(); renderer?.forceContextLoss();
  return output;
}
