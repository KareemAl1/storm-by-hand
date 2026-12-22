import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--allow-file-access-from-files'] });
await Promise.all(process.argv.slice(2).map(async n => { const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(`file:///C:/dev/storm-by-hand/concepts/src/${n}.html`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  await p.screenshot({ path: `../frames/${n}.png` }); }));
await b.close();
