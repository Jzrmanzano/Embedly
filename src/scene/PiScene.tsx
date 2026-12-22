/* The Raspberry Pi 5 in 3D, for its lesson: the board, the things that plug into it, and a dot on every part. Loaded only when the lesson opens. */
import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { use, useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef, type RefObject } from 'react';
import * as T from 'three';
import { PI_PART, type Plug } from '../data/pi';
import { buildBoard, loadBoard } from './boardModel';

export { forgetFailedBoards } from './boardModel';

const HILITE = 0xe2572b, GREEN = 0x2fe06a, RED = 0xff3a2c;
const ABOVE = new T.Vector3(-0.42, 0.78, 1).normalize(), BELOW = new T.Vector3(-0.42, -0.78, 1).normalize(), projected = new T.Vector3();
/** How far the board floats above the table, so there is room for the card under it. */
const LIFT = 6;

interface Props {
  selected: string | null;
  plugged: Record<Plug, boolean>;
  light: 'off' | 'green' | 'busy' | 'red';
  under: boolean;
  onPick: (id: string | null) => void;
}

/** A matte solid with lines along its edges, like the board's own parts. */
function block(g: T.Group, w: number, h: number, d: number, x: number, y: number, z: number, color: number) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color }));
  m.position.set(x, y, z); m.castShadow = true;
  m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: 0x14181d, transparent: true, opacity: 0.55 })));
  g.add(m);
}
function cable(g: T.Group, from: T.Vector3, to: T.Vector3, r: number) {
  const mid = from.clone().lerp(to, 0.5); mid.y = from.y;
  const m = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(from, mid, to), 24, r, 10), new T.MeshLambertMaterial({ color: 0x3a4048 }));
  const end = new T.Mesh(new T.SphereGeometry(r, 10, 8), m.material); end.position.copy(to);
  m.castShadow = true; g.add(m, end);
}
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

/** What plugs in, each in its place, and the way it slides out. Places are in the board's millimetres from its middle, its top face at 0. */
function buildPlugs(): { id: Plug; g: T.Group; out: T.Vector3 }[] {
  const card = new T.Group(), screen = new T.Group(), keys = new T.Group(), power = new T.Group();
  block(card, 15, 0.8, 11, -37.5, -2.3, 0, 0x2b3a55);
  block(screen, 9.5, 5.5, 16, -16.7, 1.6, 38, 0x23272e); cable(screen, V(-16.7, 1.6, 46), V(-8, -LIFT + 2, 130), 1.8);
  for (const y of [4.6, 12.2]) { block(keys, 18, 5.4, 11, 55, y, -19, 0x23272e); cable(keys, V(64, y, -19), V(150, -LIFT + 2, y > 6 ? -34 : -10), 1.5); }
  block(power, 10, 6, 16, -31.3, 1.6, 38, 0xe9ecef); cable(power, V(-31.3, 1.6, 46), V(-44, -LIFT + 2, 130), 1.8);
  return [{ id: 'card', g: card, out: V(-1, 0, 0) }, { id: 'screen', g: screen, out: V(0, 0, 1) }, { id: 'keys', g: keys, out: V(1, 0, 0) }, { id: 'power', g: power, out: V(0, 0, 1) }];
}

function Bench({ selected, plugged, light, under, onPick, labels }: Props & { labels: RefObject<HTMLDivElement | null> }) {
  const model = use(loadBoard('pi')), gl = useThree(s => s.gl), size = useThree(s => s.size), camera = useThree(s => s.camera) as T.OrthographicCamera;
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null), still = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const world = useMemo(() => {
    const board = buildBoard('pi', model, HILITE), plugs = buildPlugs().map(p => ({ ...p, t: 0 })), group = new T.Group();
    group.add(board.group, ...plugs.map(p => p.g)); group.position.y = LIFT;
    plugs.forEach(p => { p.g.visible = false; });
    board.hot.sd.set(-43, -2, 0);   // the slot is under the board, so its dot goes at the edge, where the card goes in
    return { group, board, plugs };
  }, [model]);
  useEffect(() => () => world.group.traverse(o => { if (o instanceof T.Mesh || o instanceof T.LineSegments) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }), [world]);
  useEffect(() => { world.board.highlight(selected); }, [world, selected]);

  const fit = () => {   // the board and what plugs into it, as big as the space allows
    const c = V(4, LIFT, 8), h = Math.max(118, 150 / (size.width / size.height)), a = size.width / size.height;
    camera.position.copy(c).addScaledVector(under ? BELOW : ABOVE, 600); camera.zoom = 1;
    camera.left = -h * a / 2; camera.right = h * a / 2; camera.top = h / 2; camera.bottom = -h / 2; camera.near = 1; camera.far = 2000;
    camera.updateProjectionMatrix(); controls.current!.target.copy(c); controls.current!.update();
  };
  useLayoutEffect(fit, [size, under, world]);

  useFrame((_s, dt) => {
    world.board.setLed(light === 'off' ? 0 : light === 'busy' ? (Math.sin(performance.now() / 90) > -0.2 ? 1 : 0.25) : 1, light === 'red' ? RED : GREEN);
    for (const p of world.plugs) {   // plugs slide in and out
      const to = plugged[p.id] ? 1 : 0;
      p.t = still ? to : p.t + Math.sign(to - p.t) * Math.min(Math.abs(to - p.t), dt * 2.6);
      p.g.visible = p.t > 0; p.g.position.copy(p.out).multiplyScalar((1 - p.t) ** 2 * 45);
    }
    for (const el of labels.current?.children ?? []) {   // keep each dot over its part
      const p = projected.copy(world.board.hot[(el as HTMLElement).dataset.part!]).setY(world.board.hot[(el as HTMLElement).dataset.part!].y + LIFT).project(camera);
      (el as HTMLElement).style.transform = `translate(${((p.x * 0.5 + 0.5) * size.width).toFixed(1)}px, ${((-p.y * 0.5 + 0.5) * size.height).toFixed(1)}px)`;
    }
  });
  const partOf = (o: T.Object3D | null): string | null => { for (; o; o = o.parent) if (o.userData.pick) return o.userData.pick; return null; };
  return (
    <>
      <hemisphereLight args={[0xffffff, 0x9aa6b2, 0.46 * Math.PI]} />
      <directionalLight args={[0xffffff, 0.56 * Math.PI]} position={[-70, under ? -150 : 150, 110]} />
      {under && <hemisphereLight args={[0x000000, 0xffffff, 0.3 * Math.PI]} />}
      <directionalLight args={[0xffffff, 0]} position={[180, 400, -140]} castShadow shadow-mapSize={[2048, 2048]} shadow-radius={5} shadow-bias={-0.0004} shadow-camera-left={-120} shadow-camera-right={120} shadow-camera-top={120} shadow-camera-bottom={-120} shadow-camera-far={900} />
      <OrbitControls ref={controls} enableDamping zoomToCursor screenSpacePanning minZoom={0.6} maxZoom={8} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow raycast={() => null}><planeGeometry args={[2000, 2000]} /><shadowMaterial opacity={0.3} /></mesh>
      <primitive
        object={world.group}
        onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (e.delta < 5) onPick(partOf(e.object)); }}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); gl.domElement.style.cursor = partOf(e.object) ? 'pointer' : ''; }}
        onPointerOut={() => { gl.domElement.style.cursor = ''; }}
      />
    </>
  );
}

export default function PiScene(props: Props) {
  use(loadBoard('pi'));   // waited for here, outside the canvas, as in Scene.tsx
  const labels = useRef<HTMLDivElement>(null);
  return (
    <>
      <Canvas orthographic legacy linear flat shadows="percentage" dpr={[1, 2]} gl={{ antialias: true, alpha: true }} camera={{ manual: true }} style={{ position: 'absolute', inset: 0 }}>
        <Bench {...props} labels={labels} />
      </Canvas>
      <div className={props.under ? 'hotlayer under' : 'hotlayer'} ref={labels}>
        {Object.values(PI_PART).map(p => (
          <button key={p.id} type="button" className="hot quiet" data-part={p.id} aria-pressed={props.selected === p.id} aria-label={p.name} onClick={() => props.onPick(p.id)}><span>{p.name}</span></button>
        ))}
      </div>
    </>
  );
}
