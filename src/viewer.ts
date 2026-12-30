import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { MeshData } from './aids';

/** 3D preview: the printed part, plus the held object as a transparent ghost. */
export function createViewer(container: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#eef1f4');
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 3000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  const light = new THREE.DirectionalLight('#ffffff', 1.8);
  light.position.set(1, -2, 3);
  const grid = new THREE.GridHelper(300, 30, '#9aa4b0', '#cfd6de');
  grid.rotation.x = Math.PI / 2;
  scene.add(light, new THREE.HemisphereLight('#ffffff', '#56606b', 1.6), grid);

  const part = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#1565c0', flatShading: true }));
  const ghost = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({ color: '#ff8f00', transparent: true, opacity: 0.35, depthWrite: false, flatShading: true }),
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
    mesh.geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    mesh.geometry.computeVertexNormals();
  };

  return {
    show(data: MeshData, item: MeshData | undefined, reframe: boolean) {
      set(part, data);
      set(ghost, item);
      if (reframe) {
        part.geometry.computeBoundingSphere();
        const { center, radius } = part.geometry.boundingSphere!;
        const distance = (radius * 4.2) / Math.min(1, camera.aspect);
        controls.target.copy(center);
        camera.position.copy(center).add(new THREE.Vector3(-0.7, -1, 0.75).normalize().multiplyScalar(distance));
        controls.update();
      }
      render();
    },
  };
}
