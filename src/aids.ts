/**
 * All aids, their adjustable measurements and their geometry.
 * Units are millimetres, Z is up, and every part is returned in its print orientation on z = 0.
 */
import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d';

export type Lang = 'de' | 'en';
export type Text = Record<Lang, string>;
export type Values = Record<string, number>;

export interface Param {
  id: string;
  label: Text;
  min: number;
  max: number;
  step: number;
  value: number;
}

type Keep = <T extends { delete(): void }>(object: T) => T;

export interface Aid {
  id: string;
  name: Text;
  help: Text;
  print: Text;
  params: Param[];
  build(wasm: ManifoldToplevel, keep: Keep, v: Values, clearance: number): Manifold;
  /** The object being held, `grow` millimetres larger than measured. Used for preview and fit tests. */
  item?(wasm: ManifoldToplevel, keep: Keep, v: Values, clearance: number, grow: number): Manifold;
}

const p = (id: string, de: string, en: string, min: number, max: number, step: number, value: number): Param => ({
  id,
  label: { de, en },
  min,
  max,
  step,
  value,
});

const SEGMENTS = 96;
const SCREW = 4.3; // hole for an M4 screw
const KEY_WALL = 4;

function box(wasm: ManifoldToplevel, keep: Keep, size: [number, number, number], at: [number, number, number]) {
  return keep(keep(wasm.Manifold.cube(size)).translate(at));
}

function cylinder(wasm: ManifoldToplevel, keep: Keep, height: number, radius: number, at: [number, number, number]) {
  return keep(keep(wasm.Manifold.cylinder(height, radius, radius, SEGMENTS)).translate(at));
}

function circle(wasm: ManifoldToplevel, keep: Keep, radius: number, x = 0, y = 0): CrossSection {
  return keep(keep(wasm.CrossSection.circle(radius, SEGMENTS)).translate([x, y]));
}

const keyTurner: Aid = {
  id: 'key',
  name: { de: 'Schlüsseldreher', en: 'Key turner' },
  help: {
    de: 'Ein langer Hebel für den Schlüssel. Man braucht weniger Kraft zum Drehen.',
    en: 'A long lever for a key, so turning needs less force.',
  },
  print: {
    de: 'Flach drucken. Schlüssel einschieben und mit M4-Schraube und Mutter durch das Schlüsselloch sichern.',
    en: 'Print flat. Slide the key in and secure it with an M4 screw and nut through the key hole.',
  },
  params: [
    p('headWidth', 'Breite des Schlüsselkopfs', 'Key head width', 15, 40, 0.5, 25),
    p('headThickness', 'Dicke des Schlüsselkopfs', 'Key head thickness', 1.5, 10, 0.1, 2.5),
    p('holeFromTop', 'Lochmitte bis Kopfende', 'Hole centre to end of head', 3, 20, 0.5, 6),
    p('length', 'Länge des Griffs', 'Handle length', 60, 120, 5, 80),
  ],
  build(wasm, keep, v, clearance) {
    const w = v.headWidth + clearance;
    const t = v.headThickness + clearance;
    const depth = v.holeFromTop + 6;
    const width = w + 10;
    const height = t + KEY_WALL * 2;
    const straight = keep(keep(wasm.CrossSection.square([v.length - width / 2, width])).translate([0, -width / 2]));
    const outline = keep(straight.add(circle(wasm, keep, width / 2, v.length - width / 2)));
    const body = keep(outline.extrude(height));
    const slot = box(wasm, keep, [depth + 1, w, t], [-1, -w / 2, KEY_WALL]);
    const hole = cylinder(wasm, keep, height + 2, SCREW / 2, [depth - v.holeFromTop, 0, -1]);
    return keep(keep(body.subtract(slot)).subtract(hole));
  },
  item(wasm, keep, v, clearance, grow) {
    const depth = v.holeFromTop + 6;
    const w = v.headWidth + grow;
    const t = v.headThickness + grow;
    const z = KEY_WALL + (v.headThickness + clearance) / 2 - t / 2;
    const head = box(wasm, keep, [depth, w, t], [0, -w / 2, z]);
    const blade = box(wasm, keep, [28, 8, t], [-28, -4, z]);
    const hole = cylinder(wasm, keep, t + 2, SCREW / 2, [depth - v.holeFromTop, 0, z - 1]);
    return keep(keep(head.add(blade)).subtract(hole));
  },
};

const penGrip: Aid = {
  id: 'pen',
  name: { de: 'Stiftverdickung', en: 'Pen grip' },
  help: {
    de: 'Macht dünne Stifte dicker und dreieckig, damit sie leichter zu halten sind.',
    en: 'Makes thin pens thicker and triangular so they are easier to hold.',
  },
  print: { de: 'Stehend drucken, ohne Stützen. Stift durchschieben.', en: 'Print upright, no supports. Push the pen through.' },
  params: [
    p('pen', 'Durchmesser des Stifts', 'Pen diameter', 6, 18, 0.1, 9),
    p('outer', 'Dicke des Griffs', 'Grip size', 20, 40, 1, 28),
    p('length', 'Länge des Griffs', 'Grip length', 30, 80, 5, 50),
  ],
  build(wasm, keep, v, clearance) {
    // Large pens enlarge the grip so the wall never gets thinner than 2.5 mm.
    const size = Math.max(v.outer, (v.pen + clearance + 5) / 0.72);
    const corner = (degrees: number) => {
      const a = (degrees * Math.PI) / 180;
      return circle(wasm, keep, size * 0.22, Math.cos(a) * size * 0.28, Math.sin(a) * size * 0.28);
    };
    const outline = keep(keep(keep(corner(90).add(corner(210))).add(corner(330))).hull());
    const body = keep(outline.extrude(v.length));
    return keep(body.subtract(cylinder(wasm, keep, v.length + 2, (v.pen + clearance) / 2, [0, 0, -1])));
  },
  item(wasm, keep, v, _clearance, grow) {
    return cylinder(wasm, keep, v.length + 50, (v.pen + grow) / 2, [0, 0, -15]);
  },
};

const handle: Aid = {
  id: 'handle',
  name: { de: 'Dicker Griff', en: 'Built-up handle' },
  help: {
    de: 'Ein dicker Griff zum Aufstecken auf Besteck, Zahnbürste oder Kamm. Die flache Seite verhindert das Wegrollen.',
    en: 'A thick handle for cutlery, a toothbrush or a comb. The flat side stops it rolling away.',
  },
  print: {
    de: 'Stehend drucken, Öffnung oben. Sitzt etwas locker, hilft ein Streifen Klebeband am Gegenstand.',
    en: 'Print upright, opening on top. If it is loose, wrap some tape around the item.',
  },
  params: [
    p('width', 'Breite am Ende des Gegenstands', 'Item width', 5, 25, 0.5, 12),
    p('thickness', 'Dicke am Ende des Gegenstands', 'Item thickness', 2, 15, 0.5, 5),
    p('depth', 'Wie tief einstecken', 'Insert depth', 30, 60, 5, 45),
    p('diameter', 'Dicke des Griffs', 'Handle diameter', 28, 45, 1, 34),
    p('length', 'Länge des Griffs', 'Handle length', 90, 130, 5, 110),
  ],
  build(wasm, keep, v, clearance) {
    const w = v.width + clearance;
    const t = v.thickness + clearance;
    const size = Math.max(v.diameter, (Math.hypot(w, t) / 2 + 3) / 0.4);
    const half = keep(keep(wasm.CrossSection.square([size, size])).translate([-size / 2, -size * 0.4]));
    const outline = keep(circle(wasm, keep, size / 2).intersect(half));
    const chamfer = keep(keep(outline.scale([0.85, 0.85])).extrude(3, 0, 0, [1 / 0.85, 1 / 0.85]));
    const shaft = keep(keep(outline.extrude(v.length - 3)).translate([0, 0, 3]));
    const socket = box(wasm, keep, [w, t, v.depth + 1], [-w / 2, -t / 2, v.length - v.depth]);
    return keep(keep(chamfer.add(shaft)).subtract(socket));
  },
  item(wasm, keep, v, _clearance, grow) {
    const w = v.width + grow;
    const t = v.thickness + grow;
    return box(wasm, keep, [w, t, v.depth + 45], [-w / 2, -t / 2, v.length - v.depth]);
  },
};

const zipperPull: Aid = {
  id: 'zipper',
  name: { de: 'Reißverschluss-Anhänger', en: 'Zipper pull' },
  help: {
    de: 'Eine große Schlaufe für den Finger, wenn der kleine Schieber schwer zu greifen ist.',
    en: 'A big finger loop for zippers that are hard to pinch.',
  },
  print: {
    de: 'Flach drucken. Mit einer Schnur oder einem kleinen Schlüsselring am Reißverschluss befestigen.',
    en: 'Print flat. Attach to the zipper with a cord or a small key ring.',
  },
  params: [
    p('finger', 'Fingerloch', 'Finger hole', 18, 35, 1, 25),
    p('thickness', 'Dicke', 'Thickness', 3, 8, 0.5, 5),
    p('cord', 'Loch für Schnur oder Ring', 'Cord or ring hole', 3, 8, 0.5, 4),
  ],
  build(wasm, keep, v) {
    const big = v.finger / 2 + 5;
    const small = v.cord / 2 + 4;
    const distance = big + small + 4;
    const outline = keep(keep(circle(wasm, keep, big).add(circle(wasm, keep, small, distance))).hull());
    const body = keep(outline.extrude(v.thickness));
    const fingerHole = cylinder(wasm, keep, v.thickness + 2, v.finger / 2, [0, 0, -1]);
    const cordHole = cylinder(wasm, keep, v.thickness + 2, v.cord / 2, [distance, 0, -1]);
    return keep(keep(body.subtract(fingerHole)).subtract(cordHole));
  },
};

const cardHolder: Aid = {
  id: 'cards',
  name: { de: 'Spielkartenhalter', en: 'Card holder' },
  help: {
    de: 'Hält Spielkarten, damit man sie nicht selbst in der Hand halten muss.',
    en: 'Holds playing cards so you do not have to.',
  },
  print: {
    de: 'Flach auf der Unterseite drucken, ohne Stützen. Karten in die schrägen Schlitze stecken.',
    en: 'Print on its base, no supports. Put the cards into the angled slots.',
  },
  params: [
    p('length', 'Länge', 'Length', 120, 220, 10, 180),
    p('slot', 'Schlitzbreite', 'Slot width', 1.5, 4, 0.5, 2.5),
    p('rows', 'Anzahl Reihen', 'Number of rows', 1, 3, 1, 2),
  ],
  build(wasm, keep, v) {
    const row = 16;
    const height = (i: number) => 18 + i * 10; // back rows sit higher so all cards stay visible
    let body = box(wasm, keep, [v.length, v.rows * row, height(0)], [0, 0, 0]);
    for (let i = 1; i < v.rows; i++) {
      body = keep(body.add(box(wasm, keep, [v.length, (v.rows - i) * row, height(i)], [0, i * row, 0])));
    }
    for (let i = 0; i < v.rows; i++) {
      const slot = box(wasm, keep, [v.length + 2, v.slot, 16], [-1, -v.slot / 2, 0]);
      const tilted = keep(keep(slot.rotate([-10, 0, 0])).translate([0, i * row + 7, height(i) - 12]));
      body = keep(body.subtract(tilted));
    }
    return body;
  },
};

const bottleOpener: Aid = {
  id: 'opener',
  name: { de: 'Flaschenöffner', en: 'Bottle opener' },
  help: {
    de: 'Ein Hebel für Schraubdeckel an Flaschen. Zähne greifen den Deckel.',
    en: 'A lever for screw caps on bottles. Teeth grip the cap.',
  },
  print: {
    de: 'Mit der Öffnung nach oben drucken, ohne Stützen. Umdrehen, auf den Deckel setzen und am Hebel drehen.',
    en: 'Print with the opening on top, no supports. Flip it, put it on the cap and turn the lever.',
  },
  params: [
    p('cap', 'Durchmesser des Deckels', 'Cap diameter', 25, 45, 0.5, 30),
    p('capHeight', 'Höhe des Deckels', 'Cap height', 10, 25, 0.5, 15),
    p('length', 'Länge des Hebels', 'Lever length', 70, 130, 5, 90),
  ],
  build(wasm, keep, v, clearance) {
    const radius = (v.cap + clearance) / 2;
    const height = v.capHeight + 1; // 3 mm floor, rim ends 2 mm above the bottle collar
    const outline = keep(keep(circle(wasm, keep, radius + 6).add(circle(wasm, keep, 10, v.length))).hull());
    const bore = cylinder(wasm, keep, height, radius + 1, [0, 0, 3]);
    let body = keep(keep(outline.extrude(height)).subtract(bore));
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const at: [number, number, number] = [Math.cos(a) * (radius + 1), Math.sin(a) * (radius + 1), 3];
      body = keep(body.add(cylinder(wasm, keep, height - 3, 1, at)));
    }
    return body;
  },
  item(wasm, keep, v, _clearance, grow) {
    return cylinder(wasm, keep, v.capHeight, (v.cap + grow) / 2, [0, 0, 3]);
  },
};

const bagCarrier: Aid = {
  id: 'bag',
  name: { de: 'Taschenträger', en: 'Bag carrier' },
  help: {
    de: 'Ein breiter Griff für Einkaufs- und Reisetaschen, damit die Henkel nicht in die Finger schneiden.',
    en: 'A wide grip for shopping and travel bags, so the handles do not cut into your fingers.',
  },
  print: {
    de: 'Flach drucken, mit 5 Wänden und viel Füllung. Henkel durch den unteren Spalt einfädeln. Die Tragkraft ist nicht getestet: zuerst vorsichtig mit wenig Gewicht probieren.',
    en: 'Print flat with 5 walls and high infill. Thread the bag handles through the bottom gap. Load capacity is untested: try it carefully with little weight first.',
  },
  params: [
    p('hand', 'Handbreite', 'Hand width', 70, 110, 5, 90),
    p('strap', 'Platz für die Henkel', 'Room for the handles', 8, 24, 2, 16),
    p('thickness', 'Dicke', 'Thickness', 10, 20, 1, 14),
  ],
  build(wasm, keep, v) {
    const half = v.hand / 2;
    const bottom = -14 - v.strap; // lower edge of the strap slot
    const stadium = (x: number, lower: number, upper: number) => {
      const r = (upper - lower) / 2;
      return keep(keep(circle(wasm, keep, r, -x + r, lower + r).add(circle(wasm, keep, r, x - r, lower + r))).hull());
    };
    const corners = [-1, 1].flatMap((side) => [28, bottom].map((y) => circle(wasm, keep, 14, side * half, y)));
    const outline = keep(wasm.CrossSection.hull(corners));
    const gap = keep(keep(wasm.CrossSection.square([6, 16])).translate([-3, bottom - 15]));
    const openings = keep(keep(stadium(half, 0, 28).add(stadium(half, bottom, -14))).add(gap));
    return keep(keep(outline.subtract(openings)).extrude(v.thickness));
  },
};

const CARD_THICKNESS = 0.76; // bank cards and many ID cards
const GRIP_HEIGHT = 55;
const CARD_DEPTH = 18;

const cardGrip: Aid = {
  id: 'ticket',
  name: { de: 'Kartengriff', en: 'Card grip' },
  help: {
    de: 'Ein Griff für Bankkarte oder Fahrkarte, zum Hinhalten und Herausziehen am Automaten.',
    en: 'A handle for a bank card or travel card, to tap it or pull it out of a machine.',
  },
  print: {
    de: 'Stehend drucken, Schlitz oben. Sitzt die Karte locker, den Schlitz schmaler stellen.',
    en: 'Print upright, slot on top. If the card is loose, make the slot narrower.',
  },
  params: [
    p('card', 'Breite der Karte', 'Card width', 50, 60, 0.5, 54),
    p('slot', 'Schlitzdicke', 'Slot thickness', 0.8, 2, 0.1, 1),
    p('finger', 'Fingerloch', 'Finger hole', 18, 26, 1, 22),
  ],
  build(wasm, keep, v, clearance) {
    const w = v.card + clearance;
    const end = w / 2 + 4 - 6;
    const outline = keep(keep(circle(wasm, keep, 6, -end).add(circle(wasm, keep, 6, end))).hull());
    const body = keep(outline.extrude(GRIP_HEIGHT));
    const slot = box(wasm, keep, [w, v.slot, CARD_DEPTH + 1], [-w / 2, -v.slot / 2, GRIP_HEIGHT - CARD_DEPTH]);
    const round = keep(wasm.Manifold.cylinder(14, v.finger / 2, v.finger / 2, SEGMENTS, true));
    const hole = keep(keep(round.rotate([90, 0, 0])).translate([0, 0, 19]));
    return keep(keep(body.subtract(slot)).subtract(hole));
  },
  item(wasm, keep, v, _clearance, grow) {
    const w = v.card + grow;
    return box(wasm, keep, [w, CARD_THICKNESS, 85.6], [-w / 2, -CARD_THICKNESS / 2, GRIP_HEIGHT - CARD_DEPTH]);
  },
};

const TUBE_WALL = 5;
const TUBE_HEIGHT = 12;

const tubeKey: Aid = {
  id: 'tube',
  name: { de: 'Tubenquetscher', en: 'Tube squeezer' },
  help: {
    de: 'Drehschlüssel zum Aufrollen von Tuben. Drehen statt kräftig drücken.',
    en: 'A winding key that rolls up a tube, so you can turn instead of squeezing hard.',
  },
  print: {
    de: 'Flach drucken, ohne Stützen. Das flache Tubenende durch den Schlitz schieben und aufrollen.',
    en: 'Print flat, no supports. Push the flat end of the tube through the slot and roll it up.',
  },
  params: [
    p('width', 'Breite des flachen Tubenendes', 'Width of the flat tube end', 20, 60, 0.5, 35),
    p('thickness', 'Dicke des flachen Tubenendes', 'Thickness of the flat tube end', 0.5, 4, 0.1, 1.5),
    p('grip', 'Größe des Drehgriffs', 'Turning grip size', 30, 55, 1, 40),
  ],
  build(wasm, keep, v, clearance) {
    const w = v.width + clearance;
    const t = v.thickness + clearance;
    const half = t / 2 + TUBE_WALL;
    const end = w / 2 + TUBE_WALL;
    const bar = keep(keep(wasm.CrossSection.square([end * 2, half * 2])).translate([-end, -half]));
    const outline = keep(
      keep(bar.add(circle(wasm, keep, half, -end))).add(circle(wasm, keep, v.grip / 2, end + v.grip * 0.35)),
    );
    const body = keep(outline.extrude(TUBE_HEIGHT));
    return keep(body.subtract(box(wasm, keep, [w, t, TUBE_HEIGHT + 2], [-w / 2, -t / 2, -1])));
  },
  item(wasm, keep, v, _clearance, grow) {
    const w = v.width + grow;
    const t = v.thickness + grow;
    return box(wasm, keep, [w, t, TUBE_HEIGHT + 30], [-w / 2, -t / 2, -15]);
  },
};

const LEVER_HEIGHT = 7;
const RAMP = 18;

const ringPull: Aid = {
  id: 'ringpull',
  name: { de: 'Laschenöffner', en: 'Ring pull opener' },
  help: {
    de: 'Flacher Hebel für Dosen mit Lasche. Die Fingernägel werden nicht gebraucht.',
    en: 'A flat lever for cans with a pull tab, so you do not need your fingernails.',
  },
  print: {
    de: 'Flach drucken, ohne Stützen. Die dünne Spitze unter die Lasche schieben und den Griff nach unten drücken.',
    en: 'Print flat, no supports. Slide the thin tip under the tab and push the handle down.',
  },
  params: [
    p('length', 'Länge des Hebels', 'Lever length', 70, 130, 5, 95),
    p('width', 'Breite des Griffs', 'Handle width', 20, 35, 1, 26),
    p('tip', 'Dicke der Spitze', 'Tip thickness', 0.8, 2.5, 0.1, 1.4),
  ],
  build(wasm, keep, v) {
    const r = v.width / 2;
    const bar = keep(keep(wasm.CrossSection.square([v.length - r, v.width])).translate([0, -r]));
    const outline = keep(bar.add(circle(wasm, keep, r, v.length - r)));
    const plan = keep(keep(outline.subtract(circle(wasm, keep, r * 0.5, v.length - r))).extrude(LEVER_HEIGHT));
    const side = keep(
      new wasm.CrossSection([
        [
          [0, 0],
          [v.length, 0],
          [v.length, LEVER_HEIGHT],
          [RAMP, LEVER_HEIGHT],
          [0, v.tip],
        ],
      ]),
    );
    const span = v.width + 2;
    const wedge = keep(keep(keep(side.extrude(span)).rotate([90, 0, 0])).translate([0, span / 2, 0]));
    return keep(plan.intersect(wedge));
  },
};

const PLUG_HEIGHT = 10;
const FINGER_HOLE = 11; // radius, so a finger fits through

const plugGrip: Aid = {
  id: 'usb',
  name: { de: 'Steckergriff', en: 'Plug grip' },
  help: {
    de: 'Zwei Fingerschlaufen, um USB- und Ladekabel abzuziehen. Nicht für Netzstecker.',
    en: 'Two finger loops to pull out USB and charging cables. Not for mains plugs.',
  },
  print: {
    de: 'Flach drucken. Über die Steckerspitze auf das Gehäuse schieben und mit einer M3×16-Schraube leicht festklemmen.',
    en: 'Print flat. Slide it over the plug tip onto the housing and clamp it gently with an M3×16 screw.',
  },
  params: [
    p('width', 'Breite des Steckergehäuses', 'Plug housing width', 7, 18, 0.1, 11),
    p('thickness', 'Dicke des Steckergehäuses', 'Plug housing thickness', 3, 10, 0.1, 6),
  ],
  build(wasm, keep, v, clearance) {
    const w = v.width + clearance;
    const t = v.thickness + clearance;
    const x = w / 2 + FINGER_HOLE + 4;
    const outline = keep(keep(circle(wasm, keep, FINGER_HOLE + 3.5, -x).add(circle(wasm, keep, FINGER_HOLE + 3.5, x))).hull());
    const loops = keep(keep(outline.subtract(circle(wasm, keep, FINGER_HOLE, -x))).subtract(circle(wasm, keep, FINGER_HOLE, x)));
    const body = keep(loops.extrude(PLUG_HEIGHT));
    const slot = box(wasm, keep, [w, t, PLUG_HEIGHT + 2], [-w / 2, -t / 2, -1]);
    // Pilot hole for an M3 screw that clamps the plug, so the grip cannot slide off when pulled.
    const pilot = keep(keep(keep(wasm.Manifold.cylinder(20, 1.3, 1.3, 32)).rotate([-90, 0, 0])).translate([0, 0, PLUG_HEIGHT / 2]));
    return keep(keep(body.subtract(slot)).subtract(pilot));
  },
  item(wasm, keep, v, _clearance, grow) {
    const w = v.width + grow;
    const t = v.thickness + grow;
    return box(wasm, keep, [w, t, 40], [-w / 2, -t / 2, -15]);
  },
};

const STRAW_HEIGHT = 18;
const RIM_DEPTH = 12;

const strawHolder: Aid = {
  id: 'straw',
  name: { de: 'Strohhalmhalter', en: 'Straw holder' },
  help: {
    de: 'Hält den Strohhalm am Becherrand, damit er nicht wegrutscht.',
    en: 'Keeps a straw in place on the rim of a cup.',
  },
  print: {
    de: 'Mit dem Schlitz nach oben drucken. Umgedreht auf den Becherrand stecken.',
    en: 'Print with the slot facing up. Turn it over and push it onto the cup rim.',
  },
  params: [
    p('straw', 'Durchmesser des Strohhalms', 'Straw diameter', 5, 12, 0.1, 7),
    p('rim', 'Dicke des Becherrands', 'Cup rim thickness', 1, 6, 0.1, 3),
  ],
  build(wasm, keep, v, clearance) {
    const rim = v.rim + clearance;
    const hole = (v.straw + clearance) / 2;
    const inner = rim + 6;
    const centre = inner + hole;
    const plate = keep(keep(wasm.CrossSection.square([inner, 16])).translate([0, -8]));
    const outline = keep(keep(plate.add(circle(wasm, keep, hole + 3, centre))).hull());
    const body = keep(outline.extrude(STRAW_HEIGHT));
    const slot = box(wasm, keep, [rim, 40, RIM_DEPTH + 1], [3, -20, STRAW_HEIGHT - RIM_DEPTH]);
    const bore = cylinder(wasm, keep, STRAW_HEIGHT + 2, hole, [centre, 0, -1]);
    return keep(keep(body.subtract(slot)).subtract(bore));
  },
  item(wasm, keep, v, clearance, grow) {
    const rim = v.rim + grow;
    const centre = v.rim + clearance + 6 + (v.straw + clearance) / 2;
    const wall = box(wasm, keep, [rim, 30, RIM_DEPTH], [3 + (v.rim + clearance - rim) / 2, -15, STRAW_HEIGHT - RIM_DEPTH]);
    return keep(wall.add(cylinder(wasm, keep, 60, (v.straw + grow) / 2, [centre, 0, -20])));
  },
};

/** The region of each part that decides whether it fits: [corner, size]. */
const jarOpener: Aid = {
  id: 'jar',
  name: { de: 'Glasöffner', en: 'Jar opener' },
  help: {
    de: 'Ein großer Schlüssel für Schraubdeckel von Gläsern. Der lange Hebel spart Kraft.',
    en: 'A large wrench for screw lids on jars. The long lever saves strength.',
  },
  print: {
    de: 'Flach drucken, mit 4 Wänden. Von oben auf den Deckel setzen und am Hebel drehen. Ein fest sitzendes Vakuumglas kann trotzdem zu schwer sein.',
    en: 'Print flat with 4 walls. Put it on the lid from above and turn the lever. A tight vacuum jar may still be too hard.',
  },
  params: [
    p('lid', 'Durchmesser des Deckels', 'Lid diameter', 40, 90, 0.5, 66),
    p('lidHeight', 'Höhe des Deckels', 'Lid height', 8, 20, 0.5, 12),
    p('length', 'Länge des Hebels', 'Lever length', 90, 150, 5, 120),
  ],
  build(wasm, keep, v, clearance) {
    const radius = (v.lid + clearance) / 2;
    const height = v.lidHeight + 2;
    const outline = keep(keep(circle(wasm, keep, radius + 7).add(circle(wasm, keep, 12, v.length))).hull());
    // The teeth are cut out of the bore in 2D, which is much faster than adding them one by one in 3D.
    const count = Math.round((radius * Math.PI * 2) / 6);
    const teeth = Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      return keep(keep(wasm.CrossSection.circle(1, 16)).translate([Math.cos(a) * (radius + 1), Math.sin(a) * (radius + 1)]));
    });
    const bore = keep(circle(wasm, keep, radius + 1).subtract(keep(wasm.CrossSection.union(teeth))));
    const pocket = keep(keep(bore.extrude(height)).translate([0, 0, 3]));
    const body = keep(keep(outline.extrude(height)).subtract(pocket));
    return keep(body.subtract(cylinder(wasm, keep, 5, radius - 6, [0, 0, -1])));
  },
  item(wasm, keep, v, _clearance, grow) {
    return cylinder(wasm, keep, v.lidHeight, (v.lid + grow) / 2, [0, 0, 3]);
  },
};

const pillPusher: Aid = {
  id: 'pill',
  name: { de: 'Tablettendrücker', en: 'Pill pusher' },
  help: {
    de: 'Ein breiter Stempel, um Tabletten mit der Handfläche aus dem Blister zu drücken.',
    en: 'A wide plunger to push tablets out of a blister pack with the palm of your hand.',
  },
  print: {
    de: 'Mit der breiten Seite auf dem Druckbett drucken. Blister mit der Folie nach unten über eine Schale halten und drücken. Vorher in der Apotheke fragen, ob deine Tablette das verträgt.',
    en: 'Print with the wide side on the bed. Hold the blister foil side down over a bowl and press. Ask your pharmacist first whether your tablet can take this.',
  },
  params: [
    p('tablet', 'Durchmesser der Tablette', 'Tablet diameter', 5, 20, 0.5, 10),
    p('palm', 'Breite der Druckfläche', 'Width of the palm rest', 35, 60, 1, 45),
    p('reach', 'Länge des Stempels', 'Plunger length', 15, 35, 1, 22),
  ],
  build(wasm, keep, v) {
    const palm = v.palm / 2;
    const tip = v.tablet * 0.4;
    const rim = keep(wasm.Manifold.cylinder(3, palm - 3, palm, SEGMENTS));
    const disc = cylinder(wasm, keep, 5, palm, [0, 0, 3]);
    const stem = keep(keep(wasm.Manifold.cylinder(v.reach, tip + 5, tip, SEGMENTS)).translate([0, 0, 8]));
    return keep(keep(rim.add(disc)).add(stem));
  },
};

const knobTurner: Aid = {
  id: 'knob',
  name: { de: 'Drehknopf-Hebel', en: 'Knob turner' },
  help: {
    de: 'Ein Hebel für Drehknöpfe mit Griffsteg, zum Beispiel an Heizung, Waschmaschine oder Herd.',
    en: 'A lever for knobs with a raised bar, for example on heaters, washing machines or cookers.',
  },
  print: {
    de: 'Flach in PETG drucken. Nur auf kalte Knöpfe stecken und danach wieder abnehmen, nie am Herd stecken lassen.',
    en: 'Print flat in PETG. Only put it on cold knobs and take it off afterwards, never leave it on a cooker.',
  },
  params: [
    p('barLength', 'Länge des Griffstegs', 'Length of the bar', 20, 55, 0.5, 40),
    p('barWidth', 'Breite des Griffstegs', 'Width of the bar', 5, 20, 0.5, 10),
    p('depth', 'Höhe des Griffstegs', 'Height of the bar', 8, 20, 0.5, 12),
    p('length', 'Länge des Hebels', 'Lever length', 70, 130, 5, 90),
  ],
  build(wasm, keep, v, clearance) {
    const l = v.barLength + clearance;
    const w = v.barWidth + clearance;
    const radius = Math.hypot(l, w) / 2 + 4;
    const outline = keep(keep(circle(wasm, keep, radius).add(circle(wasm, keep, 12, v.length))).hull());
    const slot = box(wasm, keep, [l, w, v.depth + 1], [-l / 2, -w / 2, 3]);
    return keep(keep(outline.extrude(v.depth + 3)).subtract(slot));
  },
  item(wasm, keep, v, _clearance, grow) {
    const l = v.barLength + grow;
    const w = v.barWidth + grow;
    return box(wasm, keep, [l, w, v.depth], [-l / 2, -w / 2, 3]);
  },
};

const PROBES: Record<string, (v: Values) => [[number, number, number], [number, number, number]]> = {
  key: () => [[0, -50, 0], [3, 100, 50]],
  jar: (v) => [[-60, -60, v.lidHeight - 1], [60 + v.lid / 2 + 7, 120, 3]],
  knob: (v) => [[-35, -35, v.depth], [70, 70, 3]],
  pen: () => [[-50, -50, 0], [100, 100, 6]],
  handle: (v) => [[-50, -50, v.length - 6], [100, 100, 6]],
  opener: (v) => [[-35, -35, v.capHeight - 4], [70, 70, 5]],
  cards: () => [[0, -10, 0], [15, 100, 60]],
  usb: () => [[-50, -20, 0], [100, 40, 3]],
  straw: () => [[-10, -30, 3], [60, 60, 5]],
  tube: () => [[-50, -10, 0], [100, 20, 3]],
  ticket: () => [[-40, -10, GRIP_HEIGHT - 5], [80, 20, 5]],
};

export const hasProbe = (aid: Aid) => aid.id in PROBES;

/** A small slice of the part, printed first to check the fit without wasting material. */
export function buildProbe(wasm: ManifoldToplevel, keep: Keep, aid: Aid, v: Values, clearance: number): Manifold {
  const [from, size] = PROBES[aid.id](v);
  const slice = keep(aid.build(wasm, keep, v, clearance).intersect(box(wasm, keep, size, from)));
  return keep(slice.translate([0, 0, -slice.boundingBox().min[2]]));
}

export const AIDS: Aid[] = [keyTurner, penGrip, handle, zipperPull, cardHolder, bottleOpener, bagCarrier, cardGrip, tubeKey, ringPull, plugGrip, strawHolder, jarOpener, pillPusher, knobTurner];

export const defaults = (aid: Aid): Values => Object.fromEntries(aid.params.map((q) => [q.id, q.value]));

/** Keeps a typed value inside the allowed range. */
export const clamp = (param: Param, value: number) =>
  Number.isFinite(value) ? Math.min(param.max, Math.max(param.min, value)) : param.value;

export interface MeshData {
  positions: Float32Array; // three corners per triangle
  size: [number, number, number];
}

/** Runs a geometry function and frees the WebAssembly memory afterwards. */
export function withKernel<T>(run: (keep: Keep) => T): T {
  const trash: { delete(): void }[] = [];
  const keep: Keep = (object) => {
    trash.push(object);
    return object;
  };
  try {
    return run(keep);
  } finally {
    trash.forEach((object) => object.delete());
  }
}

export function toMeshData(solid: Manifold): MeshData {
  const { numProp, vertProperties, triVerts } = solid.getMesh();
  const positions = new Float32Array(triVerts.length * 3);
  triVerts.forEach((vertex, i) => positions.set(vertProperties.subarray(vertex * numProp, vertex * numProp + 3), i * 3));
  const { min, max } = solid.boundingBox();
  return { positions, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] };
}
