// Render the existing SVG brand as a Windows icon without external image services.
import { chromium } from '../chef-control-front/node_modules/@playwright/test/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const svg = await readFile(new URL('../chef-control-front/public/favicon.svg', import.meta.url), 'utf8');
await mkdir(new URL('../build/', import.meta.url), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const png = await page.evaluate(async svg => {
    const image = new Image(); image.src = `data:image/svg+xml;base64,${btoa(svg)}`;
    await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    canvas.getContext('2d').drawImage(image, 0, 0, 256, 256);
    return canvas.toDataURL('image/png').split(',')[1];
  }, svg);
  await writeFile(new URL('../build/chefcontrol.png', import.meta.url), Buffer.from(png, 'base64'));
} finally { await browser.close(); }
