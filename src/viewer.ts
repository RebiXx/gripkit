import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MeshData } from './aids';

export type View = 'iso' | 'top' | 'front';

const DIRECTIONS: Record<View, [number, number, number]> = {
  iso: [-0.7, -1, 0.75],
  top: [0, -0.001, 1],
  front: [0, -1, 0.12],
};

/** 3D preview: the printed part, plus the held object as a transparent ghost. */
export function createViewer(container: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 3000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.autoRotateSpeed = 1.6;

  const key = new THREE.DirectionalLight('#ffffff', 2.4);
  key.position.set(120, -180, 320);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -220, right: 220, top: 220, bottom: -220, far: 800 });
  const rim = new THREE.DirectionalLight('#9cc4ff', 1.4);
  rim.position.set(-200, 200, 120);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.ShadowMaterial({ opacity: 0.28 }));
  floor.position.z = -0.05;
  floor.receiveShadow = true;
  const grid = new THREE.GridHelper(400, 40, '#7b8798', '#7b8798');
  grid.rotation.x = Math.PI / 2;
  grid.position.z = -0.1;
  grid.material.transparent = true;
  grid.material.opacity = 0.18;
  scene.add(key, rim, new THREE.HemisphereLight('#ffffff', '#303844', 1.5), floor, grid);

  const material = new THREE.MeshPhysicalMaterial({ color: '#2f7bff', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const part = new THREE.Mesh(new THREE.BufferGeometry(), material);
  part.castShadow = part.receiveShadow = true;
  const ghost = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({ color: '#ff9d1f', transparent: true, opacity: 0.32, depthWrite: false }),
  );
  scene.add(part, ghost);

  const render = () => renderer.render(scene, camera);
  controls.addEventListener('change', render);
  new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  }).observe(container);

  const set = (mesh: THREE.Mesh, data?: MeshData) => {
    mesh.geometry.dispose();
    mesh.geometry = new THREE.BufferGeometry();
    mesh.visible = !!data;
    if (!data) return;
    const raw = new THREE.BufferGeometry();
    raw.setAttribute('position', new THREE.BufferAttribute(data.positions.slice(), 3));
    mesh.geometry = toCreasedNormals(raw, Math.PI / 5); // smooth curves, crisp edges
  };

  function view(name: View) {
    part.geometry.computeBoundingSphere();
    const sphere = part.geometry.boundingSphere;
    if (!sphere) return;
    const distance = (sphere.radius * 4.3) / Math.min(1, camera.aspect);
    controls.target.copy(sphere.center);
    camera.position.copy(sphere.center).add(new THREE.Vector3(...DIRECTIONS[name]).normalize().multiplyScalar(distance));
    controls.update();
    render();
  }

  return {
    view,
    show(data: MeshData, item: MeshData | undefined, reframe: boolean) {
      set(part, data);
      set(ghost, item);
      if (reframe) view('iso');
      render();
    },
    color(value: string) {
      material.color.set(value);
      render();
    },
    spin(on: boolean) {
      controls.autoRotate = on;
      renderer.setAnimationLoop(on ? () => controls.update() : null);
    },
  };
}
