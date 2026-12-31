import type { Lang } from './aids';

/** Everyday difficulties, and the aid that may help with each one. */
export const PROBLEMS: { aid: string; text: Record<Lang, string> }[] = [
  { aid: 'key', text: { de: 'Den Schlüssel im Schloss drehen', en: 'Turning a key in a lock' } },
  { aid: 'pen', text: { de: 'Einen dünnen Stift halten, schreiben', en: 'Holding a thin pen, writing' } },
  { aid: 'handle', text: { de: 'Besteck, Zahnbürste oder Kamm halten', en: 'Holding cutlery, a toothbrush or a comb' } },
  { aid: 'zipper', text: { de: 'Den Reißverschluss greifen', en: 'Pinching a zipper' } },
  { aid: 'cards', text: { de: 'Spielkarten in der Hand halten', en: 'Holding playing cards' } },
  { aid: 'opener', text: { de: 'Eine Flasche mit Schraubdeckel öffnen', en: 'Opening a screw cap bottle' } },
  { aid: 'bag', text: { de: 'Schwere Tüten tragen, Henkel schneiden ein', en: 'Carrying bags with handles that cut in' } },
  { aid: 'ticket', text: { de: 'Die Karte aus dem Automaten oder Geldbeutel ziehen', en: 'Pulling a card from a machine or wallet' } },
  { aid: 'tube', text: { de: 'Zahnpasta oder Creme aus der Tube drücken', en: 'Squeezing toothpaste or cream' } },
  { aid: 'ringpull', text: { de: 'Die Lasche an der Dose anheben', en: 'Lifting the pull tab on a can' } },
  { aid: 'usb', text: { de: 'Das Ladekabel abziehen', en: 'Pulling out a charging cable' } },
  { aid: 'straw', text: { de: 'Trinken, der Strohhalm rutscht weg', en: 'Drinking, the straw keeps moving' } },
  { aid: 'jar', text: { de: 'Ein Glas mit Schraubdeckel öffnen', en: 'Opening a jar' } },
  { aid: 'pill', text: { de: 'Tabletten aus dem Blister drücken', en: 'Pushing tablets out of a blister pack' } },
  { aid: 'knob', text: { de: 'Einen Drehknopf drehen', en: 'Turning a knob' } },
];
