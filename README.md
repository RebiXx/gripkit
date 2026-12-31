# GripKit

**Printable grip aids that fit your hand's needs and your object. No CAD needed.**
*Griffhilfen zum Selberdrucken: messen, herunterladen, drucken.*

For people who find small things hard to hold or turn, for example with arthritis, tremor or after a stroke, and for those who help them.

> **Status:** version 2.0.1, feature complete for a first release. Geometry is checked by automated tests. **Nothing has been printed or tested with users yet.** [Feedback is what this project needs most.](#feedback)

**[▶ Try it in your browser](https://rebixx.github.io/gripkit/)**

![Key turner in GripKit](docs/key.png)

## Made to be easy

- **Start from the problem:** pick what is difficult and get the matching aid.
- **Large text** and **high contrast** switches.
- **Works offline** after the first visit and can be installed on a phone.
- **Measure with a photo**, with a magnifier for exact points.

## Aids

| Aid | What it does | You measure |
| --- | --- | --- |
| Key turner / Schlüsseldreher | Longer lever for turning a key (needs an M4 screw and nut) | key head, hole position |
| Pen grip / Stiftverdickung | Thick triangular grip | pen diameter |
| Built-up handle / Dicker Griff | Thick handle for cutlery, toothbrush, comb | end of the item |
| Zipper pull / Reißverschluss-Anhänger | Big finger loop (needs a cord or key ring) | finger size |
| Card holder / Spielkartenhalter | Holds playing cards in up to three rows | length, slot width |
| Bottle opener / Flaschenöffner | Toothed lever for screw caps | cap diameter and height |
| Bag carrier / Taschenträger | Wide grip for bag handles (load untested) | hand width |
| Card grip / Kartengriff | Handle for a bank or travel card | card width |
| Tube squeezer / Tubenquetscher | Winding key that rolls up a tube | flat end of the tube |
| Ring pull opener / Laschenöffner | Flat lever that lifts the tab on a can (strength untested) | nothing, choose the size |
| Plug grip / Steckergriff | Two finger loops to pull a USB or charger plug (needs an M3×16 screw, low voltage only) | plug housing |
| Straw holder / Strohhalmhalter | Holds a straw on the rim of a cup | straw, cup rim |

**No caliper?** Photograph the object next to a bank-card-sized card and tap four points. The photo never leaves your device. Accuracy has not been tested on real photos yet.

Your measurements are saved in your browser, and **Copy link** shares them, for example to send a fitted design to someone with a printer.

The interface is available in German and English. Everything runs in your browser.

## Run it

Requires Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

`npm test` checks every aid at its smallest and largest measurements: one printable solid, flat on the bed, and the measured object fits. `npm run build` creates a static site in `dist/`. `npm run e2e` (after a build) tests it in Microsoft Edge.

## Printing

- Suggested starting point: PLA or PETG, 0.2 mm layers, 3 or more walls. These settings are not yet tested.
- Print orientation is already set in the STL. No supports should be needed; check the slicer preview.
- Print the small test piece first (**Test the fit first**). If it is too tight or loose, change the clearance or measurements.

## Safety

Not a medical device. Not for hot, sharp or safety-critical use. 3D prints have gaps that are hard to clean, so be careful with anything that goes near food or the mouth, and replace worn or cracked parts. If in doubt, ask an occupational therapist.

## Related work

[Makers Making Change](https://www.makersmakingchange.com/) offers a library of open assistive device designs. GripKit focuses on adjusting a few simple aids to your own measurements in the browser.

## New in 3.0

- Three more aids, 15 in total: jar opener, pill pusher and knob turner. None of them has been printed or tried yet.
- **Set up your printer:** print one test piece, pick the hole the pin fits, and that clearance is used for every aid.
- **My parts** saves measurements under a name, only in your browser.
- Download as STL or 3MF.

## Feedback

Use **Send a print report** in the app, or open an issue, and tell us: which aid, your printer and material, did it fit, did it help, what should change. Please do not include health details you do not want to be public.

## Contributing

New aids go in `src/aids.ts`: parameters, a `build` function and, where something is inserted, an `item` function. Tests pick them up automatically. Only contribute original geometry.

## License

[MIT](LICENSE). Built with [manifold](https://github.com/elalish/manifold) (Apache-2.0) and [three.js](https://threejs.org/) (MIT). Developed with AI assistance.
