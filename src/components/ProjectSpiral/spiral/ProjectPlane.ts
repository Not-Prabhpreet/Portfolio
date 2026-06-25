import {
  DoubleSide,
  Mesh,
  type PlaneGeometry,
  ShaderMaterial,
  type Texture,
  Uniform,
  Vector2,
} from "three";
import type { Project } from "../projects";
import type { Controls } from "./Controls";
import { easeFactor, lerp } from "./math";
import { fragmentShader, vertexShader } from "./shaders";

/**
 * One textured card on the cylinder. 1:1 port of the reference's ProjectPlane
 * (see CARD-ANIMATION-SPEC.md §2 & §5).
 */
export class ProjectPlane extends Mesh<PlaneGeometry, ShaderMaterial> {
  readonly project: Project;

  // --- constants (verbatim from source) ---
  private readonly baseScaleX = 1.7;
  private readonly baseScaleY = 1;
  private readonly verticalGap = 0.62;
  private readonly angleGap = 0.95;
  private readonly baseRadius = 2;

  private readonly index: number;
  private readonly projectsCount: number;
  private readonly centerIndex: number;
  private readonly controls: Controls;

  isHovered = false;
  private hoverProgress = 0;
  private hoverTarget = 0;
  private isHidden = true;
  hiddenProgress = 1;
  private hiddenTarget = 1;

  constructor(
    index: number,
    project: Project,
    projectsCount: number,
    geometry: PlaneGeometry,
    texture: Texture,
    controls: Controls,
  ) {
    const material = new ShaderMaterial({
      uniforms: {
        uTexture: new Uniform(texture),
        uColorStrength: new Uniform(0),
        uZoom: new Uniform(1),
        uPlaneSizes: new Uniform(new Vector2(1.7, 1)),
        uImageSizes: new Uniform(
          new Vector2(texture.image.width, texture.image.height),
        ),
        uRevealProgress: new Uniform(0),
        uScrollSpeed: new Uniform(0),
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      side: DoubleSide,
    });

    super(geometry, material);

    this.index = index;
    this.project = project;
    this.projectsCount = projectsCount;
    this.centerIndex = Math.floor(projectsCount / 2);
    this.controls = controls;
    this.scale.set(this.baseScaleX, this.baseScaleY, 1);
  }

  reveal() {
    this.isHidden = false;
    this.hiddenTarget = 0;
  }

  hide() {
    this.isHidden = true;
    this.hiddenTarget = 1;
  }

  setHovered(v: boolean) {
    this.isHovered = v;
    this.hoverTarget = v ? 1 : 0;
  }

  update(delta: number) {
    const g = this.isHidden ? 1.5 : -1.5;
    const hoverK = this.isHovered ? 0.09 : 0.07;
    this.hoverProgress = lerp(
      this.hoverProgress,
      this.hoverTarget,
      easeFactor(hoverK, delta, 0.2),
    );
    this.hiddenProgress = lerp(
      this.hiddenProgress,
      this.hiddenTarget,
      easeFactor(0.05, delta, 0.15),
    );

    let n = this.index - this.controls.scrollOffset;
    n = ((n % this.projectsCount) + this.projectsCount) % this.projectsCount;
    const b = n - this.centerIndex;

    const u = b * this.verticalGap - 0.8 - this.hiddenProgress * g;
    const radius = this.baseRadius * (1 - this.hiddenProgress / 2);
    const v = b * this.angleGap;

    this.position.set(Math.cos(v) * radius, u, Math.sin(v) * radius);
    this.rotation.y = -v + Math.PI / 2;

    const uni = this.material.uniforms;
    uni.uColorStrength.value = 0.55 * this.hoverProgress;
    uni.uZoom.value = 1 + 0.05 * this.hoverProgress;
    uni.uRevealProgress.value =
      (1 - this.hoverProgress * 0.05) * (1 - this.hiddenProgress);
    uni.uScrollSpeed.value = this.controls.wheelDeltaY;
  }

  dispose() {
    this.material.dispose();
  }
}
