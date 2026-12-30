'use client';
import { useEffect, useRef } from 'react';
import { moonPreviewTexturePath, texturePath } from '../lib/texture-quality';
import {
  moonLightDirection,
  projectDiscTexture,
  shadeDisc,
} from '../lib/moon-disc';

const textures = new Map<string, Promise<ImageData>>();
function discTexture(src: string) {
  const cached = textures.get(src);
  if (cached) return cached;
  const pending = new Promise<ImageData>((resolve, reject) => {
    const image = new Image();
    // Match Three.js ImageLoader so the card and the globe share one request.
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Disc texture canvas unavailable');
        context.drawImage(image, 0, 0);
        resolve(context.getImageData(0, 0, canvas.width, canvas.height));
      } catch (error) {
        reject(error);
      }
    };
    image.onerror = () => reject(new Error('Disc texture unavailable'));
    image.src = src;
  }).catch((error: unknown) => {
    textures.delete(src);
    throw error;
  });
  textures.set(src, pending);
  return pending;
}

/** Textured sphere with phase-derived sunlight, in the almanac's north-up view.
 * A southern view rotates both the surface and the light, never mirrors maria.
 * Decorative: adjacent text already describes the phase.
 */
export default function MoonPhaseDisc({
  elongation,
  phaseAngle = Math.abs(180 - (((elongation % 360) + 360) % 360)),
  size = 104,
  flip = false,
  light,
}: {
  elongation: number;
  phaseAngle?: number;
  size?: number;
  flip?: boolean;
  light?: readonly [number, number, number];
}) {
  const waxing = ((elongation % 360) + 360) % 360 < 180;
  return (
    <PhaseDisc
      size={size}
      flip={flip}
      light={light ?? moonLightDirection(phaseAngle, waxing)}
    />
  );
}

export function PhaseDisc({
  size,
  flip,
  light: [sx, sy, sz],
  earth,
}: {
  size: number;
  flip?: boolean;
  light: readonly [number, number, number];
  earth?: { latitude: number; longitude: number; label: string };
}) {
  const isEarth = !!earth;
  const src = isEarth
    ? '/textures/2k_earth_daymap.jpg'
    : moonPreviewTexturePath;
  const latitude = earth?.latitude ?? 0;
  const longitude = earth?.longitude ?? 0;
  const canvas = useRef<HTMLCanvasElement>(null);
  const projection = useRef<ReturnType<typeof projectDiscTexture> | null>(null);
  useEffect(() => {
    let live = true;
    const target = canvas.current;
    if (!target) return;
    void discTexture(src)
      .catch((error: unknown) => {
        if (isEarth) throw error;
        return discTexture(texturePath('moon', false, 2048));
      })
      .then((texture) => {
        if (!live) return;
        const resolution = Math.ceil(
          size * Math.min(window.devicePixelRatio || 1, 2),
        );
        if (isEarth || projection.current?.size !== resolution) {
          projection.current = projectDiscTexture(
            texture,
            resolution,
            latitude,
            longitude,
          );
        }
        const context = target.getContext('2d');
        if (!context) return;
        target.width = target.height = resolution;
        context.putImageData(
          new ImageData(
            shadeDisc(
              projection.current,
              [sx, sy, sz],
              isEarth ? 0.055 : undefined,
            ),
            resolution,
            resolution,
          ),
          0,
          0,
        );
      })
      .catch(() => {
        // Keep the dark disc if texture loading fails; a later update can retry.
      });
    return () => {
      live = false;
    };
  }, [src, size, latitude, longitude, sx, sy, sz, isEarth]);
  return (
    <canvas
      ref={canvas}
      className="moon-disc"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        transform: flip ? 'rotate(180deg)' : undefined,
      }}
      aria-hidden={earth ? undefined : true}
      role={earth ? 'img' : undefined}
      aria-label={earth?.label}
    />
  );
}
