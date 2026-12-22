/* The Uno, the ESP32 and the Raspberry Pi 5: detailed models (src/assets/boards), at real size in millimetres, in plain matte colours with thin lines along their edges.
   Each clickable part is a group named by its id in src/data/boards.ts (the Pi's are in src/data/pi.ts), and everything else is in a group called "board". Within a group, "_solid" is
   the part, "_edges" its lines, and "_print" the lettering and tracks, which are too flat for lines or a shadow. */
import * as T from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import esp32Url from '../assets/boards/esp32.glb?url';
import piUrl from '../assets/boards/pi.glb?url';
import unoUrl from '../assets/boards/uno.glb?url';
import type { BoardId } from '../types';

export type ModelId = BoardId | 'pi';
const URLS: Record<ModelId, string> = { uno: unoUrl, esp32: esp32Url, pi: piUrl };
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const loads: Partial<Record<ModelId, Promise<T.Object3D>>> = {};
const failed = new Set<ModelId>();
/** Downloads a board's model once. React asks again on every render, so a failed download keeps its error until forgetFailedBoards(). */
export function loadBoard(id: ModelId): Promise<T.Object3D> {
  return loads[id] ??= loader.loadAsync(URLS[id]).then(
    gltf => gltf.scene.children[0],
    () => { failed.add(id); throw new Error('Failed to fetch the 3D model of the board'); },
  );
}
/** Lets "Try again" download afresh. */
export function forgetFailedBoards() { failed.forEach(id => delete loads[id]); failed.clear(); }

/** The lights on the boards: the one the sketch drives, off and on, and the power light that is always on. */
const LIGHTS: Record<ModelId, { off: number; on: number; power?: string; powerColor?: number }> = {
  uno: { off: 0x7a5a1c, on: 0xffa51a, power: 'leds_on', powerColor: 0x2fe06a },
  esp32: { off: 0x2c4f7a, on: 0x2a8cff, power: 'leds_power', powerColor: 0xff3a2c },
  pi: { off: 0x6d7468, on: 0x2fe06a },   // one light for everything, green or red
};

const EDGE = 0x14181d;

export interface BoardModel {
  group: T.Group;
  parts: Record<string, T.Object3D>;
  /** Where each part's label sits: just above its middle. */
  hot: Record<string, T.Vector3>;
  /** How bright the light is, and its colour when that is not its usual one. */
  setLed(v: number, color?: number): void;
  highlight(id: string | null): void;
}
export function buildBoard(id: ModelId, model: T.Object3D, highlightColor: number): BoardModel {
  const group = new T.Group(), root = model.clone(true), parts: BoardModel['parts'] = {}, hot: BoardModel['hot'] = {}, tint = new T.Color(highlightColor);
  const { off, on, power, powerColor } = LIGHTS[id], paints: { part: string; m: T.MeshLambertMaterial; color: T.Color }[] = [];
  const led = new T.MeshBasicMaterial(), dark = new T.Color(off), bright = new T.Color(on);
  const halo = new T.Mesh(new T.SphereGeometry(2.4, 20, 14), new T.MeshBasicMaterial({ color: on, transparent: true, depthWrite: false }));
  halo.raycast = () => {};
  group.add(root); group.updateMatrixWorld(true);
  for (const part of root.children) {
    part.traverse(o => {
      if (o instanceof T.LineSegments) { o.material = new T.LineBasicMaterial({ color: EDGE, transparent: true, opacity: 0.55 }); o.raycast = () => {}; return; }
      if (!(o instanceof T.Mesh)) return;
      if (o.name === 'leds_builtin') { o.material = led; new T.Box3().setFromObject(o).getCenter(halo.position); return; }
      if (o.name === power) { o.material = new T.MeshBasicMaterial({ color: powerColor }); return; }
      const color = (o.material as T.MeshStandardMaterial).color.clone().convertLinearToSRGB(), m = new T.MeshLambertMaterial({ color });   // the bench works in screen colours (see Scene.tsx)
      o.material = m; paints.push({ part: part.name, m, color });
      o.castShadow = !/_print/.test(o.name + o.parent!.name);
    });
    if (part.name === 'board') continue;
    part.userData.pick = part.name; parts[part.name] = part;
    const box = new T.Box3().setFromObject(part.getObjectByName('leds_builtin') ?? part);
    hot[part.name] = box.getCenter(new T.Vector3()).setY(box.max.y + 1);
  }
  group.add(halo);
  const setLed = (v: number, color = on) => { bright.setHex(color); halo.material.color.setHex(color); led.color.copy(dark).lerp(bright, v); halo.material.opacity = v * 0.35; halo.visible = v > 0; };
  setLed(0);
  return {
    group, parts, hot, setLed,
    highlight(part) { paints.forEach(p => { p.m.color.copy(p.color); if (p.part === part) p.m.color.lerp(tint, 0.5); }); },
  };
}
