import {
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  WebGLRenderer,
} from "three";
import type { Project } from "../projects";
import { Controls } from "./Controls";
import { ProjectPlane } from "./ProjectPlane";
import { Time } from "./Time";

export type ExperienceOptions = {
  onHover?: (project: Project | null) => void;
  onSelect?: (project: Project) => void;
  idleDrift?: boolean;
};

export class Experience {
  private readonly canvas: HTMLCanvasElement;
  private readonly scene = new Scene();
  private readonly camera: PerspectiveCamera;
  private readonly renderer: WebGLRenderer;
  private readonly raycaster = new Raycaster();
  private readonly controls: Controls;
  private readonly time: Time;
  private readonly geometry = new PlaneGeometry(1, 1, 8, 8);

  private readonly projects: Project[];
  private readonly options: ExperienceOptions;
  private planes: ProjectPlane[] = [];
  private hovered: ProjectPlane | null = null;
  private destroyed = false;

  constructor(
    canvas: HTMLCanvasElement,
    projects: Project[],
    options: ExperienceOptions = {},
  ) {
    this.canvas = canvas;
    this.projects = projects;
    this.options = options;

    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;

    this.camera = new PerspectiveCamera(w < 900 ? 45 : 35, w / h, 0.1, 100);
    this.camera.position.set(0, 0, 8);

    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);

    this.controls = new Controls(canvas, { idleDrift: options.idleDrift });
    this.time = new Time(this.tick);

    window.addEventListener("resize", this.onResize);
    canvas.addEventListener("click", this.onClick);

    this.loadAndBuild();
    this.time.start();
  }

  private loadAndBuild() {
    const loader = new TextureLoader();
    const doubled = [...this.projects, ...this.projects];
    const count = doubled.length;

    // one texture per unique project, shared by both copies
    const textures = new Map<string, Texture>();
    let remaining = this.projects.length;

    this.projects.forEach((p) => {
      loader.load(p.image, (texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        textures.set(p.slug, texture);
        remaining -= 1;
        if (remaining === 0 && !this.destroyed) this.buildPlanes(doubled, count, textures);
      });
    });
  }

  private buildPlanes(doubled: Project[], count: number, textures: Map<string, Texture>) {
    doubled.forEach((p, i) => {
      const texture = textures.get(p.slug)!;
      const plane = new ProjectPlane(i, p, count, this.geometry, texture, this.controls);
      this.planes.push(plane);
      this.scene.add(plane);
    });
    // staggered reveal in groups of 4 (matches source)
    this.planes.forEach((plane, i) => {
      window.setTimeout(() => {
        if (!this.destroyed) plane.reveal();
      }, (i % 4) * 50);
    });
  }

  private checkHover() {
    if (this.controls.isTouchDevice || this.planes.length === 0) return;
    this.raycaster.setFromCamera(this.controls.normalizedMouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.planes, false);
    let next: ProjectPlane | null = null;
    for (const hit of hits) {
      const plane = hit.object as ProjectPlane;
      const facing =
        hit.face!.normal
          .clone()
          .transformDirection(plane.matrixWorld)
          .dot(this.raycaster.ray.direction) < 0;
      if (facing && plane.hiddenProgress < 0.01) {
        next = plane;
        break;
      }
    }
    if (next !== this.hovered) {
      this.hovered?.setHovered(false);
      next?.setHovered(true);
      this.hovered = next;
      this.canvas.style.cursor = next ? "pointer" : "default";
      this.options.onHover?.(next?.project ?? null);
    }
  }

  private onClick = () => {
    if (this.hovered) this.options.onSelect?.(this.hovered.project);
  };

  /** Pause/resume the render loop (used when this section is off-screen). */
  setPaused(paused: boolean) {
    if (paused) this.time.stop();
    else this.time.start();
  }

  /** Fold the cards away (list mode) or unfold them back in (spiral mode). */
  setActive(active: boolean) {
    this.planes.forEach((plane, i) => {
      window.setTimeout(
        () => {
          if (this.destroyed) return;
          if (active) plane.reveal();
          else plane.hide();
        },
        (i % 4) * (active ? 50 : 30),
      );
    });
  }

  private tick = (delta: number) => {
    this.controls.update();
    for (const plane of this.planes) plane.update(delta);
    this.checkHover();
    this.renderer.render(this.scene, this.camera);
  };

  private onResize = () => {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.camera.fov = w < 900 ? 45 : 35;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
  };

  destroy() {
    this.destroyed = true;
    this.time.stop();
    this.controls.destroy();
    window.removeEventListener("resize", this.onResize);
    this.canvas.removeEventListener("click", this.onClick);
    for (const plane of this.planes) {
      this.scene.remove(plane);
      plane.dispose();
    }
    this.planes = [];
    this.geometry.dispose();
    this.renderer.dispose();
  }
}
