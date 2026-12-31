import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, BackSide, DoubleSide, Float32BufferAttribute, Fog, Group, Mesh, MeshBasicMaterial, NearestFilter, PerspectiveCamera,
  PlaneGeometry, Points, PointsMaterial, Raycaster, RepeatWrapping, Scene, Sprite, SpriteMaterial, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3, VideoTexture, WebGLRenderer, type Object3D,
} from "three";
import * as px from "./pixels";
import type { Drawing, Thing } from "@/domain/exhibit";
import * as things from "./things";
import { along, facing, GAP, hang, HIGH, islandAt, lens, looking, PAD, point, RAIL, sailing, walking, WALL, type Pose, type Side } from "./walk";

/** One place on the wall: a picture, or the sign of a stop with something to touch under it. */
export type Place = { src: string; width: number; height: number } | { sign: string; thing: Thing; clip?: string };
export interface HallOptions {
  places: readonly Place[];
  /** What stands on the islands of the boat ride. */
  islands: readonly Drawing[];
  /** The font of the signs. */
  font: string;
  night: boolean;
  side: Side;
  /** No movement of its own, and no gliding between places. */
  still: boolean;
  onPicture(index: number): void;
  /** The thing at this stop was touched. */
  onThing(index: number): void;
  /** Something else was touched. */
  onTouch(what: Extra): void;
  onAway(): void;
}

/** What can be played with anywhere. */
export type Extra = "cat" | "boat" | "lamp" | "water";

const WATER = -1.5;
/** A band along the wall's own curve, from one height and radius to another. */
function band(side: Side, from: number, to: number, a: [r: number, y: number], b: [r: number, y: number], period: number) {
  const steps = Math.ceil((to - from) / 1.2), at: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = from + ((to - from) * i) / steps;
    at.push(...point(s, ...a, side), ...point(s, ...b, side));
    uv.push(s / period, 0, s / period, 1);
    if (i) { const n = i * 2; index.push(n - 2, n - 1, n, n - 1, n + 1, n); }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(at, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** The Corniche in three dimensions. It knows nothing of the page around it: it is told where to stand, and says what was clicked. */
export class Hall {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(54, 1, 0.1, 420);
  private readonly frames: { group: Group; print?: Mesh; size: ReturnType<typeof hang>; asked: boolean }[] = [];
  private readonly stands: { index: number; name: Thing; group: Group; body: Mesh<PlaneGeometry, MeshBasicMaterial>; looks: CanvasTexture[]; arrow: Sprite; busy: number; clip?: { film: HTMLVideoElement; screen: Mesh<PlaneGeometry, MeshBasicMaterial> } }[] = [];
  private readonly ship = new Group();
  private readonly friend = new Sprite(new SpriteMaterial({ alphaTest: 0.5, fog: false }));
  private readonly wave: CanvasTexture[] = [];
  private readonly splashes: { ring: Sprite; fish: Sprite; age: number }[] = [];
  private aboard = 0; private leg: number | null = null; private legTarget = 0; private legAt = 0; private dock = 0;
  private scope = false; private zoom = 0; private goggles = 0; private wired = false;
  private readonly painted: { draw: (m: px.Mood) => HTMLCanvasElement; use: (t: CanvasTexture) => void; repeat?: [number, number]; smooth?: boolean; now?: CanvasTexture }[] = [];
  private readonly nightOnly: Object3D[] = [];
  private readonly boats: { sprite: Sprite; s: number; r: number; speed: number; push: number }[] = [];
  private readonly lamps: { post: Sprite; glow: Sprite; s: number; turned: boolean }[] = [];
  private readonly petals = new Points(new BufferGeometry(), new PointsMaterial({ color: "#f27aa0", size: 0.13 }));
  private party = 0; private night = false;
  private readonly gaze = { x: 0, y: 0, toX: 0, toY: 0 };
  private readonly far = new Group();
  private readonly cat = new Sprite(new SpriteMaterial({ transparent: true, alphaTest: 0.5 }));
  private readonly catLook = new Map<px.CatFrame, CanvasTexture>();
  private readonly loader = new TextureLoader();
  private readonly ray = new Raycaster();
  private sea!: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private index = 0; private target = 0; private catAt = 0; private jump = 0;
  private close: number | null = null; private last = 0; private near = 0;
  private aspect = 1; private size = { w: 1, h: 1 };
  private running = false; private frame = 0; private then = 0; private gone = false;

  constructor(canvas: HTMLCanvasElement, private readonly o: HallOptions) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.build();
    this.light(o.night);
  }

  private paper(draw: (m: px.Mood) => HTMLCanvasElement, material: MeshBasicMaterial | SpriteMaterial, repeat?: [number, number]) {
    this.painted.push({ draw, repeat, use: (t) => { material.map = t; material.needsUpdate = true; } });
    return material;
  }
  private mesh(geometry: BufferGeometry, material: MeshBasicMaterial, parent: Object3D = this.scene) { const m = new Mesh(geometry, material); parent.add(m); return m; }

  private build() {
    const { places, side } = this.o, from = -PAD, to = along(places.length - 1) + PAD, both = { side: DoubleSide };
    this.mesh(band(side, from, to, [WALL, 0], [WALL, HIGH], GAP), this.paper(px.wall, new MeshBasicMaterial(both)) as MeshBasicMaterial);
    this.mesh(band(side, from, to, [WALL - 0.12, HIGH], [WALL + 0.6, HIGH], GAP), this.paper(px.floor, new MeshBasicMaterial(both)) as MeshBasicMaterial);
    this.mesh(band(side, from - 40, to + 40, [WALL, 0], [RAIL, 0], 4), this.paper(px.floor, new MeshBasicMaterial(both)) as MeshBasicMaterial);
    this.mesh(band(side, from - 40, to + 40, [RAIL, WATER], [RAIL, 0], 4), this.paper(px.floor, new MeshBasicMaterial(both)) as MeshBasicMaterial);
    this.mesh(band(side, from - 40, to + 40, [RAIL + 0.1, 0], [RAIL + 0.1, 0.95], 1.2), this.paper(px.rail, new MeshBasicMaterial({ ...both, alphaTest: 0.5 })) as MeshBasicMaterial);

    this.sea = this.mesh(new PlaneGeometry(520, 520, 60, 60), this.paper(px.water, new MeshBasicMaterial(), [70, 70]) as MeshBasicMaterial) as typeof this.sea;
    this.sea.rotation.x = -Math.PI / 2; this.sea.position.y = WATER;

    // The sky and the far bank travel with you, so you never get closer to them.
    const back = { side: BackSide, fog: false, depthWrite: false };
    this.mesh(new CylinderGeometry(200, 200, 150, 48, 1, true), this.paper(px.sky, new MeshBasicMaterial(back), [3, 1]) as MeshBasicMaterial, this.far).position.y = 73;
    const sun = new Sprite(this.paper((m) => px.disc(m.sun), new SpriteMaterial({ fog: false, depthWrite: false })) as SpriteMaterial);
    sun.scale.setScalar(17); sun.position.set(-120 * side, 38, -128);
    const shine = new Sprite(this.paper((m) => px.glow(m.sun, m.night ? 0.25 : 0.45), new SpriteMaterial({ fog: false, depthWrite: false, blending: AdditiveBlending })) as SpriteMaterial);
    shine.scale.setScalar(62); shine.position.copy(sun.position);
    this.far.add(shine, sun);
    const bank = this.mesh(new CylinderGeometry(150, 150, 22, 64, 1, true), this.paper(px.city, new MeshBasicMaterial({ ...back, alphaTest: 0.5 }), [5, 1]) as MeshBasicMaterial, this.far);
    bank.position.y = WATER + 10;
    this.far.children.forEach((c, i) => { c.renderOrder = -10 + i; });
    this.scene.add(this.far);

    const halo = this.paper(() => px.glow("#ffbf66", 0.75), new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false })) as MeshBasicMaterial;
    const shade = new MeshBasicMaterial({ color: "#101f31", transparent: true, opacity: 0.22, depthWrite: false }), arrow = this.paper(px.arrow, new SpriteMaterial({ alphaTest: 0.5, fog: false })) as SpriteMaterial;
    places.forEach((p, i) => ("sign" in p ? this.putUp(p, i, shade, arrow) : this.hangUp(p, i, halo, shade)));
    this.dock = along(Math.max(0, places.findIndex((p) => "sign" in p && p.thing === "boat"))) + 4;
    this.launch();
    for (let s = from + 1.5, i = 0; s < to; s += GAP * 2, i++) {
      const plant = this.mesh(new PlaneGeometry(2.9, 2.2), this.paper((m) => px.flowers(m, 11 + i * 7), new MeshBasicMaterial({ alphaTest: 0.5 })) as MeshBasicMaterial);
      // They hang between two pictures, never over one.
      plant.position.set(...point((Math.round(s / GAP) + 0.5) * GAP, WALL - 0.1, HIGH - 0.95, side)); plant.rotation.y = facing((Math.round(s / GAP) + 0.5) * GAP, side); plant.scale.set(0.62, 1, 1);
    }
    const post = this.paper(px.lamp, new SpriteMaterial({ alphaTest: 0.5 })) as SpriteMaterial, warm = this.paper(() => px.glow("#ffc56b", 0.6), new SpriteMaterial({ blending: AdditiveBlending, depthWrite: false })) as SpriteMaterial;
    for (let s = from - 12; s < to + 14; s += GAP * 2.5) {
      const l = new Sprite(post); l.scale.set(0.98, 3.5, 1); l.position.set(...point(s, RAIL + 0.45, 1.75, side));
      const g = new Sprite(warm); g.scale.setScalar(3); g.position.set(...point(s, RAIL + 0.45, 2.95, side));
      this.lamps.push({ post: l, glow: g, s, turned: false }); this.scene.add(l, g);
    }
    const sail = this.paper(px.felucca, new SpriteMaterial({ alphaTest: 0.5 })) as SpriteMaterial;
    for (const [part, r, speed, scale] of [[0.1, RAIL - 9, 0.5, 6], [0.4, RAIL - 36, 0.36, 7], [0.62, RAIL - 8, 0.62, 5.5], [0.9, RAIL - 40, 0.4, 7]] as const) {
      const sprite = new Sprite(sail);
      sprite.scale.set(scale * 0.78, scale, 1); this.boats.push({ sprite, s: along(places.length) * part, r, speed, push: 0 }); this.scene.add(sprite);
    }
    this.cat.scale.set(0.78, 0.64, 1); this.scene.add(this.cat);
    const roll = px.dice(3);
    this.petals.geometry.setAttribute("position", new Float32BufferAttribute(Array.from({ length: 420 }, (_, i) => (i % 3 === 1 ? roll() * 7 : (roll() - 0.5) * 16)), 3));
    this.petals.visible = false; this.scene.add(this.petals);
  }

  private hangUp({ width, height }: Extract<Place, { src: string }>, i: number, halo: MeshBasicMaterial, shade: MeshBasicMaterial) {
    const size = hang(width, height), group = new Group(), s = along(i);
    group.position.set(...point(s, WALL - 0.08, size.y, this.o.side)); group.rotation.y = facing(s, this.o.side);
    this.nightOnly.push(this.mesh(new PlaneGeometry(size.w + 2.6, size.h + 2.4), halo, group));
    this.mesh(new PlaneGeometry(size.w + 0.2, size.h + 0.2), shade, group).position.set(-0.1, -0.12, 0.01);
    this.mesh(new BoxGeometry(size.w + 0.16, size.h + 0.16, 0.09), new MeshBasicMaterial({ color: "#101f31" }), group).position.z = 0.06;
    this.mesh(new PlaneGeometry(size.w + 0.06, size.h + 0.06), new MeshBasicMaterial({ color: "#fffdf8" }), group).position.z = 0.108;
    const print = this.mesh(new PlaneGeometry(size.w, size.h), new MeshBasicMaterial({ color: "#d9d2c4" }), group); print.position.z = 0.112; print.userData.index = i;
    this.scene.add(group);
    this.frames.push({ group, print, size, asked: false });
  }

  /** The sign of a stop, high on the wall, and the thing that stands under it. */
  private putUp({ sign, thing, clip }: Extract<Place, { sign: string }>, i: number, shade: MeshBasicMaterial, arrow: SpriteMaterial) {
    const { side } = this.o, s = along(i), group = new Group(), stand = new Group(), tall = 2.35;
    group.position.set(...point(s, WALL - 0.08, 3.5, side)); group.rotation.y = facing(s, side);
    this.mesh(new PlaneGeometry(3.1, 1.06), shade, group).position.set(-0.1, -0.12, 0.01);
    const board = new MeshBasicMaterial(); this.mesh(new PlaneGeometry(3, 1.018), board, group).position.z = 0.09;
    this.painted.push({ draw: (m) => things.plaque(sign, this.o.font, m), smooth: true, use: (t) => { board.map = t; board.needsUpdate = true; } });
    stand.position.set(...point(s, WALL - 1.15, 0, side)); stand.rotation.y = facing(s, side);
    const body = this.mesh(new PlaneGeometry(tall, tall), new MeshBasicMaterial({ alphaTest: 0.5, side: DoubleSide }), stand) as Mesh<PlaneGeometry, MeshBasicMaterial>;
    body.position.y = tall / 2; body.userData.index = i;
    const looks: CanvasTexture[] = [];
    for (let f = 0; f < things.FRAMES; f++) this.painted.push({ draw: (m) => things.thing(thing, f, m), use: (t) => { looks[f] = t; if (!f) { body.material.map = t; body.material.needsUpdate = true; } } });
    const point_ = new Sprite(arrow); point_.scale.set(0.34, 0.34, 1); point_.position.y = tall + 0.3; stand.add(point_);
    const entry: (typeof this.stands)[number] = { index: i, name: thing, group: stand, body, looks, arrow: point_, busy: 0 };
    if (thing === "easel" && clip) {
      const film = document.createElement("video"); film.muted = true; film.loop = true; film.playsInline = true; film.preload = "none"; film.src = clip;
      const screen = this.mesh(new PlaneGeometry(tall * 0.5, tall * 0.65), new MeshBasicMaterial({ color: "#ffffff" }), stand) as Mesh<PlaneGeometry, MeshBasicMaterial>;
      screen.position.set(0, tall * (1 - 24.5 / 60), 0.02); screen.visible = false; screen.userData.index = i;
      entry.clip = { film, screen };
    }
    this.scene.add(group, stand);
    this.stands.push(entry);
    this.frames.push({ group, size: { w: 2.9, h: 3.9, y: 2.12 }, asked: true });
  }

  /** The boat you ride in and the islands it passes. */
  private launch() {
    const both = { side: DoubleSide, alphaTest: 0.5 };
    const hull = this.mesh(new PlaneGeometry(4.6, 1.69), this.paper(things.bow, new MeshBasicMaterial(both)) as MeshBasicMaterial, this.ship); hull.position.set(0, -1.02, -2.5); hull.rotation.x = -0.72;
    const sheet = this.mesh(new PlaneGeometry(2.7, 5.4), this.paper(things.sail, new MeshBasicMaterial(both)) as MeshBasicMaterial, this.ship); sheet.position.set(-3.1 * this.o.side, 2.1, -4.4); sheet.rotation.y = 0.35 * this.o.side; sheet.scale.x = this.o.side;
    this.ship.visible = false; this.scene.add(this.ship);
    this.o.islands.forEach((name, i) => {
      const land = new Sprite(this.paper((m) => things.island(name, m), new SpriteMaterial({ alphaTest: 0.5 })) as SpriteMaterial), [x, , z] = islandAt(i, this.dock, this.o.side);
      land.scale.setScalar(4.7); land.position.set(x, WATER + 2.15, z); this.scene.add(land);
    });
    for (const up of [0, 1]) this.painted.push({ draw: (m) => things.friend(m, !!up), use: (t) => { this.wave[up] = t; if (!up) { this.friend.material.map = t; this.friend.material.needsUpdate = true; } } });
    this.friend.scale.set(9, 5.85, 1); this.friend.visible = false; this.friend.renderOrder = -4; this.far.add(this.friend);
    const drop = this.paper(things.ring, new SpriteMaterial({ transparent: true, depthWrite: false })) as SpriteMaterial, jumper = this.paper(things.fish, new SpriteMaterial({ alphaTest: 0.5 })) as SpriteMaterial;
    for (let i = 0; i < 4; i++) { const ring = new Sprite(drop), fish = new Sprite(jumper); ring.visible = fish.visible = false; fish.scale.set(0.9, 0.68, 1); this.scene.add(ring, fish); this.splashes.push({ ring, fish, age: 1 }); }
  }

  /** Pictures are fetched as you come near them. */
  private fetchNear() {
    this.frames.forEach((f, i) => {
      const { print } = f, place = this.o.places[i]!, away = Math.abs(i - this.target);
      if (!print || !("src" in place)) return;
      // A long wall: what is far behind gives its memory back.
      if (f.asked && away > 22) { const m = print.material as MeshBasicMaterial; if (m.map) { m.map.dispose(); m.map = null; m.color.set("#d9d2c4"); m.needsUpdate = true; f.asked = false; } }
      if (f.asked || away > 11) return;
      f.asked = true;
      this.loader.load(place.src, (t: Texture) => {
        if (this.gone) return t.dispose();
        t.colorSpace = SRGBColorSpace; t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
        const m = print.material as MeshBasicMaterial; m.map = t; m.color.set("#ffffff"); m.needsUpdate = true;
        if (!this.running) this.draw();
      }, undefined, () => { f.asked = false; });
    });
  }

  light(night: boolean) {
    const mood = night ? px.NIGHT : px.DAY;
    for (const p of this.painted) {
      p.now?.dispose();
      const t = p.now = new CanvasTexture(p.draw(mood));
      if (!p.smooth) t.magFilter = NearestFilter;
      t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4;
      if (p.repeat) t.repeat.set(...p.repeat);
      p.use(t);
    }
    this.catLook.forEach((t) => t.dispose());
    for (const f of ["sit", "tail", "walk", "step"] as const) { const t = new CanvasTexture(px.cat(f, mood)); t.magFilter = NearestFilter; t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; this.catLook.set(f, t); }
    this.night = night;
    this.nightOnly.forEach((o) => { o.visible = night; });
    this.shine();
    this.air();
    this.draw();
  }

  /** The colour of the distance, or of nothing at all while the headset is on. */
  private air() { const haze = this.wired ? "#0b1626" : (this.night ? px.NIGHT : px.DAY).haze; this.scene.background = new Color(haze); this.scene.fog = new Fog(haze, 26, this.wired ? 70 : 150); }
  /** Through the headset the world is only its lines. */
  private wire(on: boolean) {
    if (this.wired === on) return;
    this.wired = on;
    this.scene.traverse((o) => { const m = (o as Mesh).material; if (m instanceof MeshBasicMaterial && !this.ship.children.includes(o)) m.wireframe = on; });
    this.far.children.forEach((c) => { if (c !== this.friend) c.visible = !on; });
    this.air();
  }

  /** A lamp that was touched does the opposite of the others. */
  private shine() { for (const l of this.lamps) l.glow.visible = this.party > 0 || this.night !== l.turned; }

  /** Where the eyes wander, from −1 to 1 across the screen. */
  gazeAt(x: number, y: number) { this.gaze.toX = x; this.gaze.toY = y; }

  /** Sets the thing at a stop going. */
  use(index: number) {
    const stand = this.stands.find((x) => x.index === index);
    if (!stand) return;
    const { still } = this.o;
    stand.busy = stand.name === "easel" ? 13 : stand.name === "headset" ? 7 : 3.2;
    if (stand.name === "headset" && !still) { this.goggles = 7; this.wire(true); }
    if (stand.name === "telescope") this.peer(!this.scope);
    if (stand.clip && !still) {
      const { film, screen } = stand.clip;
      if (!screen.material.map) { const t = new VideoTexture(film); t.colorSpace = SRGBColorSpace; t.repeat.set(1, 0.98); screen.material.map = t; screen.material.needsUpdate = true; }
      film.currentTime = 0; film.play().then(() => { screen.visible = true; }, () => {});
    }
    if (still) { stand.body.material.map = stand.looks[2]!; this.draw(); }
  }
  /** Looks through the telescope, or stops looking. */
  peer(on: boolean) {
    this.scope = on;
    if (on) {
      // Across the river, and a little ahead.
      const a = along(this.target) / WALL, { side } = this.o, turn = 0.75, c = Math.cos(turn), n = Math.sin(turn);
      this.friend.position.set(-side * (Math.cos(a) * c + Math.sin(a) * n) * 130, 1.3, (Math.sin(a) * c - Math.cos(a) * n) * 130);
      this.friend.visible = true;
    }
    if (this.o.still) { this.zoom = on ? 1 : 0; this.friend.visible = on; this.draw(); }
  }
  get peering() { return this.scope; }

  /** Steps into the boat, `index` islands into its story, or back on land with null. */
  sail(index: number | null) {
    if (index !== null && this.leg === null) this.legAt = index;
    this.leg = index; if (index !== null) this.legTarget = index;
    if (this.o.still) { this.aboard = index === null ? 0 : 1; this.legAt = this.legTarget; this.draw(); }
  }

  private splash(at: Vector3) {
    const s = this.splashes.reduce((a, b) => (b.age > a.age ? b : a));
    s.age = 0; s.ring.position.copy(at); s.ring.position.y = WATER + 0.05; s.fish.position.copy(s.ring.position);
  }

  /** What is on the screen this very moment, for a postcard. */
  photograph() { this.draw(this.then / 1000); return this.renderer.domElement; }

  /** Everything was found: every lamp comes on, the boats set off and the bougainvillea lets go. */
  celebrate() { this.party = 1; this.jump = 1; this.boats.forEach((b) => { b.push = 1; }); this.shine(); this.petals.visible = !this.o.still; if (this.o.still) this.draw(); }

  /** `index` is a picture number, and can be between two. */
  goTo(index: number) { this.target = index; this.fetchNear(); if (this.o.still) { this.index = index; this.draw(); } }
  look(index: number | null) {
    if (index !== null) this.last = index;
    this.close = index;
    if (this.o.still) { this.near = index === null ? 0 : 1; this.draw(); }
  }

  resize(w: number, h: number) {
    if (!w || !h) return;
    this.size = { w, h }; this.aspect = w / h;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.6 : 1.75));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = this.aspect; this.camera.fov = lens(this.aspect);
    this.draw();
  }

  private hit(x: number, y: number) {
    this.ray.setFromCamera(new Vector2((x / this.size.w) * 2 - 1, 1 - (y / this.size.h) * 2), this.camera);
    return this.ray.intersectObjects([...this.frames.flatMap((f) => f.print ?? []), ...this.stands.map((x) => x.body), this.cat, ...this.boats.map((b) => b.sprite), ...this.lamps.map((l) => l.post), this.sea], false)[0] ?? null;
  }
  /** Whether there is something to click at this point of the canvas. */
  over(x: number, y: number) { const o = this.hit(x, y)?.object; return !!o && o !== this.sea; }
  click(x: number, y: number) {
    if (this.scope) return this.o.onAway();
    const hit = this.hit(x, y), o = hit?.object, boat = this.boats.find((b) => b.sprite === o), lamp = this.lamps.find((l) => l.post === o);
    if (o === this.cat) { this.jump = 1; this.o.onTouch("cat"); }
    else if (boat) { boat.push = 1; this.o.onTouch("boat"); }
    else if (lamp) { lamp.turned = !lamp.turned; this.shine(); this.o.onTouch("lamp"); }
    else if (typeof o?.userData.index === "number") (this.stands.some((x) => x.body === o) ? this.o.onThing : this.o.onPicture)(o.userData.index);
    else if (o === this.sea && this.close === null) { if (!this.o.still) this.splash(hit!.point); this.o.onTouch("water"); }
    else this.o.onAway();
  }

  start() { if (!this.running && !this.gone) { this.running = true; this.then = performance.now(); this.frame = requestAnimationFrame(this.tick); } }
  stop() { this.running = false; cancelAnimationFrame(this.frame); }

  private readonly tick = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.then) / 1000), ease = (from: number, to: number, rate: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
    this.then = now;
    this.index = ease(this.index, this.target, 5);
    this.near = ease(this.near, this.close === null ? 0 : 1, 4.5);
    this.aboard = ease(this.aboard, this.leg === null ? 0 : 1, 1.7); if (Math.abs(this.aboard - (this.leg === null ? 0 : 1)) < 0.002) this.aboard = this.leg === null ? 0 : 1;
    this.legAt = ease(this.legAt, this.legTarget, 1.5);
    this.zoom = ease(this.zoom, this.scope ? 1 : 0, 4); if (!this.scope && this.zoom < 0.01) this.friend.visible = false;
    if (this.goggles > 0) { this.goggles -= dt; if (this.goggles <= 0) this.wire(false); }
    this.gaze.x = ease(this.gaze.x, this.gaze.toX, 3); this.gaze.y = ease(this.gaze.y, this.gaze.toY, 3);
    if (this.party > 0) {
      this.party = Math.max(0, this.party - dt / 9);
      const at = this.petals.geometry.getAttribute("position");
      for (let i = 0; i < at.count; i++) { at.setY(i, (at.getY(i) - dt * (0.7 + (i % 5) * 0.16) + 7) % 7); at.setX(i, at.getX(i) + Math.sin(now / 500 + i) * dt * 0.4); }
      at.needsUpdate = true;
      if (!this.party) { this.petals.visible = false; this.shine(); }
    }
    if (!this.o.still) {
      const beat = now / 1000;
      const map = this.sea.material.map; if (map) map.offset.set(Math.floor(beat * 3) / 96, Math.floor(beat * 2) / 128);
      const wants = this.target + 2.2, gap = wants - this.catAt, moving = Math.abs(gap) > 0.12;
      if (moving) this.catAt += Math.sign(gap) * Math.min(Math.abs(gap), dt * Math.max(1.1, Math.abs(gap) * 1.6));
      this.jump = Math.max(0, this.jump - dt * 2.2);
      this.petFrame(moving ? (Math.floor(beat * 8) % 2 ? "walk" : "step") : Math.floor(beat * 1.5) % 5 === 0 ? "tail" : "sit", gap < 0 && moving);
      for (const x of this.stands) {
        x.busy = Math.max(0, x.busy - dt);
        const look = x.looks[x.busy ? 1 + (Math.floor(beat * 5) % 4) : 0]!, m = x.body.material;
        if (m.map !== look) { m.map = look; }
        x.body.position.y = 1.175 + (x.busy > 2.7 && x.busy < 3.2 ? Math.abs(Math.sin((x.busy - 2.7) * 12.6)) * 0.16 : 0);
        x.arrow.visible = !x.busy; x.arrow.position.y = 2.62 + (Math.floor(beat * 3) % 2) * 0.1;
        if (x.clip && !x.busy && !x.clip.film.paused) { x.clip.film.pause(); x.clip.screen.visible = false; }
      }
      if (this.friend.visible) { const w = this.wave[Math.floor(beat * 3) % 2]!; if (this.friend.material.map !== w) this.friend.material.map = w; }
      for (const s of this.splashes) {
        s.age = Math.min(1, s.age + dt * 0.95); s.ring.visible = s.age < 1; s.fish.visible = s.age > 0.12 && s.age < 0.8;
        s.ring.scale.set(1 + s.age * 4, 0.35 + s.age * 1.2, 1); s.fish.position.y = WATER + Math.sin(((s.age - 0.12) / 0.68) * Math.PI) * 1.7; s.fish.material.rotation = (0.45 - s.age) * 2;
      }
      for (const b of this.boats) { b.push = Math.max(0, b.push - dt * 0.25); b.s += dt * b.speed * (1 + b.push * 9); if (b.s > along(this.frames.length) + 34) b.s = -16; }
    }
    this.draw(now / 1000);
    this.frame = requestAnimationFrame(this.tick);
  };
  private petFrame(name: px.CatFrame, back: boolean) { const t = this.catLook.get(name)!; t.repeat.x = back === (this.o.side === 1) ? 1 : -1; const m = this.cat.material as SpriteMaterial; if (m.map !== t) { m.map = t; m.needsUpdate = true; } }

  private draw(beat = 0) {
    if (this.gone || this.size.w < 2) return;
    if (this.o.still) { this.catAt = this.index + 2.2; this.petFrame("sit", false); }
    if (!this.cat.material.map) this.petFrame("sit", false);
    const { w, h } = this.size, { side } = this.o, narrow = this.aspect < 0.9, k = this.near * this.near * (3 - 2 * this.near);
    const room = narrow ? { x: 0, y: 0.46 } : { x: Math.min(0.5, 480 / w), y: 0.22 };
    const land = walking(this.index, this.aspect, side), sea = sailing(this.legAt, this.dock, this.aspect, side), out = this.aboard * this.aboard * (3 - 2 * this.aboard);
    const between = (p: Pose["at"], q: Pose["at"], t: number) => new Vector3(...p).lerp(new Vector3(...q), t).toArray();
    const a: Pose = out ? { at: between(land.at, sea.at, out), to: between(land.to, sea.to, out) } : land;
    const b: Pose = looking(this.last, this.frames[this.last]?.size ?? { w: 1, h: 1, y: 2 }, this.aspect, room, side);
    const mix = (p: Pose["at"], q: Pose["at"]) => new Vector3(...p).lerp(new Vector3(...q), k);
    this.camera.position.copy(mix(a.at, b.at));
    // A small sway, as anyone has who walks.
    if (!this.o.still) this.camera.position.y += Math.sin(this.index * GAP * 2.4) * 0.025 * (1 - k) * (1 - out) + out * Math.sin(beat * 1.1) * 0.05 + Math.sin(out * Math.PI) * 1.6;
    const to = mix(a.to, b.to), ahead = to.clone().sub(this.camera.position).normalize();
    // Following the pointer, as if you turned your head a little.
    const free = 1 - k * 0.85, turn = this.gaze.x * (0.17 + out * 0.75) * free, away = to.distanceTo(this.camera.position), heading = Math.atan2(-ahead.x, -ahead.z);
    to.set(this.camera.position.x + (ahead.x * Math.cos(turn) - ahead.z * Math.sin(turn)) * away, to.y - this.gaze.y * (0.07 + out * 0.1) * away * free, this.camera.position.z + (ahead.z * Math.cos(turn) + ahead.x * Math.sin(turn)) * away);
    if (this.zoom > 0.001) { const f = this.friend.position, pan = this.scope ? this.gaze.x * 0.12 : 0, look = new Vector3(f.x, f.y, f.z), flat = Math.hypot(f.x, f.z), turned = Math.atan2(f.z, f.x) + pan; look.set(Math.cos(turned) * flat, f.y - this.gaze.y * 5, Math.sin(turned) * flat).normalize().multiplyScalar(away); to.lerp(look.add(this.camera.position), this.zoom); }
    this.camera.lookAt(to);
    this.camera.fov = lens(this.aspect) * (1 - this.zoom) + 15 * this.zoom;
    this.ship.visible = out > 0.55;
    if (out) {
      const roll = this.o.still ? 0 : Math.sin(beat * 0.9) * 0.012 * out;
      this.camera.rotateZ(roll);
      this.ship.position.copy(this.camera.position); this.ship.rotation.set(0, heading + (narrow ? 0.3 : 0.12) * side, roll * -2.4);
    }
    this.petals.position.set(this.camera.position.x + ahead.x * 6, 0, this.camera.position.z + ahead.z * 6);
    this.camera.setViewOffset(w, h, narrow ? 0 : -side * room.x * w * 0.5 * k, (narrow ? h * 0.12 : -32) * k, w, h);
    this.camera.updateProjectionMatrix();
    this.far.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.cat.position.set(...point(this.catAt * GAP, RAIL + 0.1, 1.26 + Math.sin(this.jump * Math.PI) * 0.7, side));
    // The cat comes along, of course.
    if (this.ship.visible) { this.ship.updateMatrixWorld(); this.cat.position.copy(this.ship.localToWorld(new Vector3(0.85 * side, -0.28 + Math.sin(this.jump * Math.PI) * 0.5, -3.3))); }
    for (const v of this.boats) v.sprite.position.set(...point(v.s, v.r, WATER + v.sprite.scale.y / 2 - 0.35 + (this.o.still ? 0 : Math.round(Math.sin(beat * 1.3 + v.r) * 2) * 0.04), side));
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.stop(); this.gone = true;
    for (const x of this.stands) if (x.clip) { x.clip.film.pause(); x.clip.film.removeAttribute("src"); x.clip.film.load(); }
    this.scene.traverse((o) => { const m = o as Mesh; m.geometry?.dispose(); const mat = m.material as MeshBasicMaterial | undefined; mat?.map?.dispose(); mat?.dispose?.(); });
    this.catLook.forEach((t) => t.dispose());
    this.renderer.dispose();
  }
}

