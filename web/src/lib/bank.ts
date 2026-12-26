import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { between, clamp, smooth } from "./ease";
import { BUYERS } from "./sale";

const RED = 0xff4a1f;
const NIGHT = 0x0b0c0e;
const SANS = '"Mona Sans Variable", sans-serif';
const MONO = '"Geist Mono Variable", monospace';
/** One box front, and the gap between two. */
const W = 1.72;
const H = 1.3;
const D = 1.7;
const GAP = 0.07;
const FRONT = D / 2;
const KEY_LIGHT = 430;

type Point = readonly [number, number, number];
type Paint<A extends unknown[]> = (pen: CanvasRenderingContext2D, width: number, height: number, ...args: A) => void;

/** Text drawn on a texture. It is painted again only when the text changes. */
class Label<A extends (string | boolean)[]> {
  readonly texture: THREE.CanvasTexture;
  private readonly pen: CanvasRenderingContext2D;
  private readonly paint: Paint<A>;
  private shown = "";

  constructor(width: number, height: number, paint: Paint<A>) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext("2d");
    if (!pen) throw new Error("Canvas is not available");
    this.pen = pen;
    this.paint = paint;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
  }

  write(...args: A) {
    const key = args.join("|");
    if (key === this.shown) return;
    this.shown = key;
    this.paint(this.pen, this.pen.canvas.width, this.pen.canvas.height, ...args);
    this.texture.needsUpdate = true;
  }
}

function platePaint(letter: string): Paint<[string]> {
  return (pen, width, height, text) => {
    const metal = pen.createLinearGradient(0, 0, 0, height);
    metal.addColorStop(0, "#d5d7da");
    metal.addColorStop(1, "#a9acb0");
    pen.fillStyle = metal;
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = "#16171a";
    pen.textBaseline = "middle";
    pen.font = `700 150px ${SANS}`;
    pen.fillText(letter, 34, height / 2 + 10);
    pen.font = `600 82px ${MONO}`;
    pen.fillText(text, 186, height / 2 + 8, width - 200);
  };
}

const slipPaint: Paint<[string, string, boolean]> = (pen, width, height, amount, title, wins) => {
  pen.fillStyle = wins ? "#ff4a1f" : "#dfe1e3";
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = "#14100e";
  pen.font = `600 74px ${SANS}`;
  pen.fillText(title, 56, 128);
  pen.font = `650 190px ${SANS}`;
  pen.fillText(amount, 48, 380, width - 100);
  pen.font = `500 74px ${MONO}`;
  pen.fillText("tUSD", 56, 488);
};

const paperPaint: Paint<[string, boolean]> = (pen, width, height, text, encrypted) => {
  pen.fillStyle = "#e4e6e8";
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = "#16171a";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = encrypted ? `500 62px ${MONO}` : `650 150px ${SANS}`;
  pen.fillText(text, width / 2, height / 2 + 8);
};

/** Long fine scratches, the way brushed steel is finished. */
function brushed(upright: boolean, base: number, spread: number) {
  const side = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("Canvas is not available");
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  pen.fillStyle = `rgb(${base},${base},${base})`;
  pen.fillRect(0, 0, side, side);
  for (let i = 0; i < 15_000; i++) {
    const tone = base + (random() - 0.5) * spread;
    const length = 160 + random() * 420;
    const along = random() * (side + 200) - 200;
    const across = random() * side;
    pen.fillStyle = `rgba(${tone},${tone},${tone},.3)`;
    if (upright) pen.fillRect(across, along, 0.55, length);
    else pen.fillRect(along, across, length, 0.55);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** What the steel reflects: a dark studio with a few soft lamps. */
function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x050506);
  const lamp = (width: number, height: number, at: Point, power: number) => {
    const light = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power * 1.02), side: THREE.DoubleSide }),
    );
    light.position.set(...at);
    light.lookAt(0, 0, 0);
    room.add(light);
  };
  lamp(8, 3, [-2, 7, 3], 11);
  lamp(1.4, 9, [-8, 2, 3], 9);
  lamp(0.9, 8, [8, 2, 4], 7);
  lamp(5, 2.4, [-4, 4.5, 8], 5);
  lamp(1.2, 6, [3.4, 2, 9], 2.6);
  lamp(14, 4, [0, -5, 6], 0.35);
  const maker = new THREE.PMREMGenerator(renderer);
  const { texture } = maker.fromScene(room, 0.025);
  maker.dispose();
  return texture;
}

export interface BidBox {
  plate: Label<[string]>;
  slip: Label<[string, string, boolean]>;
  paper: Label<[string, boolean]>;
  /** How far the door is open, from 0 to 1. */
  open: number;
  /** Lights the inside in vermilion. */
  wins: boolean;
  /** Brightness of the small lamp on the door, and whether it shows a win. */
  lamp: number;
  lampWins: boolean;
  /** The way of a bid through the slot: 0 not there yet, 1 inside. */
  dropped: number;
}

interface BoxParts extends BidBox {
  side: 1 | -1;
  x: number;
  y: number;
  hinge: THREE.Group;
  barrel: THREE.Group;
  inside: THREE.Group;
  glow: THREE.PointLight;
  bulb: THREE.MeshStandardMaterial;
  sheet: THREE.Mesh;
}

export interface Pose {
  yaw: number;
  pitch: number;
  focus: Point;
  zoom: number;
}

export interface Frame {
  /** The part of the canvas to draw in: left, top, width, height. */
  rect: readonly [number, number, number, number];
  /** Where the boxes should fit: centre x, centre y, width, height. */
  spot: readonly [number, number, number, number];
}

/** The same boxes as one person sees them. */
export interface View {
  light: number;
  pose: Pose;
  /** Measured once, then again when the canvas or a `[data-spot]` element beside it changes size. */
  frame: (width: number, height: number) => Frame;
  apply: (boxes: readonly BidBox[]) => void;
}

export interface BankOptions {
  still: boolean;
  onFrame?: (seconds: number) => void;
}

/** Four steel bid boxes on a dark desk, drawn once per view. */
export class Bank {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(24, 1, 0.1, 80);
  private readonly key = new THREE.SpotLight(0xf4f6ff, KEY_LIGHT, 40, 0.52, 0.9, 1.7);
  private readonly boxes: BoxParts[];
  private readonly size = { w: W * 2 + GAP * 3 + 0.28, h: H * 2 + GAP * 3 + 0.4 };
  private readonly views: readonly View[];
  private readonly onFrame?: (seconds: number) => void;
  private readonly watchers: { disconnect: () => void }[];
  private readonly fog = new THREE.Fog(NIGHT, 17, 32);
  private readonly frames = new Map<View, Frame>();
  private width = 0;
  private height = 0;
  private time = 0;
  private last = 0;
  private due = 3;
  private seen = true;
  private paused: boolean;
  private aim = { x: 0, y: 0 };
  private look = { x: 0, y: 0 };

  constructor(canvas: HTMLCanvasElement, views: readonly View[], { still, onFrame }: BankOptions) {
    this.views = views;
    this.onFrame = onFrame;
    this.paused = still;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setScissorTest(true);
    this.scene.background = new THREE.Color(NIGHT);
    this.scene.fog = this.fog;
    this.scene.environment = studio(this.renderer);
    this.lights();
    this.boxes = this.build();

    const resized = new ResizeObserver(() => this.resize());
    resized.observe(canvas);
    for (const spot of canvas.parentElement?.querySelectorAll("[data-spot]") ?? []) resized.observe(spot);
    const visible = new IntersectionObserver(([entry]) => {
      this.seen = entry?.isIntersecting ?? false;
      this.poke();
    });
    visible.observe(canvas);
    this.watchers = [resized, visible];
    this.resize();
    this.renderer.setAnimationLoop((now) => this.tick(now));
  }

  /** Draws for a moment even while motion is paused, so a change can settle. */
  poke() {
    this.due = Math.max(this.due, 90);
  }

  pause(paused: boolean) {
    this.paused = paused;
    this.poke();
  }

  /** Turns the boxes slightly towards the pointer. Both run from -1 to 1. */
  point(x: number, y: number) {
    this.aim = { x, y };
    this.poke();
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    for (const watcher of this.watchers) watcher.disconnect();
    this.renderer.dispose();
  }

  private lights() {
    const { key } = this;
    key.position.set(-5.5, 9, 7.5);
    key.target.position.set(0.3, 1, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = 5;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.camera.near = 4;
    key.shadow.camera.far = 24;
    const rim = new THREE.DirectionalLight(0xdfe6ff, 0.8);
    rim.position.set(7, 4, -5);
    this.scene.add(key, key.target, rim);
  }

  private build(): BoxParts[] {
    const level = brushed(false, 150, 95);
    const upright = brushed(true, 150, 95);
    const steel = (color: number, roughness: number, map: THREE.Texture) =>
      new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, roughnessMap: map, bumpMap: map, bumpScale: 0.1, anisotropy: 0.55 });
    const paint = {
      door: steel(0xb4b8bd, 0.66, level),
      rim: steel(0x8f9398, 0.52, upright),
      shell: steel(0x55585d, 0.72, level),
      inner: steel(0x4a4d52, 0.7, level),
      dark: new THREE.MeshStandardMaterial({ color: 0x0a0a0b, metalness: 0.4, roughness: 0.8 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.2 }),
    };
    const block = (parent: THREE.Object3D, size: Point, at: Point, material: THREE.Material, round = 0) => {
      const shape = round ? new RoundedBoxGeometry(...size, 3, round) : new THREE.BoxGeometry(...size);
      const mesh = new THREE.Mesh(shape, material);
      mesh.position.set(...at);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    const root = new THREE.Group();
    this.scene.add(root);
    const fw = W * 2 + GAP * 3;
    const fh = H * 2 + GAP * 3;
    for (const side of [-1, 1]) {
      block(root, [0.15, fh + 0.3, D + 0.1], [side * (fw / 2 + 0.07), fh / 2 + 0.15, 0], paint.shell, 0.03);
      for (const y of [0.32, fh + 0.12]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 6), paint.chrome);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * (fw / 2 + 0.07), y, FRONT + 0.06);
        root.add(bolt);
      }
    }
    block(root, [fw + 0.3, 0.15, D + 0.1], [0, fh + 0.3, 0], paint.shell, 0.03);
    block(root, [fw + 0.36, 0.2, D + 0.18], [0, 0.1, 0], paint.shell, 0.03);
    block(root, [fw, fh, 0.06], [0, fh / 2 + 0.15, 0.1 - FRONT], paint.dark);
    block(root, [GAP * 1.2, fh, D - 0.1], [0, fh / 2 + 0.2, -0.05], paint.shell);
    block(root, [fw, GAP * 1.2, D - 0.1], [0, 0.2 + GAP * 1.5 + H, -0.05], paint.shell);

    const grain = brushed(false, 170, 60);
    grain.repeat.set(5, 9);
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 40),
      new THREE.MeshStandardMaterial({ color: 0x34363a, roughness: 0.55, metalness: 0.3, roughnessMap: grain }),
    );
    desk.rotation.x = -Math.PI / 2;
    desk.receiveShadow = true;
    this.scene.add(desk);

    return BUYERS.map((letter, index) => {
      const side = index % 2 ? 1 : -1;
      const x = side * (W / 2 + GAP / 2);
      const y = 0.2 + GAP + H / 2 + (index < 2 ? H + GAP : 0);
      const box = new THREE.Group();
      box.position.set(x, y, FRONT);
      root.add(box);
      const hinge = new THREE.Group();
      hinge.position.x = (side * W) / 2;
      box.add(hinge);
      const door = new THREE.Group();
      door.position.x = (-side * W) / 2;
      hinge.add(door);

      block(door, [W, H, 0.1], [0, 0, 0], paint.rim, 0.035);
      block(door, [W - 0.2, H - 0.2, 0.06], [0, 0, 0.045], paint.door, 0.025);
      block(door, [W - 0.16, H - 0.16, 0.03], [0, 0, -0.06], paint.inner, 0.02);
      block(door, [0.98, 0.15, 0.05], [0, H / 2 - 0.27, 0.075], paint.rim, 0.03);
      block(door, [0.82, 0.05, 0.06], [0, H / 2 - 0.27, 0.08], paint.dark, 0.01);

      const lockX = -side * (W / 2 - 0.33);
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.09, 40), paint.chrome);
      lock.rotation.x = Math.PI / 2;
      lock.position.set(lockX, -0.2, 0.11);
      lock.castShadow = true;
      const barrel = new THREE.Group();
      barrel.position.set(lockX, -0.2, 0.16);
      block(barrel, [0.032, 0.13, 0.012], [0, 0, 0], paint.dark);
      const bulb = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0 });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 12), bulb);
      lamp.position.set(lockX, 0.1, 0.085);
      door.add(lock, barrel, lamp);

      const plate = new Label(640, 232, platePaint(letter));
      const plateX = side * (W / 2 - 0.67);
      const name = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3625), new THREE.MeshStandardMaterial({ map: plate.texture, metalness: 0.35, roughness: 0.5 }));
      name.position.set(plateX, -0.2, 0.102);
      door.add(name);
      block(door, [1.04, 0.4, 0.03], [plateX, -0.2, 0.083], paint.rim, 0.015);

      const inside = new THREE.Group();
      box.add(inside);
      const iw = W - 0.04;
      const ih = H - 0.04;
      const depth = D - 0.3;
      const middle = -depth / 2 - 0.06;
      const walls: [Point, Point][] = [
        [[0.03, ih, depth], [-iw / 2, 0, middle]],
        [[0.03, ih, depth], [iw / 2, 0, middle]],
        [[iw, 0.03, depth], [0, -ih / 2, middle]],
        [[iw, 0.03, depth], [0, ih / 2, middle]],
        [[iw, ih, 0.03], [0, 0, -depth - 0.04]],
      ];
      for (const [size, at] of walls) block(inside, size, at, paint.inner).castShadow = false;
      const slip = new Label(900, 560, slipPaint);
      const card = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.86), new THREE.MeshBasicMaterial({ map: slip.texture, toneMapped: false }));
      card.position.set(0, -0.13, -0.34);
      card.rotation.x = -0.09;
      const glow = new THREE.PointLight(RED, 0, 1.7, 1.5);
      glow.position.set(0, 0.3, -0.12);
      inside.add(card, glow);

      const paper = new Label(760, 330, paperPaint);
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.33, 0.008), new THREE.MeshStandardMaterial({ map: paper.texture, roughness: 0.9 }));
      sheet.castShadow = true;
      root.add(sheet);

      return { side, x, y, hinge, barrel, inside, glow, bulb, sheet, plate, slip, paper, open: 0, wins: false, lamp: 0, lampWins: false, dropped: 0 };
    });
  }

  private frame(view: View) {
    const known = this.frames.get(view);
    if (known) return known;
    const frame = view.frame(this.width, this.height);
    this.frames.set(view, frame);
    return frame;
  }

  private resize() {
    this.frames.clear();
    const { clientWidth, clientHeight } = this.renderer.domElement;
    if (!clientWidth || !clientHeight) return;
    this.width = clientWidth;
    this.height = clientHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, clientWidth > 1500 ? 1.25 : 1.75));
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.poke();
  }

  private tick(now: number) {
    const seconds = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.seen || !this.width || (this.paused && this.due <= 0)) return;
    this.due--;
    if (!this.paused) this.time += seconds;
    const follow = Math.min(1, seconds * 4);
    this.look.x += (this.aim.x - this.look.x) * follow;
    this.look.y += (this.aim.y - this.look.y) * follow;
    this.onFrame?.(seconds);
    const sway = Math.sin(this.time * 0.22);
    this.scene.environmentRotation.set(0, sway * 0.5, 0);
    this.key.position.x = -5.5 + sway * 1.6;
    for (const view of this.views) this.draw(view);
  }

  private draw(view: View) {
    view.apply(this.boxes);
    for (const box of this.boxes) this.settle(box);
    const { rect, spot } = this.frame(view);
    const [left, top, width, height] = rect;
    const [x, y, spotWidth, spotHeight] = spot;
    if (width <= 0 || height <= 0 || spotWidth <= 0 || spotHeight <= 0) return;

    const { camera, renderer, scene } = this;
    const { pose } = view;
    const yaw = pose.yaw + this.look.x * 0.09;
    const pitch = pose.pitch - this.look.y * 0.03;
    const tall = (Math.max(this.size.w / spotWidth, this.size.h / spotHeight) * height) / pose.zoom;
    const away = tall / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const [fx, fy, fz] = pose.focus;
    camera.aspect = width / height;
    camera.position.set(fx + Math.sin(yaw) * Math.cos(pitch) * away, fy + Math.sin(pitch) * away, fz + Math.cos(yaw) * Math.cos(pitch) * away);
    camera.lookAt(fx, fy, fz);
    camera.setViewOffset(width, height, width / 2 - (x - left), height / 2 - (y - top), width, height);
    this.fog.near = away + 2;
    this.fog.far = away + 15;
    scene.environmentIntensity = view.light;
    this.key.intensity = KEY_LIGHT * view.light * 1.15;

    const bottom = this.height - top - height;
    renderer.setViewport(left, bottom, width, height);
    renderer.setScissor(left, bottom, width, height);
    renderer.render(scene, camera);
  }

  private settle(box: BoxParts) {
    const open = smooth(clamp(box.open));
    box.hinge.rotation.y = box.side * open * 1.8;
    box.inside.visible = open > 0;
    box.glow.intensity = box.wins ? open * 5 : 0;
    box.barrel.rotation.z = (-Math.PI / 2) * smooth(clamp(box.open * 4));
    box.bulb.emissive.set(box.lampWins ? RED : 0xffffff);
    box.bulb.emissiveIntensity = box.lamp;

    const { sheet, dropped } = box;
    sheet.visible = dropped > 0 && dropped < 1;
    if (!sheet.visible) return;
    const near = smooth(between(dropped, 0, 0.55));
    const through = between(dropped, 0.55, 1) ** 2;
    sheet.scale.setScalar(0.7 + 0.3 * between(dropped, 0, 0.12));
    sheet.rotation.x = (-Math.PI / 2) * near;
    sheet.position.set(box.x, box.y + 0.38 + 0.5 * (1 - near), FRONT + 0.95 - 0.5 * near - 0.72 * through);
  }
}

/** Fonts must be ready before the labels are painted. */
export const loadLabelFonts = () => Promise.all([document.fonts.load(`700 40px ${SANS}`), document.fonts.load(`600 40px ${MONO}`)]);
