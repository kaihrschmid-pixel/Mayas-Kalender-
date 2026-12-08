// Renders the app icons (PWA + Android launcher) from the SVGs. Run: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const BG = '#2F7CF6';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  async function shot(svg, size, out, bg = 'transparent', round = false) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<body style="margin:0;background:transparent"><div style="width:${size}px;height:${size}px;background:${bg};${round ? 'border-radius:50%;' : ''}overflow:hidden">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</div></body>`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await p.screenshot({ path: out, omitBackground: true });
  }
  const full = fs.readFileSync(path.join(root, 'www/icon.svg'), 'utf8');
  const fg = fs.readFileSync(path.join(__dirname, 'icon-fg.svg'), 'utf8');
  const square = full.replace('rx="24"', 'rx="0"');
  await shot(full, 192, path.join(root, 'www/icon-192.png'));
  await shot(full, 512, path.join(root, 'www/icon-512.png'));
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, f] of Object.entries(dens)) {
    const dir = path.join(root, 'android-res', 'mipmap-' + d);
    await shot(full, 48 * f, path.join(dir, 'ic_launcher.png'));
    await shot(square, 48 * f, path.join(dir, 'ic_launcher_round.png'), 'transparent', true);
    await shot(fg, 108 * f, path.join(dir, 'ic_launcher_foreground.png'));
  }
  fs.mkdirSync(path.join(root, 'android-res/values'), { recursive: true });
  fs.writeFileSync(path.join(root, 'android-res/values/ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BG}</color>\n</resources>\n`);
  await b.close();
})();
