# Portfolio

Source of Danilo's portfolio site, served with GitHub Pages at [www.dancardoso.co.uk](https://www.dancardoso.co.uk).

Plain HTML, CSS and JavaScript, with no packages to install. To see it, run `python3 -m http.server` in this folder.

## Editing the content

Edit in [Pages CMS](https://app.pagescms.org), signed in with GitHub, or change the files in `content/` directly. Do not edit `index.html`: it is built from these files.

- `content/projects/`: one file for each project. The file name is its address, such as `/#signing-together`.
- `content/site.json`: the opening sentence, About and Contact.
- `.pages.yml`: the forms in Pages CMS.
- `build/template.html`: the rest of the page. `build/build.py` fills it in. To build by hand, run `python3 build/build.py`.
- `.github/workflows/build-page.yml`: builds `index.html` after each change to the content, saves it to the same branch, and publishes it when that branch is `main`. If a field is wrong, the build stops, the page keeps its last version, and the message is in the Actions tab.

## Files

- `styles.css`: colours and type from the Figma file. The type scale is a set of variables at the top.
- `wall.js`: the pixels. A wall of square tiles spells the name over the face, turns into the colour of each project, and clears at About. The "Words on the giant tiles" field sets what it spells. With reduced motion each change happens in one step.
- `cases.js`: opens each case study as a full-screen modal, built tile by tile in the colour of the case. Every case has its own address, such as `/#signing-together`.
- `nav.js`: moves the square in the menu to the section on screen.
- `assets/`: portrait, favicon and self-hosted fonts (SIL Open Font License).

## Design system

The variables at the top of `styles.css` hold every rule:

- **Space:** the pixel is the unit. Gaps, padding and heights come from one scale (4, 8, 16, 24, 32, 48, 64, 96).
- **Colour:** orange is only for actions. Yellow, teal, blue and lilac each mark one case study, on its full-screen scene and its modal. The portrait tiles mix all of them.
- **Depth:** in each project scene, titles, screens and background pixels scroll at different speeds and settle when the scene is in place. The speeds belong to the position, not to the picture, so any image can be swapped. Background pixels stay behind the content. It is CSS only (scroll-driven animations): browsers without support and people who reduce motion get the still layout.
- **About to contact:** About stays still, then the black contact screen covers it with a pixel edge. If scrolling stops between the two, `nav.js` finishes the move in the direction of travel (not for people who reduce motion).
- **Type:** six sizes that grow smoothly with the screen: small (14px, labels only), body (16 to 18px), title (18 to 24px), section (22 to 36px), display (28 to 52px) and poster (46 to 144px). Weights are 400 for text, 600 for headings and 800 for poster titles only. JetBrains Mono is for titles, labels, buttons and navigation; full sentences use Roboto.
- **Motion:** three durations (120, 240 and 600ms) and one curve. All of it is off with reduced motion.
- **States:** hover, press and focus look the same on buttons and menu links.
