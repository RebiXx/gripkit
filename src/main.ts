import Module from 'manifold-3d';
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import { AIDS, buildProbe, clamp, defaults, hasProbe, toMeshData, withKernel, type Aid, type Lang, type MeshData, type Param } from './aids';
import { CLEARANCE, decode, encode, type State } from './state';
import { toStl } from './stl';
import { to3mf } from './threemf';
import { loadClearance, renderPersonal, setupPersonal } from './personal';
import { icon } from './icons';
import './style.css';
import './photo';
import './extras';
import { createViewer, type View } from './viewer';
import { volume } from './volume';

const UI = {
  de: {
    title: 'GripKit',
    all: 'Alle',
    travel: 'Reise',
    intro: 'Griffhilfen zum Selberdrucken. Hilfe wählen, Gegenstand messen, STL herunterladen.',
    choose: 'Welche Hilfe?',
    measure: 'Maße in Millimetern',
    clearance: 'Spielraum (größer = lockerer)',
    download: 'STL herunterladen',
    download3mf: 'Als 3MF herunterladen',
    step1: '1 · Wählen',
    step2: '2 · Messen',
    step3: '3 · Drucken',
    skip: 'Zum Inhalt springen',
    less: 'kleiner',
    more: 'größer',
    probe: 'Erst Passung testen (kleines Teilstück)',
    share: 'Link kopieren',
    photo: 'Ohne Messschieber: per Foto messen',
    report: 'Druckbericht senden (GitHub, öffentlich)',
    reset: 'Zurücksetzen',
    copied: 'Link mit deinen Maßen kopiert.',
    copyFailed: 'Kopieren nicht möglich. Bitte die Adresse aus der Adresszeile kopieren.',
    size: 'Größe des Teils',
    print: 'So geht es',
    ghost: 'Orange = dein Gegenstand',
    safety:
      'Kein Medizinprodukt und noch nicht mit Betroffenen getestet. Nicht für heiße, scharfe oder sicherheitskritische Anwendungen. 3D-Drucke lassen sich schwer hygienisch reinigen: regelmäßig prüfen und ersetzen.',
    loading: 'Wird geladen …',
    failed: 'Die Geometrie konnte nicht berechnet werden. Bitte Seite neu laden.',
    noPreview: '3D-Vorschau in diesem Browser nicht möglich. Der Download funktioniert trotzdem.',
    other: 'English',
    iso: 'Schräg',
    top: 'Oben',
    front: 'Vorne',
    spin: 'Drehen',
    colors: 'Farbe in der Vorschau',
    weight: 'Material: höchstens ca. {g} g PLA',
  },
  en: {
    title: 'GripKit',
    all: 'All',
    travel: 'Travel',
    intro: 'Printable grip aids. Pick an aid, measure your object, download the STL.',
    choose: 'Which aid?',
    measure: 'Measurements in millimetres',
    clearance: 'Clearance (larger = looser)',
    download: 'Download STL',
    download3mf: 'Download as 3MF',
    step1: '1 · Choose',
    step2: '2 · Measure',
    step3: '3 · Print',
    skip: 'Skip to content',
    less: 'smaller',
    more: 'larger',
    probe: 'Test the fit first (small piece)',
    share: 'Copy link',
    photo: 'No caliper? Measure with a photo',
    report: 'Send a print report (GitHub, public)',
    reset: 'Reset',
    copied: 'Link with your measurements copied.',
    copyFailed: 'Copying is not possible. Please copy the address from the address bar.',
    size: 'Part size',
    print: 'How to use it',
    ghost: 'Orange = your object',
    safety:
      'Not a medical device and not yet tested with users. Not for hot, sharp or safety-critical use. 3D prints are hard to clean hygienically: inspect and replace them regularly.',
    loading: 'Loading …',
    failed: 'The geometry could not be calculated. Please reload the page.',
    noPreview: 'No 3D preview in this browser. Downloading still works.',
    other: 'Deutsch',
    iso: 'Angle',
    top: 'Top',
    front: 'Front',
    spin: 'Spin',
    colors: 'Preview colour',
    weight: 'Material: about {g} g PLA at most',
  },
} satisfies Record<Lang, Record<string, string>>;

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

let lang: Lang = navigator.language.startsWith('de') ? 'de' : 'en';
let aid: Aid = AIDS[0];
let clearance = loadClearance();
let travelOnly = false;
const TRAVEL = ['zipper', 'bag', 'ticket', 'tube', 'usb', 'straw'];
const values = new Map(AIDS.map((a) => [a.id, defaults(a)]));

function apply(state: State | undefined) {
  if (!state) return;
  aid = state.aid;
  clearance = state.clearance;
  values.set(aid.id, state.values);
}

/** A shared link wins over the last design saved in this browser. */
function restore() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem('gripkit');
  } catch {
    // Storage can be blocked; the app works without it.
  }
  apply(decode(location.hash) ?? decode(saved ?? ''));
}

function save() {
  const text = encode({ aid, values: values.get(aid.id)!, clearance });
  history.replaceState(null, '', `#${text}`);
  const body = `${location.href}\n\nPrinter / Drucker:\nMaterial:\nDid it fit? / Hat es gepasst?\nDid it help? / Hat es geholfen?\nWhat should change? / Was soll anders sein?`;
  $<HTMLAnchorElement>('#report').href =
    `https://github.com/RebiXx/gripkit/issues/new?${new URLSearchParams({ title: `Print report: ${aid.id}`, body })}`;
  try {
    localStorage.setItem('gripkit', text);
  } catch {
    // See restore().
  }
}
let current: MeshData | undefined;
let viewer: ReturnType<typeof createViewer> | undefined;

const COLORS: [string, Record<Lang, string>][] = [
  ['#2f7bff', { de: 'Blau', en: 'Blue' }],
  ['#e5484d', { de: 'Rot', en: 'Red' }],
  ['#2fbf71', { de: 'Grün', en: 'Green' }],
  ['#ffd23f', { de: 'Gelb', en: 'Yellow' }],
  ['#e9edf2', { de: 'Weiß', en: 'White' }],
  ['#3a3f47', { de: 'Schwarz', en: 'Black' }],
];
let color = COLORS[0][0];
try {
  const stored = localStorage.getItem('gripkit-color');
  if (COLORS.some(([hex]) => hex === stored)) color = stored!;
} catch {
  // See restore().
}

function renderColors() {
  $('#colors').setAttribute('aria-label', UI[lang].colors);
  $('#colors').replaceChildren(
    ...COLORS.map(([hex, name]) => {
      const button = document.createElement('button');
      button.style.background = hex;
      button.title = name[lang];
      button.setAttribute('aria-label', name[lang]);
      button.setAttribute('aria-pressed', String(hex === color));
      button.addEventListener('click', () => {
        color = hex;
        viewer?.color(hex);
        try {
          localStorage.setItem('gripkit-color', hex);
        } catch {
          // See restore().
        }
        for (const other of $('#colors').children) other.setAttribute('aria-pressed', String(other === button));
      });
      return button;
    }),
  );
}

function slider(param: Param, label: string, value: number, onChange: (value: number) => void) {
  const row = document.createElement('div');
  row.className = 'field';
  const id = `field-${param.id}`;
  row.innerHTML = `<label for="${id}"></label><div class="stepper"><button type="button">−</button><input type="number" id="${id}"><button type="button">+</button></div><input type="range" tabindex="-1" aria-hidden="true">`;
  row.querySelector('label')!.textContent = label;
  const [number, range] = row.querySelectorAll('input');
  for (const input of [number, range]) {
    input.min = String(param.min);
    input.max = String(param.max);
    input.step = String(param.step);
    input.value = String(value);
  }
  range.addEventListener('input', () => {
    number.value = range.value;
    onChange(range.valueAsNumber);
  });
  row.querySelectorAll('button').forEach((button, i) => {
    button.setAttribute('aria-label', `${label}: ${i ? UI[lang].more : UI[lang].less}`);
    button.addEventListener('click', () => {
      if (i) number.stepUp();
      else number.stepDown();
      number.dispatchEvent(new Event('change'));
    });
  });
  number.addEventListener('change', () => {
    const next = clamp(param, number.valueAsNumber);
    number.value = range.value = String(next);
    onChange(next);
  });
  return row;
}

let kernel: Awaited<ReturnType<typeof Module>> | undefined;

function update(reframe = false) {
  if (!kernel) return;
  const wasm = kernel;
  const v = values.get(aid.id)!;
  save();
  try {
    const [part, item] = withKernel((keep) => [
      toMeshData(aid.build(wasm, keep, v, clearance)),
      aid.item && toMeshData(aid.item(wasm, keep, v, clearance, 0)),
    ]);
    current = part!;
    viewer?.show(current, item, reframe);
    $('#size').textContent = `${UI[lang].size}: ${current.size.map((n) => Math.round(n)).join(' × ')} mm`;
    // Solid volume times the density of PLA; real prints with infill use less.
    $('#weight').textContent = UI[lang].weight.replace('{g}', String(Math.ceil((volume(current.positions) / 1000) * 1.24)));
    $<HTMLButtonElement>('#download').disabled = false;
    $<HTMLButtonElement>('#download-3mf').disabled = false;
    $<HTMLButtonElement>('#probe').disabled = false;
  } catch (error) {
    console.error(error);
    $('#status').textContent = UI[lang].failed;
    $<HTMLButtonElement>('#download').disabled = true;
    $<HTMLButtonElement>('#download-3mf').disabled = true;
    $<HTMLButtonElement>('#probe').disabled = true;
  }
}

function renderPanel() {
  const t = UI[lang];
  document.documentElement.lang = lang;
  for (const element of document.querySelectorAll<HTMLElement>('[data-t]')) {
    element.textContent = t[element.dataset.t as keyof typeof t];
  }
  $('#filter').replaceChildren(
    ...[false, true].map((only) => {
      const button = document.createElement('button');
      button.id = only ? 'filter-travel' : 'filter-all';
      button.textContent = only ? t.travel : t.all;
      button.setAttribute('aria-pressed', String(only === travelOnly));
      button.addEventListener('click', () => {
        travelOnly = only;
        renderPanel();
      });
      return button;
    }),
  );
  $('#aids').replaceChildren(
    ...AIDS.filter((a) => !travelOnly || TRAVEL.includes(a.id)).map((a) => {
      const button = document.createElement('button');
      button.innerHTML = icon(a.id);
      button.append(a.name[lang]);
      button.dataset.aid = a.id;
      button.setAttribute('aria-pressed', String(a === aid));
      button.addEventListener('click', () => {
        aid = a;
        renderPanel();
        $<HTMLButtonElement>(`[data-aid="${a.id}"]`).focus();
        update(true);
      });
      return button;
    }),
  );
  $('#probe').hidden = !hasProbe(aid);
  renderColors();
  $('#help').textContent = aid.help[lang];
  $('#how').textContent = aid.print[lang];
  $('#legend').hidden = !aid.item;
  const v = values.get(aid.id)!;
  const fields = aid.params.map((param) =>
    slider(param, param.label[lang], v[param.id], (value) => {
      v[param.id] = value;
      update();
    }),
  );
  if (aid.item) {
    fields.push(
      slider(CLEARANCE, t.clearance, clearance, (value) => {
        clearance = value;
        update();
      }),
    );
  }
  $('#fields').replaceChildren(...fields);
  renderPersonal(lang);
}

$('#language').addEventListener('click', () => {
  lang = lang === 'de' ? 'en' : 'de';
  renderPanel();
  update();
});

$('#share').addEventListener('click', async () => {
  save();
  try {
    await navigator.clipboard.writeText(location.href);
    $('#status').textContent = UI[lang].copied;
  } catch {
    $('#status').textContent = UI[lang].copyFailed;
  }
});

$('#reset').addEventListener('click', () => {
  values.set(aid.id, defaults(aid));
  clearance = loadClearance();
  $('#status').textContent = '';
  renderPanel();
  update(true);
});

// Opening another shared link in the same tab only changes the hash.
window.addEventListener('hashchange', () => {
  apply(decode(location.hash));
  renderPanel();
  update(true);
});

function download(mesh: MeshData, name: string, format: 'stl' | '3mf' = 'stl') {
  const data = format === 'stl' ? toStl(mesh.positions) : to3mf(mesh.positions);
  const url = URL.createObjectURL(new Blob([data], { type: `model/${format}` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.${format}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('#download').addEventListener('click', () => {
  if (current) download(current, `gripkit-${aid.id}`);
});

$('#download-3mf').addEventListener('click', () => {
  if (current) download(current, `gripkit-${aid.id}`, '3mf');
});

for (const button of document.querySelectorAll<HTMLElement>('[data-step]')) {
  button.addEventListener('click', () => {
    const target = $(`#${button.dataset.step}`);
    target.scrollIntoView({ block: 'start' });
    target.focus({ preventScroll: true });
  });
}
$('#skip').addEventListener('click', () => $('#finder').focus());

setupPersonal({
  kernel: () => kernel,
  download: (mesh) => download(mesh, 'gripkit-calibration'),
  state: () => encode({ aid, values: values.get(aid.id)!, clearance }),
  load(text) {
    apply(decode(text));
    renderPanel();
    update(true);
  },
  calibrate(value) {
    clearance = value;
    renderPanel();
    update();
  },
});

$('#probe').addEventListener('click', () => {
  const wasm = kernel;
  if (!wasm) return;
  const mesh = withKernel((keep) => toMeshData(buildProbe(wasm, keep, aid, values.get(aid.id)!, clearance)));
  download(mesh, `gripkit-${aid.id}-test`);
});

for (const button of document.querySelectorAll<HTMLElement>('[data-view]')) {
  button.addEventListener('click', () => viewer?.view(button.dataset.view as View));
}

$('#spin').addEventListener('click', () => {
  const on = $('#spin').getAttribute('aria-pressed') !== 'true';
  $('#spin').setAttribute('aria-pressed', String(on));
  viewer?.spin(on);
});

restore();
renderPanel();
$('#status').textContent = UI[lang].loading;
try {
  viewer = createViewer($('#viewer'));
  viewer.color(color);
} catch {
  $('#viewer').textContent = UI[lang].noPreview;
}
Module({ locateFile: () => wasmUrl })
  .then((wasm) => {
    wasm.setup();
    kernel = wasm;
    $('#status').textContent = '';
    update(true);
  })
  .catch((error) => {
    console.error(error);
    $('#status').textContent = UI[lang].failed;
  });
