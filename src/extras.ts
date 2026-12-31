/** Problem finder, display settings and offline support. */
import type { Lang } from './aids';
import { PROBLEMS } from './problems';

const TEXT = {
  de: { finder: 'Was fällt dir schwer?', choose: 'Bitte wählen …', big: 'Große Schrift', contrast: 'Starker Kontrast' },
  en: { finder: 'What is difficult for you?', choose: 'Please choose …', big: 'Large text', contrast: 'High contrast' },
};

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const finder = $<HTMLSelectElement>('#finder');
// The language button offers the other language.
const lang = (): Lang => ($('#language').textContent === 'English' ? 'de' : 'en');

function render() {
  const t = TEXT[lang()];
  $('#finder-label').textContent = t.finder;
  $('#big').textContent = t.big;
  $('#contrast').textContent = t.contrast;
  finder.replaceChildren(new Option(t.choose, ''), ...PROBLEMS.map((p) => new Option(p.text[lang()], p.aid)));
}
new MutationObserver(render).observe($('#language'), { childList: true, characterData: true, subtree: true });
render();

finder.addEventListener('change', () => {
  if (!finder.value) return;
  $('#filter-all').click();
  $(`[data-aid="${finder.value}"]`).click();
});

for (const name of ['big', 'contrast']) {
  const button = $(`#${name}`);
  const set = (on: boolean) => {
    document.documentElement.classList.toggle(name, on);
    button.setAttribute('aria-pressed', String(on));
  };
  try {
    set(localStorage.getItem(`gripkit-${name}`) === '1');
  } catch {
    set(false); // Storage can be blocked.
  }
  button.addEventListener('click', () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    set(on);
    try {
      localStorage.setItem(`gripkit-${name}`, on ? '1' : '0');
    } catch {
      // The setting then lasts until the page is closed.
    }
  });
}

/** Stores everything the first visit loaded, so the app also opens without a network. */
async function keepOffline() {
  await navigator.serviceWorker.register('./sw.js');
  await navigator.serviceWorker.ready;
  // The geometry kernel is loaded once the download button is enabled.
  while ($<HTMLButtonElement>('#download').disabled) await new Promise((r) => setTimeout(r, 300));
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  const own = [location.pathname, ...loaded].filter((url) => new URL(url, location.href).origin === location.origin);
  await (await caches.open('gripkit')).addAll([...new Set(own)]);
  document.documentElement.dataset.offline = 'ready';
}
if (import.meta.env.PROD && 'serviceWorker' in navigator) keepOffline().catch((error) => console.warn(error));
