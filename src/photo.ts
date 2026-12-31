import { measure, type Point } from './measure';

const TEXT = {
  de: {
    intro:
      'Lege eine alte oder umgedrehte Karte in Bankkartengröße direkt neben den Gegenstand, beide flach. Fotografiere gerade von oben, mit etwas Abstand. Das Foto bleibt auf deinem Gerät.',
    steps: [
      'Tippe auf ein Ende der langen Kartenkante.',
      'Tippe auf das andere Ende der Kartenkante.',
      'Tippe auf den Anfang des Maßes am Gegenstand.',
      'Tippe auf das Ende des Maßes.',
    ],
    result: 'Gemessen: ca. {mm} mm. Bitte nachprüfen, ein Foto ist ungenau, besonders bei kleinen Maßen.',
    range: ' Erlaubt sind {min} bis {max} mm, der Wert wird angepasst.',
    apply: 'Übernehmen',
    again: 'Neu antippen',
    close: 'Schließen',
  },
  en: {
    intro:
      'Put an old or face-down card of bank card size right next to the object, both flat. Take the photo straight from above, from a little distance. The photo stays on your device.',
    steps: [
      'Tap one end of the long card edge.',
      'Tap the other end of the card edge.',
      'Tap where the measurement on the object starts.',
      'Tap where it ends.',
    ],
    result: 'Measured: about {mm} mm. Please check it, photos are inexact, especially for small sizes.',
    range: ' Allowed are {min} to {max} mm, the value will be adjusted.',
    apply: 'Use value',
    again: 'Tap again',
    close: 'Close',
  },
};

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const dialog = $<HTMLDialogElement>('#photo-dialog');
const canvas = $<HTMLCanvasElement>('#photo-canvas');
const file = $<HTMLInputElement>('#photo-file');
const target = $<HTMLSelectElement>('#photo-target');
const apply = $<HTMLButtonElement>('#photo-apply');
const context = canvas.getContext('2d')!;

let points: Point[] = [];
let image: ImageBitmap | undefined;
// The language button offers the other language.
const text = () => TEXT[$('#language').textContent === 'English' ? 'de' : 'en'];
const input = () => document.getElementById(target.value) as HTMLInputElement;

function draw() {
  const t = text();
  apply.disabled = points.length < 4;
  if (!image) return;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  context.lineWidth = Math.max(2, canvas.width / 300);
  points.forEach(([x, y], i) => {
    context.strokeStyle = context.fillStyle = i < 2 ? '#2f7bff' : '#ff8a00';
    context.beginPath();
    context.arc(x, y, context.lineWidth * 3, 0, Math.PI * 2);
    context.stroke();
    if (i % 2) {
      context.beginPath();
      context.moveTo(...points[i - 1]);
      context.lineTo(x, y);
      context.stroke();
    }
  });
  const mm = points.length === 4 ? measure(points) : undefined;
  let message = t.steps[points.length] ?? '';
  if (mm !== undefined) {
    const { min, max } = input();
    message = t.result.replace('{mm}', mm.toFixed(1));
    if (mm < Number(min) || mm > Number(max)) message += t.range.replace('{min}', min).replace('{max}', max);
  }
  $('#photo-step').textContent = message;
}

$('#photo-open').addEventListener('click', () => {
  const t = text();
  $('#photo-intro').textContent = t.intro;
  apply.textContent = t.apply;
  $('#photo-again').textContent = t.again;
  $('#photo-close').textContent = t.close;
  target.replaceChildren(
    ...[...document.querySelectorAll<HTMLInputElement>('#fields input[type=number]')]
      .filter((field) => field.id !== 'field-clearance')
      .map((field) => new Option(field.labels![0].textContent!, field.id)),
  );
  image = undefined;
  points = [];
  file.value = '';
  canvas.width = canvas.height = 0;
  $('#photo-step').textContent = '';
  apply.disabled = true;
  dialog.showModal();
});

file.addEventListener('change', async () => {
  const chosen = file.files?.[0];
  if (!chosen) return;
  image = await createImageBitmap(chosen);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  points = [];
  draw();
});

canvas.addEventListener('click', (event) => {
  if (points.length === 4) return;
  const box = canvas.getBoundingClientRect();
  points.push([
    ((event.clientX - box.left) / box.width) * canvas.width,
    ((event.clientY - box.top) / box.height) * canvas.height,
  ]);
  draw();
});

target.addEventListener('change', draw);
$('#photo-again').addEventListener('click', () => {
  points = [];
  draw();
});
$('#photo-close').addEventListener('click', () => dialog.close());
apply.addEventListener('click', () => {
  const mm = measure(points);
  if (mm === undefined) return;
  const field = input();
  const step = Number(field.step);
  field.value = String(Number((Math.round(mm / step) * step).toFixed(1)));
  field.dispatchEvent(new Event('change'));
  dialog.close();
});
