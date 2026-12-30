/** Turns the current design into a short text for the address bar and local storage, and back. */
import { AIDS, clamp, type Aid, type Param, type Values } from './aids';

export const CLEARANCE: Param = { id: 'clearance', label: { de: 'Spielraum', en: 'Clearance' }, min: 0.1, max: 1, step: 0.1, value: 0.4 };

export interface State {
  aid: Aid;
  values: Values;
  clearance: number;
}

export function encode({ aid, values, clearance }: State): string {
  const entries = aid.params.map((p) => [p.id, String(values[p.id])]);
  return new URLSearchParams([['aid', aid.id], ...entries, [CLEARANCE.id, String(clearance)]]).toString();
}

/** Returns undefined for unknown input. Values from outside are kept inside their ranges. */
export function decode(text: string): State | undefined {
  const query = new URLSearchParams(text.replace(/^#/, ''));
  const aid = AIDS.find((a) => a.id === query.get('aid'));
  if (!aid) return undefined;
  const read = (p: Param) => (query.has(p.id) ? clamp(p, Number(query.get(p.id))) : p.value);
  return { aid, values: Object.fromEntries(aid.params.map((p) => [p.id, read(p)])), clearance: read(CLEARANCE) };
}
