// "Жёны Вайнсберга" — 60 s short in the Court (PBR) look. One courtyard set read as the king's camp in front of the
// fortress gate. 13 shots, one per narration line (timings from vo/lines.json), 6 f dissolves between shots.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer, N8AO } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, HueSaturationEffect, BrightnessContrastEffect, VignetteEffect } from "postprocessing";
import { World, Kit, loadKit } from "./world";
import { Card } from "./chars";
import { LensBlur } from "./lensblur";
import { CHAR } from "./shade";
import { INK, Outfit, FrontOpts, Expr } from "./toon";

export const W_FRAMES = 1806;
const XF = 6;
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const seg = (f: number, a: number, b: number) => ease((f - a) / (b - a));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const sec = (s: number) => Math.round(s * 30);

// ---------------- cast ----------------
const KING: Outfit = { jacket: "#8e1f2e", pants: "#3a2f3a", boots: INK, hat: "crown", bigBeard: "#7a4a22", buttons: "#e8c45a",
  belt: null, hbelt: "#6e4524", build: "stout", skin: "#ffffff", skirt: "#2d3f86", skirtTrim: "#e8c45a", fur: "#f2efe6" };
const BROTHER: Outfit = { jacket: "#2d4fa6", pants: "#3a3550", boots: INK, hat: "dome", plume: "#d8302f", moustache: "#5a3a20",
  belt: null, buttons: "#e8c45a", build: "tall", skin: "#ffffff", hbelt: "#6e4524" };
const WIVES: Outfit[] = [
  { jacket: "#c9663a", pants: "#3b2f3a", boots: INK, hat: "hair", hairdo: "bun", hair: "#6b4424", dress: "#c9663a", build: "adult", skin: "#ffffff" },
  { jacket: "#4f7f4a", pants: "#3b2f3a", boots: INK, hat: "hijab", cap: "#f2efe6", dress: "#4f7f4a", build: "adult", skin: "#ffffff" },
  { jacket: "#7a4f9a", pants: "#3b2f3a", boots: INK, hat: "hair", hairdo: "braid", hair: "#c8913f", dress: "#7a4f9a", build: "adult", skin: "#ffffff" },
  { jacket: "#2f6f8f", pants: "#3b2f3a", boots: INK, hat: "hijab", cap: "#e6c27a", dress: "#2f6f8f", build: "stout", skin: "#ffffff" },
  { jacket: "#a8423f", pants: "#3b2f3a", boots: INK, hat: "hair", hairdo: "bun", hair: "#2f2420", dress: "#a8423f", build: "adult", skin: "#ffffff" },
];
const HUSBANDS: Outfit[] = [
  { jacket: "#8a6a3a", pants: "#3b2f3a", boots: INK, hat: "mop", hair: "#6b4424", band: "#f2efe6", build: "adult", skin: "#ffffff", belt: null, hbelt: "#6e4524" },
  { jacket: "#5a5f6a", pants: "#3b2f3a", boots: INK, hat: null, beard: "#4a3020", build: "stout", skin: "#ffffff", belt: null, hbelt: "#6e4524" },
  { jacket: "#b02a52", pants: "#3b2f3a", boots: INK, hat: "mop", hair: "#2f2420", band: "#e6c27a", build: "adult", skin: "#ffffff", belt: null, hbelt: "#6e4524" },
  { jacket: "#6a7a3a", pants: "#3b2f3a", boots: INK, hat: "cap", cap: "#8e1f2e", moustache: "#6b4424", build: "adult", skin: "#ffffff", belt: null },
  { jacket: "#3a4a7a", pants: "#3b2f3a", boots: INK, hat: "mop", hair: "#c8913f", band: "#f2efe6", build: "adult", skin: "#ffffff", belt: null, hbelt: "#6e4524" },
];
const DEFENDER: Outfit = { jacket: "#5a5f6a", pants: "#3b2f3a", boots: INK, hat: "helm", plume: "#5a5f6a", build: "adult", skin: "#ffffff", belt: null };
const MONK: Outfit = { jacket: "#6b4a2e", pants: "#3b2f3a", boots: INK, hat: "hair", hair: "#5a4a3a", hairTop: 0.3, dress: "#6b4a2e", build: "adult", skin: "#ffffff", belt: "#d8c49a" };

// ---------------- places ----------------
const KING_AT: [number, number] = [0.7, -1.6];
const BRO_AT: [number, number] = [-0.5, -1.1];
const TOP_Y = 8.65;
const DEF_AT: [number, number][] = [[1.2, -9.95], [3.3, -9.95], [5.3, -9.95]];
/** the women's road: out of the tunnel, across the paving, then off to camera right */
const PATH: THREE.Vector3[] = [V(3, 0, -15.5), V(3, 0, -9), V(3.4, 0, -5.5), V(4.6, 0, -2.2), V(7.5, 0, 1.5), V(11, 0, 4)];
const curve = new THREE.CatmullRomCurve3(PATH, false, "centripetal");
const PATH_LEN = curve.getLength();
const SPEED = 0.85; // m/s
const GAPM = 1.9;   // metres between couples

// ---------------- shots ----------------
type Shot = { f0: number; f1: number; p0: THREE.Vector3; p1: THREE.Vector3; l0: THREE.Vector3; l1: THREE.Vector3; fov: number;
  focus: () => THREE.Vector3; light: "back" | "front" | "sunset"; sat: number; warm?: number; couplesT0?: number; who: string[] };
const coupleAt = (i: number, t: number) => { // t = seconds since the first couple left its start
  const d = t * SPEED - i * GAPM;
  return d < 0 ? null : d / PATH_LEN > 1 ? null : curve.getPointAt(d / PATH_LEN);
};
const S: Shot[] = [
  // 1 hook: low wide outside the gate, the line of couples already coming out
  { f0: 0, f1: sec(4.2), p0: V(7.2, 1.25, 1.8), p1: V(6.4, 1.3, 0.6), l0: V(2.8, 1.9, -8.5), l1: V(2.9, 1.8, -8.5), fov: 44,
    focus: () => V(4, 1, -3.5), light: "back", sat: 0.3, couplesT0: 9, who: ["couples", "king"] },
  // 2 establishing: high over the camp, descending; the fortress on its hill
  { f0: sec(4.2), f1: sec(10.4), p0: V(-9, 10.5, 11), p1: V(-6, 5.2, 7.5), l0: V(3, 5.5, -9), l1: V(2, 3.2, -6), fov: 46,
    focus: () => V(1, 2, -4), light: "front", sat: 0.25, who: ["king", "brother", "defenders"] },
  // 3 defenders hold on top, the king furious below (low angle over his shoulder)
  { f0: sec(10.4), f1: sec(15.95), p0: V(-1.0, 0.9, 1.2), p1: V(-0.7, 0.95, 0.6), l0: V(3, 8.2, -9.5), l1: V(3, 7.6, -9.5), fov: 42,
    focus: () => V(3, 8.5, -9.9), light: "front", sat: 0.2, who: ["king", "defenders"] },
  // 4 surrender: defenders wave, the king announces mercy
  { f0: sec(15.95), f1: sec(20.55), p0: V(-1.2, 1.45, 2.8), p1: V(-0.7, 1.45, 2.1), l0: V(1.6, 2.4, -6), l1: V(1.2, 2.0, -6), fov: 42,
    focus: () => V(KING_AT[0], 1.5, KING_AT[1]), light: "front", sat: 0.2, who: ["king", "brother", "defenders"] },
  // 5 "everything she can carry on her shoulders": the king MS, pointing at the gate
  { f0: sec(20.55), f1: sec(24.45), p0: V(2.4, 1.5, 1.4), p1: V(2.0, 1.5, 0.8), l0: V(0.2, 1.75, -2.2), l1: V(0.3, 1.7, -2.2), fov: 36,
    focus: () => V(KING_AT[0], 1.5, KING_AT[1]), light: "back", sat: 0.25, who: ["king"] },
  // 6 morning, the gate: slow push into the dark tunnel
  { f0: sec(24.45), f1: sec(27.0), p0: V(3.2, 1.6, -1.0), p1: V(3.1, 1.6, -3.2), l0: V(3, 1.6, -12), l1: V(3, 1.55, -12), fov: 40,
    focus: () => V(3, 1.4, -12), light: "back", sat: 0.2, couplesT0: 0, who: ["couples"] },
  // 7 the first woman comes out with her husband on her back
  { f0: sec(27.0), f1: sec(32.5), p0: V(4.4, 1.35, -1.6), p1: V(4.9, 1.35, 0.2), l0: V(3.2, 1.45, -7), l1: V(3.6, 1.45, -5), fov: 38,
    focus: () => V(3.4, 1.2, -5.5), light: "back", sat: 0.3, couplesT0: 9.0, who: ["couples"] },
  // 8 the whole line of wives, wide side view
  { f0: sec(32.5), f1: sec(37.55), p0: V(11, 3.4, 2.0), p1: V(10, 3.1, 3.2), l0: V(3.4, 1.1, -5.5), l1: V(3.8, 1.0, -4.5), fov: 42,
    focus: () => V(3.4, 1, -6), light: "back", sat: 0.3, couplesT0: 8.5, who: ["couples"] },
  // 9 the brother shouts
  { f0: sec(37.55), f1: sec(40.87), p0: V(-0.1, 1.6, 1.3), p1: V(-0.2, 1.6, 0.8), l0: V(-0.6, 1.75, -1.1), l1: V(-0.6, 1.75, -1.1), fov: 34,
    focus: () => V(BRO_AT[0], 1.6, BRO_AT[1]), light: "front", sat: 0.25, couplesT0: 13, who: ["brother", "king", "couples"] },
  // 10 the king laughs: "a king's word is not twisted"
  { f0: sec(40.87), f1: sec(45.27), p0: V(0.6, 1.5, 2.6), p1: V(0.4, 1.5, 1.9), l0: V(0.2, 1.6, -1.4), l1: V(0.3, 1.6, -1.4), fov: 40,
    focus: () => V(KING_AT[0], 1.5, KING_AT[1]), light: "front", sat: 0.25, couplesT0: 16, who: ["king", "brother", "couples"] },
  // 11 crane: the garrison rides out on its wives
  { f0: sec(45.27), f1: sec(48.84), p0: V(-0.5, 4.2, 5.0), p1: V(0.5, 6.2, 6.5), l0: V(4.2, 0.8, -3.5), l1: V(4.6, 0.8, -3.0), fov: 48,
    focus: () => V(4.5, 1, -2.5), light: "back", sat: 0.3, couplesT0: 15, who: ["couples", "king", "brother"] },
  // 12 the chronicler writes it down (cool, desaturated flashback)
  { f0: sec(48.84), f1: sec(55.04), p0: V(-2.1, 1.35, 1.6), p1: V(-2.3, 1.35, 0.9), l0: V(-3.6, 1.25, -2.4), l1: V(-3.5, 1.25, -2.4), fov: 38,
    focus: () => V(-3.2, 1.2, -1.6), light: "front", sat: -0.55, warm: 0.6, who: ["monk"] },
  // 13 sunset, the empty gate: slow crane back
  { f0: sec(55.04), f1: W_FRAMES, p0: V(4.8, 1.5, -2.5), p1: V(7.5, 5.5, 7.5), l0: V(3, 3.2, -9.5), l1: V(3, 4.6, -9.5), fov: 44,
    focus: () => V(3, 3, -9), light: "sunset", sat: 0.15, who: [] },
];

const layersAt = (f: number): { shot: number; alpha: number }[] => {
  const i = S.findIndex((s) => f >= s.f0 && f < s.f1);
  const k = i < 0 ? S.length - 1 : i;
  const s = S[k];
  if (k > 0 && f < s.f0 + XF / 2) return [{ shot: k - 1, alpha: 1 }, { shot: k, alpha: (f - s.f0 + XF / 2 + 1) / (XF + 1) }];
  if (k < S.length - 1 && f >= s.f1 - XF / 2) return [{ shot: k, alpha: 1 }, { shot: k + 1, alpha: (f - (s.f1 - XF / 2) + 1) / (XF + 1) }];
  return [{ shot: k, alpha: 1 }];
};

const word = (f: number, seq: [number, Expr][]) => { let e = seq[0][1]; for (const [at, x] of seq) if (f >= at) e = x; return e; };
const q = (x: number, n = 6) => Math.round(x * n) / n; // quantise so a card is not redrawn for tiny changes

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.6, luminanceThreshold: 1.0, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.7 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("court kit", { timeoutInMilliseconds: 120000 }));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

/** a striped pavilion tent with a pennant: the king's camp */
const makeTent = () => {
  const g = new THREE.Group();
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 64;
  const c = cv.getContext("2d")!;
  for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#f1ece0" : "#a8232f"; c.fillRect(i * 32, 0, 32, 64); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const cloth = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.7, 32, 1, true), cloth); wall.position.y = 0.85;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.6, 32, 1, true), cloth); roof.position.y = 2.5;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 8), new THREE.MeshStandardMaterial({ color: "#3a2a1a" })); pole.position.y = 3.9;
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshStandardMaterial({ color: "#e8c45a", side: THREE.DoubleSide, roughness: 0.8 }));
  flag.position.set(0.36, 4.4, 0);
  for (const m of [wall, roof, pole, flag]) { m.castShadow = m.receiveShadow = true; g.add(m); }
  return { g, flag };
};

const fwd = new THREE.Vector3(), tmp = new THREE.Vector3();

const Inner: React.FC<{ kit: Kit; k: number }> = ({ kit, k }) => {
  const f = useCurrentFrame();
  const sh = S[k];
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(kit, gl, scene), [kit, gl, scene]);
  const tent = useMemo(() => { const t = makeTent(); t.g.position.set(-4.8, 0, 1.2); world.root.add(t.g); return t; }, [world]);
  const has = (w: string) => sh.who.includes(w);
  const cast = useMemo(() => ({
    king: has("king") ? new Card(world.root, KING, "none") : null,
    brother: has("brother") ? new Card(world.root, BROTHER, "studs") : null,
    defenders: has("defenders") ? DEF_AT.map(() => new Card(world.root, DEFENDER, "none")) : [],
    wives: has("couples") ? WIVES.map((o) => new Card(world.root, o, "none")) : [],
    husbands: has("couples") ? HUSBANDS.map((o, i) => new Card(world.root, o, i === 2 ? "quilt" : "none")) : [],
    monk: has("monk") ? new Card(world.root, MONK, "none") : null,
  }), [world]); // eslint-disable-line react-hooks/exhaustive-deps
  const fx = useMemo(() => ({
    lens: new LensBlur({ maxCoC: 20, nearScale: 1.2 }), bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), sat: new HueSaturationEffect({ saturation: 0 }),
    con: new BrightnessContrastEffect({ contrast: 0.06 }), vig: new VignetteEffect({ offset: 0.32, darkness: 0.42 }),
  }), []);
  const post = useMemo(() => (
    <EffectComposer multisampling={4} autoClear={false}>
      <>
        <N8AO aoRadius={0.9} distanceFalloff={0.6} intensity={2.2} aoSamples={16} denoiseSamples={8} denoiseRadius={8} halfRes={false} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        {[fx.bloom, fx.tone, fx.sat, fx.con, fx.vig].map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      </>
    </EffectComposer>
  ), [fx]);

  // ---- camera ----
  const u = seg(f, sh.f0 - XF, sh.f1 + XF);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.copy(sh.p0).lerp(sh.p1, u);
  cam.lookAt(tmp.copy(sh.l0).lerp(sh.l1, u));
  if (cam.fov !== sh.fov) { cam.fov = sh.fov; cam.updateProjectionMatrix(); }
  world.update(f, cam, sh.light === "front" ? "front" : "back");
  if (sh.light === "sunset") {
    world.sun.position.set(-24, 6.5, 6); world.sun.target.position.set(3, 0, -6);
    world.sun.color.setRGB(1.0, 0.58, 0.3); world.sun.intensity = 3.6;
    scene.environmentIntensity = 0.75;
  }
  CHAR.uCharTint.value.set(1, 0.98, 0.95); CHAR.uCharShade.value = 0.88;
  if (sh.light === "sunset") CHAR.uCharTint.value.set(1, 0.82, 0.66);
  tent.flag.rotation.y = Math.sin(f * 0.25) * 0.25;
  world.board.visible = false;
  world.extras.visible = k !== 12 && k !== 0;
  world.shed.position.set(-3.9, 0, -3.2); world.shed.rotation.y = 0.2;

  // ---- king ----
  if (cast.king) {
    const shout = k === 2, announce = k === 3 && f > sec(17.8), point = k === 4, laugh = k === 9 || k === 10;
    const talk = (k === 9 && f > sec(42.3)) ? Math.max(0, Math.sin(f * 1.2)) : announce && f < sec(20.3) ? Math.max(0, Math.sin(f * 1.1)) * 0.8 : 0;
    cast.king.draw({ mode: "stand", facing: k === 4 ? -1 : 1, turn: 0.6,
      expr: k === 1 ? "stern" : shout ? word(f, [[0, "angry"], [sec(13.2), "furious"]]) : announce ? word(f, [[0, "smug"], [sec(19.4), "sly"]])
        : point ? "sly" : laugh ? word(f, [[0, "laugh"], [sec(42.4), "smug"], [sec(44.0), "laugh"]]) : k === 8 ? "suspicious" : "smug",
      arm: shout ? "fist" : announce ? "up" : point ? "point" : laugh ? "hips" : "fold", armK: 1, talk: q(talk, 4),
      flush: shout ? q(seg(f, sec(11), sec(14)), 4) : 0,
      lean: laugh ? q(Math.sin(f * 0.5) * 4 - 3) : q(Math.sin(f * 0.09) * 1.5), headTilt: laugh ? q(-8 + Math.sin(f * 0.7) * 4) : q(Math.sin(f * 0.13) * 2),
      blink: f % 70 > 66 ? 1 : 0, seed: 3 });
    cast.king.place(KING_AT[0], KING_AT[1], cam, 1.08);
  }
  // ---- brother ----
  if (cast.brother) {
    const shout = k === 8;
    cast.brother.draw({ mode: "stand", facing: 1, turn: 0.6, expr: shout ? word(f, [[0, "furious"], [sec(39.2), "angry"]]) : k === 9 || k === 10 ? "shock" : "suspicious",
      arm: shout ? "point" : "fold", armK: 1, talk: shout ? q(Math.max(0, Math.sin(f * 1.4)), 4) : 0, flush: shout ? 1 : 0,
      lean: shout ? q(8 + Math.sin(f * 0.6) * 2) : 0, headTilt: q(Math.sin(f * 0.15) * 2), blink: f % 61 > 58 ? 1 : 0, seed: 5 });
    cast.brother.place(BRO_AT[0], BRO_AT[1], cam, 1.0);
  }
  // ---- defenders on the gatehouse ----
  cast.defenders.forEach((c, i) => {
    const surr = k === 3 && f > sec(16.4);
    c.draw({ mode: "stand", facing: i === 0 ? 1 : -1, expr: surr ? (i === 1 ? "sad" : "nervous") : "determined",
      arm: surr ? "up" : i === 1 ? "fist" : "fold", armK: 1, wave: surr ? q(Math.sin(f * 0.5 + i), 4) : 0,
      lean: q(Math.sin(f * 0.1 + i) * 2), blink: (f + i * 23) % 75 > 71 ? 1 : 0, seed: 11 + i });
    c.place(DEF_AT[i][0], DEF_AT[i][1], cam, 1.0);
    c.mesh.position.y = TOP_Y;
  });
  // ---- couples: wife walking, husband piggyback on her back ----
  if (cast.wives.length) {
    const t = (sh.couplesT0 ?? 0) + (f - sh.f0) / 30;
    cast.wives.forEach((w, i) => {
      const h = cast.husbands[i];
      const p = coupleAt(i, t);
      if (!p) { w.mesh.visible = h.mesh.visible = false; return; }
      w.mesh.visible = h.mesh.visible = true;
      const d = t * SPEED - i * GAPM, ahead = curve.getPointAt(Math.min(1, (d + 0.3) / PATH_LEN));
      // screen direction of travel decides which way the card faces
      const a = p.clone().project(cam), b = ahead.clone().project(cam);
      const face: -1 | 1 = b.x >= a.x ? 1 : -1;
      const ph = q(d / 0.55, 4);
      w.draw({ mode: "stroll", phase: ph, facing: face, turn: 0.5, crouch: 0.35, lean: 9,
        expr: i === 0 && k === 6 ? word(f, [[0, "determined"], [sec(31.0), "smug"]]) : (["determined", "smug", "joy", "determined", "sly"] as Expr[])[i],
        arm: "fold", armK: 1, blink: (f + i * 17) % 80 > 76 ? 1 : 0, seed: 20 + i });
      h.draw({ mode: "sit", facing: face, turn: 0.4,
        expr: i === 0 && k === 6 ? word(f, [[0, "sheepish"], [sec(31.2), "fake_smile"]]) : (["sheepish", "relief", "fake_smile", "nervous", "sheepish"] as Expr[])[i],
        arm: i % 2 ? "hug" : undefined, armK: 1, wave: i === 0 && k === 6 && f > sec(31.3) ? q(Math.sin(f * 0.5), 4) : 0,
        headTilt: q(Math.sin(f * 0.2 + i) * 3), blink: (f + i * 29) % 90 > 86 ? 1 : 0, seed: 40 + i });
      const bob = Math.abs(Math.sin(ph * Math.PI)) * 0.03;
      w.place(p.x, p.z, cam, 0.95);
      // husband: a touch further from the camera, raised onto her back
      tmp.set(cam.position.x - p.x, 0, cam.position.z - p.z).normalize();
      // side offset: toward the back of the direction of travel in screen space, so his head and arms show
      const sx = -face * 0.13;
      h.place(p.x - tmp.x * 0.1 + tmp.z * sx, p.z - tmp.z * 0.1 - tmp.x * sx, cam, 0.8);
      h.mesh.position.y = 1.02 + bob;
      w.mesh.position.y = bob * 0.5;
    });
  }
  // ---- chronicler ----
  if (cast.monk) {
    cast.monk.draw({ mode: "stand", facing: 1, turn: 0.6, expr: word(f, [[0, "count"], [sec(52.5), "smug"]]), prop: "scroll",
      reach: q(0.5 + Math.sin(f * 0.08) * 0.2, 5), lean: 6, headTilt: q(-6 + Math.sin(f * 0.12) * 2), blink: f % 77 > 73 ? 1 : 0, seed: 60 });
    cast.monk.place(-3.2, -1.6, cam, 0.98);
  }

  fx.sat.saturation = sh.sat;
  fx.con.contrast = sh.warm ? 0.12 : 0.06;
  fx.lens.focus = Math.max(0.3, sh.focus().sub(cam.position).dot(cam.getWorldDirection(fwd)));
  fx.lens.cInf = 4;
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

export const Weinsberg: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  const noAudio = (getInputProps() as { noAudio?: boolean }).noAudio;
  if (!kit) return null;
  const warm = (k: number) => S[k].warm ? `sepia(${S[k].warm})` : S[k].light === "sunset" ? "sepia(0.25) saturate(1.15)" : "none";
  return (
    <AbsoluteFill style={{ background: "#9cc4ea" }}>
      {layersAt(f).map((l) => (
        <AbsoluteFill key={l.shot} style={{ opacity: l.alpha, filter: warm(l.shot) }}>
          <ThreeCanvas width={1080} height={1920} shadows="soft"
            gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.1, far: 1500 }}>
            <Inner kit={kit} k={l.shot} />
          </ThreeCanvas>
        </AbsoluteFill>
      ))}
      {!noAudio && <Audio src={staticFile("weinsberg/voice.wav")} />}
    </AbsoluteFill>
  );
};
