/** Saved parts and printer calibration. Everything stays in this browser. */
import type { ManifoldToplevel } from 'manifold-3d';
import { toMeshData, withKernel, type Lang, type MeshData } from './aids';
import { buildCalibration, CHOICES } from './calibration';
import { CLEARANCE, decode } from './state';

const TEXT = {
  de: {
    parts: 'Meine Teile',
    name: 'Name, zum Beispiel „Haustürschlüssel“',
    save: 'Aktuelle Maße speichern',
    remove: 'Löschen',
    failed: 'Dieser Browser erlaubt kein Speichern.',
    title: 'Drucker einstellen (einmalig)',
    intro: 'Teststück drucken und den Stift in die Löcher stecken. Die Punkte zeigen die Nummer. Wähle das erste Loch, in das der Stift ohne Gewalt passt.',
    download: 'Teststück herunterladen',
    choice: 'Passendes Loch',
    apply: 'Für alle Hilfen übernehmen',
    applied: 'Spielraum gespeichert: {v} mm',
    option: 'Loch {n}: {v} mm',
  },
  en: {
    parts: 'My parts',
    name: 'Name, for example "front door key"',
    save: 'Save current measurements',
    remove: 'Delete',
    failed: 'This browser does not allow saving.',
    title: 'Set up your printer (once)',
    intro: 'Print the test piece and put the pin into the holes. The dots show the number. Choose the first hole the pin fits into without force.',
    download: 'Download test piece',
    choice: 'Hole that fits',
    apply: 'Use for all aids',
    applied: 'Clearance saved: {v} mm',
    option: 'Hole {n}: {v} mm',
  },
};

interface Part {
  name: string;
  state: string;
}

interface App {
  kernel(): ManifoldToplevel | undefined;
  download(mesh: MeshData): void;
  state(): string;
  load(state: string): void;
  calibrate(clearance: number): void;
}

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
let lang: Lang = 'de';
let app: App;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function loadClearance(): number {
  const value = Number(read('gripkit-clearance'));
  return value >= CLEARANCE.min && value <= CLEARANCE.max ? value : CLEARANCE.value;
}

/** Ignores anything in storage that is not a valid design. */
function loadParts(): Part[] {
  try {
    const data: unknown = JSON.parse(read('gripkit-parts') ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.filter((p): p is Part => typeof p?.name === 'string' && typeof p?.state === 'string' && !!decode(p.state));
  } catch {
    return [];
  }
}

function storeParts(parts: Part[]) {
  if (!write('gripkit-parts', JSON.stringify(parts))) $('#status').textContent = TEXT[lang].failed;
  renderList();
}

function renderList() {
  $('#part-list').replaceChildren(
    ...loadParts().map((part) => {
      const item = document.createElement('li');
      const open = document.createElement('button');
      open.textContent = part.name;
      open.addEventListener('click', () => app.load(part.state));
      const remove = document.createElement('button');
      remove.textContent = '✕';
      remove.setAttribute('aria-label', `${TEXT[lang].remove}: ${part.name}`);
      remove.addEventListener('click', () => storeParts(loadParts().filter((p) => p.name !== part.name)));
      item.append(open, remove);
      return item;
    }),
  );
}

export function renderPersonal(next: Lang) {
  lang = next;
  const t = TEXT[lang];
  $('#parts-title').textContent = t.parts;
  $('#part-name-label').textContent = t.name;
  $('#part-save').textContent = t.save;
  $('#cal-title').textContent = t.title;
  $('#cal-intro').textContent = t.intro;
  $('#cal-download').textContent = t.download;
  $('#cal-label').textContent = t.choice;
  $('#cal-apply').textContent = t.apply;
  const choice = $<HTMLSelectElement>('#cal-choice');
  const selected = choice.value || String(loadClearance());
  choice.replaceChildren(
    ...CHOICES.map((v, i) => new Option(t.option.replace('{n}', String(i + 1)).replace('{v}', String(v)), String(v))),
  );
  choice.value = CHOICES.map(String).includes(selected) ? selected : String(CLEARANCE.value);
  renderList();
}

export function setupPersonal(host: App) {
  app = host;
  $('#part-save').addEventListener('click', () => {
    const input = $<HTMLInputElement>('#part-name');
    const name = input.value.trim();
    if (!name) return input.focus();
    // Saving under an existing name replaces that part.
    storeParts([...loadParts().filter((p) => p.name !== name), { name, state: app.state() }]);
    input.value = '';
  });
  $('#cal-download').addEventListener('click', () => {
    const wasm = app.kernel();
    if (wasm) app.download(withKernel((keep) => toMeshData(buildCalibration(wasm, keep))));
  });
  $('#cal-apply').addEventListener('click', () => {
    const value = Number($<HTMLSelectElement>('#cal-choice').value);
    write('gripkit-clearance', String(value));
    app.calibrate(value);
    $('#cal-status').textContent = TEXT[lang].applied.replace('{v}', String(value));
  });
}
