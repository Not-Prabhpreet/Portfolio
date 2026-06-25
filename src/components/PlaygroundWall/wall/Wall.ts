import {
  Group,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Raycaster,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Uniform,
  Vector2,
  VideoTexture,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import gsap from "gsap";
import type { PlaygroundItem } from "../playgroundItems";
import { Controls } from "./Controls";
import { postFragment, postVertex } from "./postShader";
import { createCellMaterial, coverFit, type Cell } from "./Tile";

// physics constants (PLAYGROUND-WALL-SPEC.md)
const PAN_LERP = 0.08;
const VEL_LERP = 0.4;
const DRIFT = 0.15;
const DIST_MAX = 0.25;
const DIST_DIV = 75;
const DIST_LERP = 0.1;
const BLUR_MAX = 0.07;
const BLUR_DIV = 20;
const BLUR_LERP = 0.07;

// per-tile image-swap timing (seconds)
const SWAP_MIN = 8;
const SWAP_MAX = 18;
const SWAP_DURATION = 0.9;

const isVideoSrc = (src: string) => /\.(mp4|webm|mov)$/i.test(src);

export type WallOptions = {
  reducedMotion?: boolean;
  isTouch?: boolean;
  paused?: boolean;
  onSelect?: (item: PlaygroundItem) => void;
};

export class Wall {
  private canvas: HTMLCanvasElement;
  private items: PlaygroundItem[];
  private itemsBySrc: Map<string, PlaygroundItem>;
  private onSelect?: (item: PlaygroundItem) => void;
  private reducedMotion: boolean;
  private isTouch: boolean;

  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera: OrthographicCamera;
  private gridGroup = new Group();
  private geo = new PlaneGeometry(1, 1);
  private raycaster = new Raycaster();
  private controls: Controls;

  private cells: Cell[] = [];
  private meshes: Mesh[] = [];
  // persistent caches (kept across resize rebuilds, disposed on destroy)
  private texCache = new Map<string, { tex: Texture; aspect: number }>();
  private pending = new Map<string, ((tex: Texture, aspect: number) => void)[]>();
  private videoCache = new Map<string, { video: HTMLVideoElement; tex: VideoTexture }>();
  private srcPool: string[] = [];

  // post pass
  private fbo: WebGLRenderTarget;
  private postScene = new Scene();
  private postCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private post: ShaderMaterial;

  // state
  private width = 0;
  private height = 0;
  private tileW = 280;
  private tileH = 200;
  private tileAspect = 1.4;
  private gap = 28;
  private packW = 1;
  private packH = 1;
  private scrollX = 0;
  private scrollY = 0;
  private targetX = 0;
  private targetY = 0;
  private velocity = 0;
  private zoom = 1;
  private prevZoom = 1;
  private distStrength = 0;
  private radialBlur = 0;
  private dragging = false;
  private autoScroll = false;
  private paused = false;
  private clock = 0;
  private hovered: Cell | null = null;
  private pointerNDC = new Vector2(-9999, -9999);
  private lastFrame = performance.now();
  private raf = 0;
  private destroyed = false;
  private resizeTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    items: PlaygroundItem[],
    options: WallOptions = {},
  ) {
    this.canvas = canvas;
    this.items = items;
    this.itemsBySrc = new Map(items.map((i) => [i.src, i]));
    this.onSelect = options.onSelect;
    this.reducedMotion = options.reducedMotion ?? false;
    this.isTouch = options.isTouch ?? false;
    this.paused = options.paused ?? false;

    this.width = canvas.clientWidth || window.innerWidth;
    this.height = canvas.clientHeight || window.innerHeight;

    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.setClearColor(0xf1ede3, 1);

    this.camera = new OrthographicCamera(
      -this.width / 2,
      this.width / 2,
      this.height / 2,
      -this.height / 2,
      0.1,
      100,
    );
    this.camera.position.z = 10;
    this.scene.add(this.gridGroup);

    const fboScale = Math.min(window.devicePixelRatio, 1);
    this.fbo = new WebGLRenderTarget(this.width * fboScale, this.height * fboScale, {
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      format: RGBAFormat,
    });
    this.post = new ShaderMaterial({
      uniforms: {
        uScene: new Uniform<Texture>(this.fbo.texture),
        uStrength: new Uniform(0),
        uRadialBlur: new Uniform(0),
      },
      vertexShader: postVertex,
      fragmentShader: postFragment(8),
      depthWrite: false,
      depthTest: false,
    });
    this.postScene.add(new Mesh(new PlaneGeometry(2, 2), this.post));

    this.controls = new Controls(canvas, {
      onDrag: (dx, dy) => {
        if (this.paused) return;
        this.targetX += dx;
        this.targetY += dy;
      },
      onDragStart: () => {
        if (this.paused) return;
        this.dragging = true;
      },
      onDragEnd: () => {
        this.dragging = false;
      },
      onPointer: (cx, cy) => {
        if (this.paused) return;
        const rect = this.canvas.getBoundingClientRect();
        this.pointerNDC.x = ((cx - rect.left) / rect.width) * 2 - 1;
        this.pointerNDC.y = -((cy - rect.top) / rect.height) * 2 + 1;
      },
      onTap: (cx, cy) => this.onTap(cx, cy),
    });

    this.sizeTiles();
    this.build();
    window.addEventListener("resize", this.onResize);
    document.addEventListener("visibilitychange", this.onVisibility);
    this.autoScroll = true;
    this.lastFrame = performance.now();
    if (!this.paused) this.render();
  }

  setPaused(paused: boolean) {
    if (paused === this.paused) return;
    this.paused = paused;
    if (paused) {
      cancelAnimationFrame(this.raf);
    } else {
      this.lastFrame = performance.now();
      this.render();
    }
  }

  private sizeTiles() {
    const base = Math.max(220, Math.min(this.width, this.height) * 0.28);
    this.tileW = base;
    this.tileH = base * 0.72;
    this.gap = base * 0.11;
    this.tileAspect = this.tileW / this.tileH;
  }

  private randDelay() {
    return SWAP_MIN + Math.random() * (SWAP_MAX - SWAP_MIN);
  }

  private build() {
    const stepX = this.tileW + this.gap;
    const stepY = this.tileH + this.gap;
    const cols = Math.max(3, Math.ceil(this.width / stepX) + 2);
    const rows = Math.max(3, Math.ceil(this.height / stepY) + 2);
    this.packW = cols * stepX;
    this.packH = rows * stepY;

    const groups = new Map<string, Cell[]>();

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let cx = 0; cx < cols; cx++) {
        const item = this.items[idx % this.items.length];
        idx += 1;
        const x = cx * stepX - this.packW / 2 + stepX / 2;
        const y = r * stepY - this.packH / 2 + stepY / 2;

        const material = createCellMaterial();
        const video = item.type === "video" || isVideoSrc(item.src);
        const cell: Cell = {
          material,
          meshes: [],
          currentSrc: item.src,
          isVideo: video,
          nextSwitchT: this.clock + this.randDelay() + Math.random() * 6,
          transitioning: false,
        };
        this.cells.push(cell);

        for (const ox of [-1, 0, 1]) {
          for (const oy of [-1, 0, 1]) {
            const mesh = new Mesh(this.geo, material);
            mesh.scale.set(this.tileW, this.tileH, 1);
            mesh.position.set(x + ox * this.packW, y + oy * this.packH, 0);
            mesh.userData.cell = cell;
            this.gridGroup.add(mesh);
            this.meshes.push(mesh);
            cell.meshes.push(mesh);
          }
        }

        const arr = groups.get(item.src) ?? [];
        arr.push(cell);
        groups.set(item.src, arr);
      }
    }

    // pool of swappable (image) sources
    this.srcPool = [...groups.keys()].filter((s) => !isVideoSrc(s));

    // initial load into slot A (deduped per src)
    for (const [src, cells] of groups) {
      if (isVideoSrc(src)) {
        this.loadVideo(src, cells);
      } else {
        this.getTexture(src, (tex, aspect) => {
          for (const cell of cells) {
            cell.material.uniforms.uTexA.value = tex;
            cell.material.uniforms.uHasA.value = true;
            coverFit(cell.material, aspect, this.tileAspect, "A");
          }
        });
      }
    }
  }

  private loadVideo(src: string, cells: Cell[]) {
    const cached = this.videoCache.get(src);
    const apply = (tex: VideoTexture, aspect: number) => {
      for (const cell of cells) {
        cell.material.uniforms.uTexA.value = tex;
        cell.material.uniforms.uHasA.value = true;
        coverFit(cell.material, aspect, this.tileAspect, "A");
      }
    };
    if (cached) {
      const v = cached.video;
      v.play().catch(() => {});
      if (v.videoWidth) apply(cached.tex, v.videoWidth / v.videoHeight);
      else
        v.addEventListener("loadeddata", () =>
          apply(cached.tex, v.videoWidth / v.videoHeight),
        );
      return;
    }
    const video = document.createElement("video");
    video.src = src;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.play().catch(() => {});
    const tex = new VideoTexture(video);
    tex.colorSpace = SRGBColorSpace;
    this.videoCache.set(src, { video, tex });
    video.addEventListener("loadeddata", () => {
      if (this.destroyed) return;
      apply(tex, video.videoWidth / video.videoHeight);
    });
  }

  /** load one texture per unique src (cached + de-duped concurrent requests) */
  private getTexture(src: string, cb: (tex: Texture, aspect: number) => void) {
    const c = this.texCache.get(src);
    if (c) {
      cb(c.tex, c.aspect);
      return;
    }
    const waiting = this.pending.get(src);
    if (waiting) {
      waiting.push(cb);
      return;
    }
    this.pending.set(src, [cb]);
    new TextureLoader().load(src, (tex) => {
      if (this.destroyed) return;
      tex.colorSpace = SRGBColorSpace;
      const aspect = tex.image.width / tex.image.height;
      this.texCache.set(src, { tex, aspect });
      const waiters = this.pending.get(src) ?? [];
      this.pending.delete(src);
      for (const w of waiters) w(tex, aspect);
    });
  }

  /** start a pixel-dissolve crossfade of one cell to a new image */
  private swapCell(cell: Cell) {
    if (this.srcPool.length < 2) return;
    let src = cell.currentSrc;
    for (let i = 0; i < 8 && src === cell.currentSrc; i++) {
      src = this.srcPool[Math.floor(Math.random() * this.srcPool.length)];
    }
    if (src === cell.currentSrc) return;

    cell.transitioning = true;
    this.getTexture(src, (tex, aspect) => {
      if (this.destroyed) return;
      const u = cell.material.uniforms;
      u.uTexB.value = tex;
      u.uHasB.value = true;
      coverFit(cell.material, aspect, this.tileAspect, "B");
      u.uMix.value = 0;
      gsap.to(u.uMix, {
        value: 1,
        duration: SWAP_DURATION,
        ease: "power1.inOut",
        onComplete: () => {
          if (this.destroyed) return;
          // promote B -> A
          u.uTexA.value = tex;
          u.uRepeatA.value.copy(u.uRepeatB.value);
          u.uOffsetA.value.copy(u.uOffsetB.value);
          u.uHasA.value = true;
          u.uHasB.value = false;
          u.uMix.value = 0;
          cell.currentSrc = src;
          cell.transitioning = false;
          cell.nextSwitchT = this.clock + this.randDelay();
        },
      });
    });
  }

  /** is any replica of this cell currently within the viewport? */
  private isCellVisible(cell: Cell): boolean {
    const hw = this.width / 2 / this.zoom + this.tileW / 2;
    const hh = this.height / 2 / this.zoom + this.tileH / 2;
    const gx = this.gridGroup.position.x;
    const gy = this.gridGroup.position.y;
    for (const m of cell.meshes) {
      if (
        Math.abs(gx + m.position.x) <= hw &&
        Math.abs(gy + m.position.y) <= hh
      )
        return true;
    }
    return false;
  }

  private onTap(cx: number, cy: number) {
    if (this.paused || !this.onSelect) return;
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new Vector2(
      ((cx - rect.left) / rect.width) * 2 - 1,
      -((cy - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.meshes, false);
    const cell = hits[0]?.object.userData.cell as Cell | undefined;
    if (!cell) return;
    const item = this.itemsBySrc.get(cell.currentSrc);
    if (item) this.onSelect(item);
  }

  private checkHover() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.meshes, false);
    const cell = (hits[0]?.object.userData.cell as Cell) ?? null;
    if (cell !== this.hovered) {
      this.hovered = cell;
      this.canvas.style.cursor = cell ? "pointer" : "grab";
    }
  }

  private render = () => {
    if (this.destroyed || this.paused) return;
    this.raf = requestAnimationFrame(this.render);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.clock += dt;

    // per-tile image swaps — only on-screen tiles, never the hovered one
    if (!this.reducedMotion) {
      for (const cell of this.cells) {
        if (cell.isVideo || cell.transitioning || cell === this.hovered) continue;
        if (this.clock < cell.nextSwitchT) continue;
        if (this.isCellVisible(cell)) this.swapCell(cell);
        else cell.nextSwitchT = this.clock + 1; // re-check soon, once it may be visible
      }
    }

    if (this.autoScroll && !this.isTouch && !this.reducedMotion)
      this.targetY -= DRIFT;

    const px = this.scrollX;
    const py = this.scrollY;
    this.scrollX += (this.targetX - this.scrollX) * PAN_LERP;
    this.scrollY += (this.targetY - this.scrollY) * PAN_LERP;
    const move = Math.hypot(this.scrollX - px, this.scrollY - py);
    this.velocity += (move - this.velocity) * VEL_LERP;

    // camera dolly
    const zt = this.isTouch
      ? 1
      : this.dragging
        ? 0.92
        : 1 - Math.min(this.velocity / 30, 0.1);
    this.zoom += (zt - this.zoom) * (zt > this.zoom ? 0.18 : 0.14);
    if (Math.abs(this.zoom - this.prevZoom) > 1e-4) {
      this.camera.zoom = this.zoom;
      this.camera.updateProjectionMatrix();
      this.prevZoom = this.zoom;
    }

    // modulo wrap
    const a = this.scrollX - Math.round(this.scrollX / this.packW) * this.packW;
    const n = this.scrollY - Math.round(this.scrollY / this.packH) * this.packH;
    this.gridGroup.position.x = a;
    this.gridGroup.position.y = -n;

    // hover
    if (!this.isTouch) this.checkHover();
    for (const c of this.cells) {
      const t = c === this.hovered ? 1 : 0;
      const u = c.material.uniforms.uHover;
      u.value += (t - u.value) * 0.15;
    }

    // render scene -> fbo
    this.renderer.setRenderTarget(this.fbo);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);

    // post strengths from velocity
    if (this.isTouch || this.reducedMotion) {
      this.post.uniforms.uStrength.value = 0;
      this.post.uniforms.uRadialBlur.value = 0;
    } else {
      const dTar = Math.min(this.velocity / DIST_DIV, DIST_MAX);
      this.distStrength += (dTar - this.distStrength) * DIST_LERP;
      this.post.uniforms.uStrength.value = this.distStrength;
      const bTar = Math.min(this.velocity / BLUR_DIV, BLUR_MAX);
      this.radialBlur += (bTar - this.radialBlur) * BLUR_LERP;
      this.post.uniforms.uRadialBlur.value = this.radialBlur;
    }

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCam);
  };

  private clearGrid() {
    for (const cell of this.cells) {
      gsap.killTweensOf(cell.material.uniforms.uMix);
      cell.material.dispose();
    }
    for (const mesh of this.meshes) this.gridGroup.remove(mesh);
    this.meshes = [];
    this.cells = [];
    this.hovered = null;
  }

  private onResize = () => {
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      this.width = this.canvas.clientWidth || window.innerWidth;
      this.height = this.canvas.clientHeight || window.innerHeight;
      this.renderer.setSize(this.width, this.height, false);
      this.camera.left = -this.width / 2;
      this.camera.right = this.width / 2;
      this.camera.top = this.height / 2;
      this.camera.bottom = -this.height / 2;
      this.camera.updateProjectionMatrix();
      const s = Math.min(window.devicePixelRatio, 1);
      this.fbo.setSize(this.width * s, this.height * s);
      this.clearGrid();
      this.sizeTiles();
      this.build();
    }, 200);
  };

  private onVisibility = () => {
    const hidden = document.hidden;
    for (const { video } of this.videoCache.values()) {
      if (hidden) video.pause();
      else video.play().catch(() => {});
    }
  };

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.resizeTimer);
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.controls.destroy();
    this.clearGrid();
    for (const { tex } of this.texCache.values()) tex.dispose();
    for (const { video, tex } of this.videoCache.values()) {
      video.pause();
      video.src = "";
      tex.dispose();
    }
    this.texCache.clear();
    this.videoCache.clear();
    this.geo.dispose();
    this.fbo.dispose();
    this.post.dispose();
    this.renderer.dispose();
  }
}
