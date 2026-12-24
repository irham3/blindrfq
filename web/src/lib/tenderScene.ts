import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import gsap from "gsap";
import { FLOOR, BUYERS, PAINT, YOURS, bidsWith, money, weigh, type Seat } from "./tender";

const DISPLAY = '"Hepta Slab Variable", serif';
const INK = "#2a0c0d";
const PAPER = "#fff6e4";
const BOX = { w: 1.3, h: 1.12, d: 1.0 };
const SHUTTER_DOWN = -4.3;
const COLUMNS = [-2.28, -0.76, 0.76, 2.28];

interface LockBox {
  group: THREE.Group;
  door: THREE.Group;
  lock: THREE.Group;
  setSlip: (lines: string[]) => void;
}

function drawn(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, pen: canvas.getContext("2d")! };
}

/** A flat plate with a real logo on it. It takes no light, so the brand's own colours stay as they are. */
function logoPlate(file: string, ground: string, width: number, height: number, logoWidth: number) {
  const { texture, pen } = drawn(1024, Math.round((1024 * height) / width));
  const { width: w, height: h } = pen.canvas;
  pen.fillStyle = ground;
  pen.fillRect(0, 0, w, h);
  const logo = new Image();
  logo.onload = () => {
    const across = (w * logoWidth) / width;
    const down = (across * logo.naturalHeight) / logo.naturalWidth;
    pen.drawImage(logo, (w - across) / 2, (h - down) / 2, across, down);
    texture.needsUpdate = true;
  };
  logo.src = `/brand/partners/${file}`;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
}

function slipTexture() {
  const { texture, pen } = drawn(512, 330);
  const write = (lines: string[]) => {
    pen.fillStyle = PAPER;
    pen.fillRect(0, 0, 512, 330);
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = INK;
    lines.forEach((line, i) => {
      const main = i === lines.length - 1;
      pen.font = `${main ? 800 : 600} ${main ? 108 : 52}px ${DISPLAY}`;
      pen.fillText(line, 256, lines.length === 1 ? 170 : main ? 210 : 78, 470);
    });
    texture.needsUpdate = true;
  };
  return { texture, write };
}

/** The name on a box door: whose number is inside. */
function plateTexture(above: string, below: string, ground: string, ink: string) {
  const { texture, pen } = drawn(256, 256);
  pen.fillStyle = ground;
  pen.fillRect(0, 0, 256, 256);
  pen.fillStyle = ink;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = `800 46px ${DISPLAY}`;
  pen.fillText(above, 128, below.length > 1 ? 100 : 40, 236);
  pen.font = `800 ${below.length > 1 ? 50 : 170}px ${DISPLAY}`;
  pen.fillText(below, 128, 156, 240);
  return texture;
}

export class TenderScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  private boxes: LockBox[] = [];
  private floorBox: LockBox;
  private beam = new THREE.Group();
  private pans: THREE.Group[] = [];
  private shutter = new THREE.Group();
  private lamps: THREE.MeshStandardMaterial[] = [];
  private bid: THREE.Group;
  private writeBid: (lines: string[]) => void;
  private look = new THREE.Vector3(0, 1.1, 0);
  private eye = new THREE.Vector3(0, 3.1, 12.2);
  private pointer = new THREE.Vector2();
  private sway = { x: 0, y: 0, tilt: 0 };
  private brass = new THREE.MeshStandardMaterial({ color: "#c9973a", metalness: 1, roughness: 0.27 });
  private dark = new THREE.MeshStandardMaterial({ color: "#1b0a0a", roughness: 0.9 });
  private still: boolean;
  private visible = true;
  private timeline?: gsap.core.Timeline;
  private seat: Seat = "outsider";
  private observer: ResizeObserver;
  private watcher: IntersectionObserver;

  private host: HTMLElement;

  constructor(host: HTMLElement, reducedMotion: boolean) {
    this.host = host;
    this.still = reducedMotion;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    host.append(this.renderer.domElement);

    const room = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.5;
    room.dispose();
    const sun = new THREE.DirectionalLight("#fff0d2", 3.1);
    sun.position.set(-6.5, 9, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0004;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -5, far: 30 });
    this.scene.add(sun);

    this.addRoom();
    this.addBalance();
    this.addPlinth();
    this.addShutter();
    BUYERS.forEach((letter, i) => {
      const box = this.lockBox(PAINT[i], plateTexture("BUYER", letter, PAINT[i], i === YOURS ? INK : PAPER));
      box.group.position.set(COLUMNS[i], 0, 0.35 - Math.abs(COLUMNS[i]) * 0.06);
      box.group.rotation.y = -COLUMNS[i] * 0.035;
      this.boxes.push(box);
    });
    this.floorBox = this.lockBox("#3a0f10", plateTexture("SELLER'S", "MINIMUM", "#3a0f10", PAPER));
    this.floorBox.group.position.set(3.2, 1.02, -1.75);
    this.floorBox.group.rotation.y = -0.16;

    const slip = slipTexture();
    this.writeBid = slip.write;
    this.bid = new THREE.Group();
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.56, 0.012),
      new THREE.MeshStandardMaterial({ map: slip.texture, roughness: 0.85 }),
    );
    paper.castShadow = true;
    this.bid.add(paper);
    this.scene.add(this.bid);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.watcher = new IntersectionObserver(([entry]) => (this.visible = entry.isIntersecting));
    this.watcher.observe(host);
    addEventListener("pointermove", this.track);
    gsap.ticker.add(this.frame);
    this.reset(301_200);
  }

  dispose() {
    this.timeline?.kill();
    gsap.killTweensOf([this.eye, this.look, this.sway]);
    gsap.ticker.remove(this.frame);
    removeEventListener("pointermove", this.track);
    this.observer.disconnect();
    this.watcher.disconnect();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  /** Back to an unsealed bid, held above your own box. */
  reset(yours: number) {
    this.timeline?.kill();
    this.fill(yours);
    this.bid.visible = true;
    this.bid.position.set(COLUMNS[YOURS], 1.76, 0.42);
    this.bid.rotation.set(-0.06, 0, 0.05);
    this.bid.scale.setScalar(1);
    this.shutter.position.y = SHUTTER_DOWN;
    [...this.boxes, this.floorBox].forEach((box) => this.close(box));
    this.sway.tilt = 0;
    this.sit("outsider", false);
  }

  setBid(yours: number) {
    this.fill(yours);
    if (!this.still) gsap.fromTo(this.bid.rotation, { z: -0.05 }, { z: 0.05, duration: 0.5, ease: "back.out(3)" });
  }

  drop(done: () => void) {
    const box = this.boxes[YOURS];
    this.play((t) => {
      t.to(this.bid.rotation, { x: 0, z: 0, duration: 0.25 })
        .to(this.bid.position, { y: 1.86, z: box.group.position.z, duration: 0.3, ease: "power2.out" }, 0)
        .to(this.bid.position, { y: 0.55, duration: 0.55, ease: "power2.in" })
        .set(this.bid, { visible: false })
        .fromTo(box.group.scale, { y: 0.95 }, { y: 1, duration: 0.5, ease: "elastic.out(1,0.4)" })
        .fromTo(box.lock.rotation, { z: 0.4 }, { z: 0, duration: 0.7, ease: "elastic.out(1,0.3)" }, "<");
    }, done);
  }

  /** The shutter hides the balance: on the chain nobody can watch the comparison. */
  weigh(done: () => void) {
    this.play((t) => {
      t.to(this.shutter.position, { y: 0, duration: 0.75, ease: "power3.out" });
      this.lamps.forEach((lamp, i) => {
        t.to(lamp, { emissiveIntensity: 2.4, duration: 0.16 }, 0.85 + i * 0.36);
        t.to(this.shutter.rotation, { z: i % 2 ? 0.006 : -0.006, duration: 0.09, yoyo: true, repeat: 1 }, "<");
      });
      t.to(this.shutter.position, { y: SHUTTER_DOWN, duration: 0.7, ease: "power3.in" }, "+=0.35").set(this.lamps, {
        emissiveIntensity: 0,
      });
    }, done);
  }

  /** Opens only what that seat may decrypt in the contract. */
  show(seat: Seat, stage: "bidding" | "sealed" | "settled", yours: number) {
    const { winner, sold } = weigh(bidsWith(yours));
    this.boxes.forEach((box, i) => {
      const mine = seat === "buyer" && i === YOURS && stage !== "bidding";
      box.setSlip([seat === "buyer" ? "Your bid" : "Best bid", money(bidsWith(yours)[i])]);
      const sale = seat === "seller" && stage === "settled" && sold && i === winner;
      this.swing(box, mine || sale);
    });
    this.swing(this.floorBox, seat === "seller");
    this.sit(seat, true);
  }

  private fill(yours: number) {
    bidsWith(yours).forEach((bid, i) => this.boxes[i].setSlip([i === YOURS ? "Your bid" : "Best bid", money(bid)]));
    this.floorBox.setSlip(["Minimum", money(FLOOR)]);
    this.writeBid(["Your bid", money(yours)]);
  }

  private play(build: (t: gsap.core.Timeline) => void, done: () => void) {
    this.timeline?.kill();
    this.timeline = gsap.timeline({ onComplete: done });
    build(this.timeline);
    if (this.still) this.timeline.progress(1);
  }

  private swing(box: LockBox, open: boolean) {
    const time = this.still ? 0 : 0.8;
    gsap.to(box.door.rotation, { y: open ? -1.95 : 0, duration: time, delay: open ? time * 0.45 : 0, ease: "power2.inOut" });
    gsap.to(box.lock.position, { y: open ? 0.18 : 0.36, duration: time * 0.4, ease: "back.out(2)" });
  }

  private close(box: LockBox) {
    gsap.killTweensOf([box.door.rotation, box.lock.position]);
    box.door.rotation.y = 0;
    box.lock.position.y = 0.36;
  }

  private sit(seat: Seat, animate: boolean) {
    this.seat = seat;
    const narrow = this.camera.aspect < 0.95;
    const back = narrow ? 1.18 : 1;
    const places = {
      outsider: { eye: [0, 3.1, 12.2 * back], look: [0, 1.1, 0] },
      seller: { eye: [3.5, 3.3, 11.2 * back], look: [0.5, 1, 0] },
      buyer: { eye: [-2.5, 2.5, 9.4 * back], look: [-0.55, 0.95, 0] },
    }[seat];
    const time = animate && !this.still ? 1.5 : 0;
    gsap.to(this.eye, { x: places.eye[0], y: places.eye[1], z: places.eye[2], duration: time, ease: "power3.inOut" });
    gsap.to(this.look, { x: places.look[0], y: places.look[1], z: places.look[2], duration: time, ease: "power3.inOut" });
  }

  private track = (event: PointerEvent) => {
    this.pointer.set(event.clientX / innerWidth - 0.5, event.clientY / innerHeight - 0.5);
  };

  private frame = (time: number) => {
    if (!this.visible) return;
    if (!this.still) {
      this.sway.x += (this.pointer.x * 0.7 - this.sway.x) * 0.05;
      this.sway.y += (this.pointer.y * 0.35 - this.sway.y) * 0.05;
      this.sway.tilt = Math.sin(time * 0.9) * 0.035 + Math.sin(time * 0.37) * 0.02;
    }
    this.beam.rotation.z = this.sway.tilt;
    this.pans.forEach((pan) => (pan.rotation.z = -this.sway.tilt));
    this.camera.position.set(this.eye.x + this.sway.x, this.eye.y - this.sway.y, this.eye.z);
    this.camera.lookAt(this.look);
    this.renderer.render(this.scene, this.camera);
  };

  /** Shift the picture right (or down on phones) so the headline keeps a calm wall behind it. */
  private resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    if (w < 760 || w / h < 0.95) {
      this.camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(20)) / this.camera.aspect));
      this.camera.fov = Math.min(this.camera.fov, 46);
      if (w >= 700) {
        this.camera.fov = 34;
        this.camera.setViewOffset(w, h, -w * 0.21, -h * 0.02, w, h);
      } else this.camera.setViewOffset(w, h, 0, -h * 0.02, w, h);
    } else {
      this.camera.fov = Math.max(33, 60 / this.camera.aspect);
      this.camera.setViewOffset(w, h, -w * 0.2, -h * 0.07, w, h);
    }
    this.camera.updateProjectionMatrix();
    this.sit(this.seat, false);
  }

  private mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  private addRoom() {
    const cloth = new THREE.MeshStandardMaterial({ color: "#f0dcb4", roughness: 0.75 });
    const table = this.mesh(new RoundedBoxGeometry(44, 0.34, 7, 5, 0.12), cloth, this.scene);
    table.position.set(0, -0.17, -0.9);
    const apron = this.mesh(
      new THREE.BoxGeometry(44, 6, 0.2),
      new THREE.MeshStandardMaterial({ color: "#4a1314", roughness: 0.8 }),
      this.scene,
    );
    apron.position.set(0, -3.3, 2.2);
  }

  private lockBox(color: string, face: THREE.Texture): LockBox {
    const group = new THREE.Group();
    this.scene.add(group);
    const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.25 });
    const wall = 0.07;
    const { w, h, d } = BOX;
    const part = (size: [number, number, number], at: [number, number, number], material: THREE.Material = paint) => {
      const mesh = this.mesh(new RoundedBoxGeometry(...size, 3, 0.03), material, group);
      mesh.position.set(...at);
    };
    part([wall, h, d], [-w / 2, h / 2, 0]);
    part([wall, h, d], [w / 2, h / 2, 0]);
    part([w, h, wall], [0, h / 2, -d / 2]);
    part([w, wall, d], [0, wall / 2, 0]);
    part([w + 0.14, 0.17, d + 0.14], [0, h + 0.05, 0]);
    part([w * 0.68, 0.03, 0.26], [0, h + 0.15, 0], this.brass);
    part([w * 0.56, 0.034, 0.07], [0, h + 0.155, 0], this.dark);
    part([w - 0.1, h - 0.1, 0.02], [0, h / 2, -d / 2 + 0.06], this.dark);

    const slip = slipTexture();
    const paper = this.mesh(
      new THREE.PlaneGeometry(w * 0.8, w * 0.8 * (330 / 512)),
      new THREE.MeshStandardMaterial({ map: slip.texture, roughness: 0.9, emissive: "#ffffff", emissiveMap: slip.texture, emissiveIntensity: 0.35 }),
      group,
    );
    paper.position.set(0, h * 0.5, d / 2 - 0.16);
    paper.rotation.x = -0.08;

    const door = new THREE.Group();
    door.position.set(-w / 2 + 0.03, h / 2, d / 2);
    group.add(door);
    const panel = this.mesh(new RoundedBoxGeometry(w - 0.06, h - 0.08, 0.07, 3, 0.025), paint, door);
    panel.position.x = w / 2 - 0.03;
    const plate = this.mesh(
      new THREE.PlaneGeometry(0.84, 0.84),
      new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 }),
      door,
    );
    plate.position.set(w * 0.37, 0.06, 0.037);
    const hasp = this.mesh(new RoundedBoxGeometry(0.2, 0.42, 0.05, 2, 0.02), this.brass, door);
    hasp.position.set(w - 0.21, 0.02, 0.05);

    const lock = new THREE.Group();
    lock.position.set(w / 2 - 0.18, 0.36, d / 2 + 0.13);
    group.add(lock);
    const shackle = this.mesh(new THREE.TorusGeometry(0.085, 0.022, 10, 24, Math.PI), this.steel(), lock);
    shackle.position.y = 0.1;
    this.mesh(new RoundedBoxGeometry(0.26, 0.23, 0.1, 4, 0.04), this.brass, lock);
    const key = this.mesh(new THREE.CircleGeometry(0.03, 16), this.dark, lock);
    key.position.z = 0.052;
    return { group, door, lock, setSlip: slip.write };
  }

  private steel() {
    return new THREE.MeshStandardMaterial({ color: "#d8d4cc", metalness: 1, roughness: 0.25 });
  }

  private addBalance() {
    const stand = new THREE.Group();
    stand.position.set(-0.1, 0, -1.75);
    this.scene.add(stand);
    const turned = [[0, 0], [0.86, 0], [0.88, 0.1], [0.74, 0.18], [0.3, 0.26], [0.13, 0.42], [0.09, 0.9], [0.15, 1.02], [0.08, 1.16], [0.06, 2.4], [0.12, 2.52], [0.05, 2.66], [0.05, 3.02], [0.12, 3.12], [0.1, 3.24], [0, 3.3]];
    this.mesh(new THREE.LatheGeometry(turned.map(([x, y]) => new THREE.Vector2(x, y)), 48), this.brass, stand);

    this.beam.position.set(0, 2.86, 0.08);
    stand.add(this.beam);
    const arm = new THREE.CatmullRomCurve3(
      [[-1.95, 0], [-1.2, 0.13], [0, 0.2], [1.2, 0.13], [1.95, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0)),
    );
    this.mesh(new THREE.TubeGeometry(arm, 48, 0.052, 12), this.brass, this.beam);
    const hub = this.mesh(new THREE.SphereGeometry(0.15, 24, 16), this.brass, this.beam);
    hub.position.y = 0.18;
    const needle = this.mesh(new THREE.ConeGeometry(0.035, 0.75, 12), this.steel(), this.beam);
    needle.rotation.x = Math.PI;
    needle.position.set(0, -0.28, 0.1);

    const { texture, pen } = drawn(768, 176);
    pen.fillStyle = PAPER;
    pen.fillRect(0, 0, 768, 176);
    pen.fillStyle = INK;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = `800 78px ${DISPLAY}`;
    pen.fillText("BlindRFQ contract", 384, 94, 700);
    const sign = this.mesh(new THREE.BoxGeometry(2.3, 0.53, 0.06), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6 }), stand);
    sign.position.set(0, 4.06, 0.05);
    // BNB Chain sets a minimum of 97 px for its horizontal logo and 15 px for the symbol, so small stages get a bigger symbol.
    const narrow = Math.min(this.host.clientWidth, this.host.clientHeight * 1.6) < 700;
    const chain = narrow
      ? logoPlate("bnb-chain-symbol.svg", INK, 2.3, 0.6, 0.46)
      : logoPlate("bnb-chain-logo.svg", INK, 2.3, 0.44, 1.66);
    chain.position.set(0, narrow ? 3.495 : 3.575, 0.081);
    stand.add(chain);

    for (const side of [-1, 1]) {
      const pan = new THREE.Group();
      pan.position.x = side * 1.95;
      this.beam.add(pan);
      this.pans.push(pan);
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2 + 0.5;
        const foot = new THREE.Vector3(Math.cos(angle) * 0.66, -1.35, Math.sin(angle) * 0.66);
        const chain = new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), foot);
        this.mesh(new THREE.TubeGeometry(chain, 1, 0.014, 6), this.brass, pan);
      }
      const dish = [[0, -0.12], [0.35, -0.1], [0.6, -0.03], [0.74, 0.06], [0.71, 0.07], [0.58, 0], [0, -0.07]];
      const bowl = this.mesh(new THREE.LatheGeometry(dish.map(([x, y]) => new THREE.Vector2(x, y)), 48), this.brass, pan);
      bowl.position.y = -1.38;
    }
  }

  /** Lifts the seller's box above the buyers' row so its label stays readable. */
  private addPlinth() {
    const plinth = this.mesh(
      new RoundedBoxGeometry(1.6, 1.02, 1.3, 3, 0.04),
      new THREE.MeshStandardMaterial({ color: "#f0dcb4", roughness: 0.75 }),
      this.scene,
    );
    plinth.position.set(3.2, 0.51, -1.75);
    plinth.rotation.y = -0.16;
  }

  private addShutter() {
    const { texture, pen } = drawn(1600, 975);
    pen.fillStyle = "#24489e";
    pen.fillRect(0, 0, 1600, 975);
    for (let y = 0; y < 975; y += 50) {
      pen.fillStyle = "rgb(0 0 0 / 14%)";
      pen.fillRect(0, y, 1600, 5);
      pen.fillStyle = "rgb(255 255 255 / 9%)";
      pen.fillRect(0, y + 5, 1600, 4);
    }
    pen.fillStyle = PAPER;
    pen.textAlign = "center";
    pen.font = `800 122px ${DISPLAY}`;
    pen.fillText("Comparing locked bids", 860, 330, 1240);
    pen.font = `500 56px ${DISPLAY}`;
    pen.fillText("The contract never reads a number", 860, 440, 1100);
    const front = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55 });
    const side = new THREE.MeshStandardMaterial({ color: "#1b387d", roughness: 0.55 });
    const panel = this.mesh(new THREE.BoxGeometry(6.4, 3.9, 0.12), side, this.shutter);
    (panel as THREE.Mesh<THREE.BoxGeometry, THREE.Material | THREE.Material[]>).material = [side, side, side, side, front, side];
    panel.position.y = 1.95;
    const zama = logoPlate("zama-logo-black.svg", PAPER, 1.7, 0.5, 1.2);
    zama.position.set(0.24, 1.42, 0.062);
    this.shutter.add(zama);
    for (let i = 0; i < 4; i++) {
      const glass = new THREE.MeshStandardMaterial({ color: "#7a5a1c", emissive: "#ffb92e", emissiveIntensity: 0, roughness: 0.3 });
      const lamp = this.mesh(new THREE.SphereGeometry(0.13, 20, 14), glass, this.shutter);
      lamp.position.set(-0.75 + i * 0.5, 0.72, 0.1);
      this.lamps.push(glass);
    }
    this.shutter.position.set(0.22, SHUTTER_DOWN, 1.1);
    this.scene.add(this.shutter);
  }
}
