# Portfolio

Source of Danilo's portfolio site, served with GitHub Pages at [www.dancardoso.co.uk](https://www.dancardoso.co.uk).

Plain HTML, CSS and JavaScript. There is no build step: open `index.html`, or run `python3 -m http.server` in this folder.

- `index.html`: the page. Search for "Placeholder", "Draft text", "goes here" and "to be added" to find text that still needs replacing.
- `styles.css`: colours and type from the Figma file. The type scale is a set of variables at the top.
- `tiles.js`: changes the tiles over the portrait on scroll and clears the face at About. With reduced motion, the tiles stay still and change once, at About.
- `cases.js`: opens each case study as a modal. Every case has its own address, such as `/#signing-together`.
- `nav.js`: moves the square in the menu to the section on screen.
- `assets/`: portrait, favicon and self-hosted fonts (SIL Open Font License).

## Design system

The variables at the top of `styles.css` hold every rule:

- **Space:** the pixel is the unit. A portrait tile is 64px, and gaps, padding and heights are parts of it (4, 8, 16, 24, 32, 48, 64, 96).
- **Colour:** orange is only for actions. Yellow, teal and blue each mark one case study, on its card and its modal. The portrait tiles mix all of them.
- **Type:** five sizes, two weights.
- **Motion:** three durations (120, 240 and 600ms) and one curve. All of it is off with reduced motion.
- **States:** hover, press and focus look the same on buttons, menu links and cards.
