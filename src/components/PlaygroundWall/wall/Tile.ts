import {
  type Mesh,
  ShaderMaterial,
  type Texture,
  Uniform,
  Vector2,
  Vector3,
} from "three";
import { tileFragment, tileVertex } from "./postShader";

export type Cell = {
  material: ShaderMaterial;
  meshes: Mesh[]; // the 3×3 replica meshes (for on-screen tests)
  currentSrc: string;
  isVideo: boolean;
  nextSwitchT: number;
  transitioning: boolean;
};

export function createCellMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTexA: new Uniform<Texture | null>(null),
      uHasA: new Uniform(false),
      uRepeatA: new Uniform(new Vector2(1, 1)),
      uOffsetA: new Uniform(new Vector2(0, 0)),
      uTexB: new Uniform<Texture | null>(null),
      uHasB: new Uniform(false),
      uRepeatB: new Uniform(new Vector2(1, 1)),
      uOffsetB: new Uniform(new Vector2(0, 0)),
      uMix: new Uniform(0),
      uHover: new Uniform(0),
      uFlat: new Uniform(new Vector3(0.09, 0.09, 0.09)),
    },
    vertexShader: tileVertex,
    fragmentShader: tileFragment,
  });
}

/** object-fit: cover — maps image aspect vs tile aspect to uRepeat / uOffset (slot A or B). */
export function coverFit(
  material: ShaderMaterial,
  imgAspect: number,
  tileAspect: number,
  slot: "A" | "B" = "A",
) {
  let rx = 1;
  let ry = 1;
  let ox = 0;
  let oy = 0;
  if (imgAspect > tileAspect) {
    rx = tileAspect / imgAspect;
    ox = (1 - rx) / 2;
  } else {
    ry = imgAspect / tileAspect;
    oy = (1 - ry) / 2;
  }
  material.uniforms[`uRepeat${slot}`].value.set(rx, ry);
  material.uniforms[`uOffset${slot}`].value.set(ox, oy);
}
