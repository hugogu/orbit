import * as THREE from 'three';
import {
  moonPreviewTexturePath,
  texturePath,
  shouldLoadHighResolution,
  type TextureQuality,
} from '../lib/texture-quality';
type Slot = {
  name: string;
  apply: (texture: THREE.Texture) => void;
  clear?: () => void;
  lazy: boolean;
  preload: boolean;
  previewPath?: string;
  retainOnNavigation: boolean;
  colorSpace: THREE.ColorSpace;
  path: string;
  loadedPath: string;
  texture: THREE.Texture | null;
  version: number;
  downgradeTimer: ReturnType<typeof setTimeout> | null;
  navigationHold: boolean;
  requestedByVisibility: boolean;
};
const navigationTextureHoldMs = 8000;
const preloadConcurrency = 2;
const retryDelayMs = 3000;
export type RegisterOptions = {
  /** Defer loading until this map is needed. */
  lazy?: boolean;
  /** Keep opt-in maps out of the idle preload queue. */
  preload?: boolean;
  /** Show a lightweight preview while the regular surface map downloads. */
  previewPath?: string;
  /** Keep a visited surface attached at standard quality after focus moves away. */
  retainOnNavigation?: boolean;
  /** Use `NoColorSpace` for data maps such as normal maps. */
  colorSpace?: THREE.ColorSpace;
  /** Clear the material map when a lazy surface is released. */
  clear?: () => void;
};
export function deferredBodyMap(name: string): RegisterOptions {
  return {
    lazy: true,
    preload: name === 'moon' || name === 'mars',
    previewPath: name === 'moon' ? moonPreviewTexturePath : undefined,
    retainOnNavigation: true,
  };
}

export function createTextureManager(
  renderer: THREE.WebGLRenderer,
  onStatus: (message: string) => void,
) {
  const loader = new THREE.TextureLoader(),
    slots: Slot[] = [];
  const textureCache = new Map<string, THREE.Texture>(),
    cacheRequests = new Set<string>(),
    pendingLoads = new Map<string, Promise<THREE.Texture>>(),
    preloadQueue: string[] = [],
    queuedPreloads = new Set<string>();
  const retryAt = new Map<string, number>();
  const visibleRequests = new Set<string>();
  let disposed = false,
    activePreloads = 0;
  const configure = (
    texture: THREE.Texture,
    colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
  ) => {
    texture.colorSpace = colorSpace;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
  };
  const warm = (texture: THREE.Texture) => {
    const initTexture = (
      renderer as THREE.WebGLRenderer & {
        initTexture?: (value: THREE.Texture) => void;
      }
    ).initTexture;
    if (typeof initTexture !== 'function') return;
    try {
      initTexture.call(renderer, texture);
    } catch {
      // A lost context can make an idle prewarm fail; normal rendering retries it.
    }
  };
  function loadTexture(path: string, cache = false) {
    if (cache) cacheRequests.add(path);
    const cached = textureCache.get(path);
    if (cached) return Promise.resolve(cached);
    const pending = pendingLoads.get(path);
    if (pending) return pending;
    const promise = loader.loadAsync(path);
    pendingLoads.set(path, promise);
    void promise.then(
      (texture) => {
        if (disposed) {
          texture.dispose();
          if (pendingLoads.get(path) === promise) pendingLoads.delete(path);
          return;
        }
        if (cacheRequests.has(path)) {
          configure(texture);
          textureCache.set(path, texture);
          warm(texture);
        }
        if (pendingLoads.get(path) === promise) pendingLoads.delete(path);
      },
      () => {
        if (pendingLoads.get(path) === promise) pendingLoads.delete(path);
      },
    );
    return promise;
  }
  async function request(slot: Slot, path: string) {
    if (slot.path === path || disposed) return;
    if (
      !slot.path &&
      !slot.texture &&
      slot.previewPath &&
      path !== slot.previewPath
    )
      void request(slot, slot.previewPath);
    if (slot.downgradeTimer) {
      clearTimeout(slot.downgradeTimer);
      slot.downgradeTimer = null;
    }
    slot.path = path;
    const version = ++slot.version;
    let texture: THREE.Texture | undefined;
    try {
      texture = await loadTexture(path);
      // Both the preview and the standard map can improve a surface while
      // a higher-resolution request is pending.
      const standardPreview =
        (!slot.texture || slot.loadedPath === slot.previewPath) &&
        version + 1 === slot.version &&
        path ===
          texturePath(slot.name, false, renderer.capabilities.maxTextureSize);
      const preview =
        slot.path !== '' &&
        slot.path !== path &&
        (standardPreview || (!slot.texture && path === slot.previewPath));
      if (disposed || (version !== slot.version && !preview)) {
        if (
          !disposed &&
          !textureCache.has(path) &&
          !slots.some((s) => s.path === path)
        )
          texture.dispose();
        return;
      }
      configure(texture, slot.colorSpace);
      if (cacheRequests.has(path)) {
        textureCache.set(path, texture);
        warm(texture);
      }
      try {
        slot.apply(texture);
      } catch (error) {
        if (!textureCache.has(path)) texture.dispose();
        throw error;
      }
      if (
        slot.texture &&
        slot.texture !== texture &&
        !textureCache.has(slot.loadedPath)
      )
        slot.texture.dispose();
      retryAt.delete(path);
      slot.texture = texture;
      slot.loadedPath = path;
    } catch {
      if (disposed || version !== slot.version) return;
      // Retry a network failure once. Repeating an invalid geometry decode
      // would only waste work. Report a fallback only if recovery fails.
      const retry = !texture && !retryAt.has(path);
      retryAt.set(path, retry ? performance.now() + retryDelayMs : Infinity);
      const fallback = texturePath(
        slot.name,
        false,
        renderer.capabilities.maxTextureSize,
      );
      if (!retry)
        onStatus(
          path === fallback
            ? '部分材质加载失败，可刷新重试。'
            : '高清材质加载失败，已回退到标准画质。',
        );
      if (path !== fallback) void request(slot, fallback);
    }
  }
  function release(slot: Slot) {
    if (!slot.path && !slot.texture) return;
    if (slot.downgradeTimer) {
      clearTimeout(slot.downgradeTimer);
      slot.downgradeTimer = null;
    }
    slot.navigationHold = false;
    slot.requestedByVisibility = false;
    slot.version++;
    retryAt.delete(slot.path);
    slot.path = '';
    if (slot.texture && !textureCache.has(slot.loadedPath))
      slot.texture.dispose();
    slot.texture = null;
    slot.loadedPath = '';
    slot.clear?.();
  }
  function pumpPreloads() {
    while (
      !disposed &&
      activePreloads < preloadConcurrency &&
      preloadQueue.length > 0
    ) {
      const path = preloadQueue.shift()!;
      queuedPreloads.delete(path);
      if (textureCache.has(path)) continue;
      if (pendingLoads.has(path)) {
        cacheRequests.add(path);
        continue;
      }
      activePreloads++;
      void loadTexture(path, true)
        // A failed idle preload can be requested again on selection.
        .catch(() => {})
        .finally(() => {
          activePreloads--;
          pumpPreloads();
        });
    }
  }
  return {
    register(
      name: string,
      apply: Slot['apply'],
      options: RegisterOptions = {},
    ) {
      const slot: Slot = {
        name,
        apply,
        clear: options.clear,
        lazy: !!options.lazy,
        preload: options.preload !== false,
        previewPath: options.previewPath,
        retainOnNavigation: !!options.retainOnNavigation,
        colorSpace: options.colorSpace ?? THREE.SRGBColorSpace,
        path: '',
        loadedPath: '',
        texture: null,
        version: 0,
        downgradeTimer: null,
        navigationHold: false,
        requestedByVisibility: false,
      };
      slots.push(slot);
      if (!slot.lazy)
        void request(
          slot,
          texturePath(name, false, renderer.capabilities.maxTextureSize),
        );
    },
    async loadStandard(this: void, name: string) {
      const slot = slots.find((item) => item.name === name);
      // A focused body may already be loading a higher resolution.
      if (!slot || slot.path || disposed) return;
      await request(
        slot,
        texturePath(name, false, renderer.capabilities.maxTextureSize),
      );
    },
    loadVisible(names: readonly string[]) {
      if (disposed) return;
      for (const name of names) {
        if (visibleRequests.size >= preloadConcurrency) break;
        if (visibleRequests.has(name)) continue;
        const slot = slots.find((item) => item.name === name);
        if (!slot?.lazy || slot.texture) continue;
        const path = texturePath(
          name,
          false,
          renderer.capabilities.maxTextureSize,
        );
        if (slot.path) {
          const retry = retryAt.get(path);
          if (
            !slot.requestedByVisibility ||
            retry === undefined ||
            performance.now() < retry
          )
            continue;
          slot.path = '';
        }
        slot.requestedByVisibility = true;
        visibleRequests.add(name);
        void request(slot, path).finally(() => visibleRequests.delete(name));
      }
    },
    preload() {
      if (disposed) return;
      for (const slot of slots) {
        if (!slot.preload) continue;
        const path =
          slot.previewPath ??
          texturePath(slot.name, false, renderer.capabilities.maxTextureSize);
        if (slot.texture && slot.loadedPath === path) {
          textureCache.set(path, slot.texture);
          cacheRequests.add(path);
          warm(slot.texture);
          continue;
        }
        if (textureCache.has(path) || queuedPreloads.has(path)) continue;
        queuedPreloads.add(path);
        preloadQueue.push(path);
      }
      pumpPreloads();
    },
    update(
      quality: TextureQuality,
      focus: string | null,
      compact: boolean,
      saveData: boolean,
      galaxy = true,
      activeTextures: readonly string[] = [],
      deferHighResolution: boolean | 'background' = false,
      visibleTextures: readonly string[] = [],
    ) {
      if (disposed) return;
      const now = performance.now();
      const high = shouldLoadHighResolution(quality, compact, saveData);
      // A texture already sitting at high resolution stays there through a
      // resize; `compact` only gates whether a *new* upgrade should start,
      // not whether an already-paid-for one gets discarded.
      const keepHigh = shouldLoadHighResolution(quality, false, saveData);
      const maxTextureSize = renderer.capabilities.maxTextureSize;
      for (const slot of slots) {
        // The Moon has a compact 4K colour map for Auto. Ultra can still
        // request the full 8K source when the GPU supports it.
        const highSize =
          slot.name === 'moon' && quality === 'auto'
            ? Math.min(4096, maxTextureSize)
            : maxTextureSize;
        const highPath = texturePath(slot.name, true, highSize),
          standardPath = texturePath(
            slot.name,
            false,
            renderer.capabilities.maxTextureSize,
          );
        if (deferHighResolution) slot.navigationHold = true;
        const eligible =
          slot.name === focus ||
          activeTextures.includes(slot.name) ||
          (slot.name === 'stars_milky_way' && galaxy) ||
          (slot.name === 'earth_nightmap' && focus === 'earth_daymap') ||
          (slot.name === 'saturn_ring_alpha' && focus === 'saturn');
        if (eligible) slot.requestedByVisibility = false;
        if (slot.lazy && !eligible) {
          const visited =
            slot.retainOnNavigation &&
            (slot.texture || (slot.path && !slot.requestedByVisibility));
          if (!visited && !textureCache.has(standardPath)) {
            if (!visibleTextures.includes(slot.name)) release(slot);
            continue;
          }
        }
        if (!eligible && highPath !== standardPath) retryAt.delete(highPath);
        const alreadyHigh = slot.path === highPath && highPath !== standardPath;
        const upgrade = eligible && (alreadyHigh ? keepHigh : high);
        if (
          !deferHighResolution &&
          (slot.navigationHold || !!slot.downgradeTimer) &&
          !upgrade &&
          high &&
          slot.path === highPath &&
          highPath !== standardPath
        ) {
          slot.navigationHold = false;
          if (!slot.downgradeTimer) {
            slot.downgradeTimer = setTimeout(() => {
              slot.downgradeTimer = null;
              void request(slot, standardPath);
            }, navigationTextureHoldMs);
          }
          continue;
        }
        if (upgrade && slot.downgradeTimer) {
          clearTimeout(slot.downgradeTimer);
          slot.downgradeTimer = null;
        }
        if (
          deferHighResolution &&
          high &&
          !upgrade &&
          slot.path === highPath &&
          highPath !== standardPath
        )
          continue;
        // `deferHighResolution` only exists to avoid eagerly fetching a
        // *newly*-eligible slot's high-res texture while the user might
        // still be navigating past it. A slot that was already high before
        // this navigation (e.g. the always-eligible galaxy background) has
        // nothing to do with the current selection and must not be forced
        // down and back up on every navigation.
        const deferred =
          deferHighResolution === 'background'
            ? slot.name !== focus
            : deferHighResolution;
        const path =
          upgrade &&
          (alreadyHigh || !deferred) &&
          now >= (retryAt.get(highPath) ?? 0)
            ? highPath
            : standardPath;
        if (slot.path === path) {
          const retry = retryAt.get(path);
          if (retry === undefined || now < retry || pendingLoads.has(path))
            continue;
          slot.path = '';
        }
        void request(slot, path);
      }
    },
    dispose() {
      disposed = true;
      preloadQueue.length = 0;
      queuedPreloads.clear();
      const textures = new Set(textureCache.values());
      slots.forEach((s) => {
        if (s.downgradeTimer) clearTimeout(s.downgradeTimer);
        if (s.texture) textures.add(s.texture);
        s.version++;
      });
      textures.forEach((texture) => texture.dispose());
      textureCache.clear();
      cacheRequests.clear();
      retryAt.clear();
    },
  };
}
