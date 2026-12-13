# photobooth 📸

A girly-pop mall photobooth in your browser. Press **start**, strike 4 poses, and a vintage photo strip prints out for you to decorate and download.

Plain HTML, CSS and JavaScript. No build step, no backend, no libraries.

![the booth](docs/home.png)

## Run it

**On a laptop:** download the folder and open `index.html` in Chrome or Edge. Allow the camera when asked.

If your browser won't give a local file the camera, serve the folder instead:

```bash
npx serve .
# or
python -m http.server 8000
```

**On a phone:** cameras only work over `https`, so host it. On GitHub: **Settings → Pages → Deploy from a branch → main / root**, then open the link it gives you. Use Safari or Chrome, not the browser inside Instagram.

## What's inside

- 3-2-1 countdown, flash and shutter sound (made with the Web Audio API)
- A strip that prints out of the slot
- Frames: red carpet, disco, classic b&w, soft film, sakura, christmas
- Stickers you can drag, resize, turn and remove
- Download as PNG, or retake
- Screen recording modes: **16:9** (press `R`) and **9:16** for reels (press `V`). `Esc` exits.

## Privacy

**Your photos never leave your device.** The camera feed and the four shots live only in your browser's memory. Nothing is uploaded or stored: there is no server, analytics or cookies, and the page's Content Security Policy blocks it from making network requests of its own. The camera switches off after the fourth shot. Closing the tab throws the photos away unless you downloaded them.

## Your own stickers and frames

Create `my-stickers/pack.js` (ignored by git, so it stays on your computer):

```js
window.MY_PACK = {
  stickers: [{ name: "cat", src: "data:image/png;base64,..." }],
  frames: [{
    name: "my frame", src: "data:image/png;base64,...",
    w: 600, h: 1600,                      // size of the image
    windows: [[120, 80, 360, 340], /* … 4 in total: x, y, width, height */],
  }],
};
```

Use data URLs: a page opened from a file can't save a PNG that contains images loaded from separate files. Only add art you made or have permission to use.

## Files

| file | what it does |
| --- | --- |
| `index.html`, `style.css` | the booth and screens |
| `js/app.js` | camera, countdown, printing, stickers, download |
| `js/art.js` | stickers, film looks and frames, all drawn in canvas |
| `js/sound.js` | beeps, shutter and printer |

## Licence

[MIT](LICENSE). Fonts (Shrikhand, Fredoka, Gaegu, Tilt Neon) are under the [SIL Open Font License](fonts/OFL.txt).

made by [@nikkilogsoff](https://instagram.com/nikkilogsoff) ♡
