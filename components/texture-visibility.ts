import * as THREE from 'three';

export type TextureVisibilityCandidate = {
  name: string;
  mesh: THREE.Mesh;
  // Saturn's ring mesh starts hidden until its first map is available.
  waitsForTexture?: boolean;
};

export function createTextureVisibility() {
  const projection = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  const sphere = new THREE.Sphere();
  const center = new THREE.Vector3();

  // Read the world matrices produced by the most recent render.
  return (
    camera: THREE.PerspectiveCamera,
    height: number,
    candidates: readonly TextureVisibilityCandidate[],
    minDiameter = 2,
    meshFor = (mesh: THREE.Mesh): THREE.Mesh | null => mesh,
  ) => {
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    const pixelScale = height * camera.projectionMatrix.elements[5];
    const visible: { name: string; diameter: number }[] = [];
    for (const candidate of candidates) {
      const mesh = meshFor(candidate.mesh);
      if (!mesh || (!mesh.visible && !candidate.waitsForTexture)) continue;
      let parent = mesh.parent;
      while (parent?.visible) parent = parent.parent;
      if (parent) continue;

      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      sphere.copy(mesh.geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld);
      if (!frustum.intersectsSphere(sphere)) continue;
      const depth = -center
        .copy(sphere.center)
        .applyMatrix4(camera.matrixWorldInverse).z;
      const diameter =
        (sphere.radius * pixelScale) /
        Math.max(camera.near, depth - sphere.radius);
      if (diameter >= minDiameter)
        visible.push({ name: candidate.name, diameter });
    }
    return visible
      .sort((a, b) => b.diameter - a.diameter)
      .map(({ name }) => name);
  };
}
