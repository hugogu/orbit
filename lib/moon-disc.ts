/** Forward counterpart to projectDiscTexture, in canvas coordinates from 0 to 1. */
export function projectDiscPoint(
  latitude: number,
  longitude: number,
  centerLatitude = 0,
  centerLongitude = 0,
) {
  const radians = Math.PI / 180;
  const lat = latitude * radians;
  const lon = (longitude - centerLongitude) * radians;
  const tilt = centerLatitude * radians;
  const north = Math.sin(lat);
  const forward = Math.cos(lat) * Math.cos(lon);
  const depth = north * Math.sin(tilt) + forward * Math.cos(tilt);
  if (depth < 0) return null;

  const x = Math.cos(lat) * Math.sin(lon);
  const y = north * Math.cos(tilt) - forward * Math.sin(tilt);
  return { x: (1 + x) / 2, y: (1 - y) / 2 };
}

/** Orthographic projection centred on the given east longitude and latitude. */
export function projectDiscTexture(
  texture: { width: number; height: number; data: Uint8ClampedArray },
  size: number,
  latitude = 0,
  longitude = 0,
) {
  const albedo = new Float32Array(size * size * 3);
  const normals = new Float32Array(size * size * 3);
  const coverage = new Float32Array(size * size);
  const radius = size / 2;
  const sin = Math.sin((latitude * Math.PI) / 180);
  const cos = Math.cos((latitude * Math.PI) / 180);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = (col + 0.5 - radius) / radius;
      const y = (radius - row - 0.5) / radius;
      const distance = Math.hypot(x, y);
      const pixel = row * size + col;
      coverage[pixel] = Math.max(0, Math.min(1, (1 - distance) * radius + 0.5));
      if (!coverage[pixel]) continue;
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      normals.set([x, y, z], pixel * 3);
      // Tilt the surface toward the sub-observer latitude, leaving the
      // normals in screen coordinates for lighting. Wrap at the date line.
      const u =
        0.5 +
        longitude / 360 +
        Math.atan2(x, z * cos - y * sin) / (2 * Math.PI);
      const v =
        Math.acos(Math.max(-1, Math.min(1, y * cos + z * sin))) / Math.PI;
      const tx = Math.min(
        texture.width - 1,
        Math.floor((u - Math.floor(u)) * texture.width),
      );
      const ty = Math.min(texture.height - 1, Math.floor(v * texture.height));
      for (let channel = 0; channel < 3; channel++) {
        const srgb =
          texture.data[(ty * texture.width + tx) * 4 + channel] / 255;
        albedo[pixel * 3 + channel] =
          srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
      }
    }
  }
  return { size, albedo, normals, coverage };
}

/** Sun–Moon–Earth angle: 0 at full Moon, 180 at new Moon. */
export function moonLightDirection(phaseAngle: number, waxing: boolean) {
  const angle = (phaseAngle * Math.PI) / 180;
  return [Math.sin(angle) * (waxing ? 1 : -1), 0, Math.cos(angle)] as const;
}

export function shadeDisc(
  projection: ReturnType<typeof projectDiscTexture>,
  [sx, sy, sz]: readonly [number, number, number],
  ambient = 0.006,
) {
  const { size, albedo, normals, coverage } = projection;
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let pixel = 0; pixel < coverage.length; pixel++) {
    if (!coverage[pixel]) continue;
    const sunlight = Math.max(
      0,
      normals[pixel * 3] * sx +
        normals[pixel * 3 + 1] * sy +
        normals[pixel * 3 + 2] * sz,
    );
    // An illustrative ambient floor keeps the unlit limb legible.
    const light = ambient + (1 - ambient) * sunlight;
    for (let channel = 0; channel < 3; channel++) {
      const linear = albedo[pixel * 3 + channel] * light;
      const srgb =
        linear <= 0.0031308
          ? linear * 12.92
          : 1.055 * linear ** (1 / 2.4) - 0.055;
      pixels[pixel * 4 + channel] = srgb * 255;
    }
    pixels[pixel * 4 + 3] = coverage[pixel] * 255;
  }
  return pixels;
}
