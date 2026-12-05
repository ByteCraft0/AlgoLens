import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { slidingWindows } from '../src/algorithms/slidingWindow/catalogue.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const base = 'http://127.0.0.1:' + server.httpServer.address().port + '/#/workspace/';
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE, headless: true });
  const page = await browser.newPage({ permissions: ['clipboard-read', 'clipboard-write'], reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  for (const [index, entry] of slidingWindows.entries()) {
    await page.goto(base + 'sliding-window/' + entry.id);
    await page.reload();
    await page.getByRole('heading', { name: entry.name, exact: true }).waitFor();
    await page.getByLabel('Next step', { exact: true }).click();
    await page.getByLabel('Previous step', { exact: true }).click();
    await page.getByLabel('Start playback').click();
    await page.getByLabel('Pause playback').click();
    await page.getByLabel('Visualization Step Timeline').press('End');
    await page.getByLabel('Input preset').selectOption('1');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await page.getByLabel('Next step', { exact: true }).click();
    for (const name of ['C', 'C++', 'Python', 'Java', 'JavaScript']) {
      await page.getByRole('button', { name, exact: true }).click();
      await page.getByText(/^Active Line: [1-9]\d*$/).waitFor();
    }
    if (index === 0) {
      await page.getByLabel('Copy code', { exact: true }).click();
      assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes(entry.symbol));
      const download = page.waitForEvent('download');
      await page.getByLabel('Download source file').click();
      assert.ok((await download).suggestedFilename().endsWith('.js'));
      await page.getByLabel('K', { exact: true }).fill('0');
      await page.getByRole('button', { name: 'Run', exact: true }).click();
      await page.getByText('Invalid k.', { exact: true }).waitFor();
      await page.getByLabel('Switch to light mode').click();
    }
    if (index === 7) await page.setViewportSize({ width: 390, height: 844 });
    console.log('Verified workspace', entry.id);
  }
  await page.goto(base + 'sliding-window/explorer');
  await page.getByLabel('Search algorithms').fill('anagram');
  await page.getByLabel('Input category').selectOption('string');
  await page.getByRole('link', { name: /Find All Anagrams/ }).waitFor();
  await page.getByLabel('Technique', { exact: true }).selectOption('Pattern matching');
  await page.goto(base + 'sliding-window/compare');
  await page.getByRole('button', { name: 'Add algorithm' }).click();
  await page.getByLabel('Next step', { exact: true }).click();
  await page.getByLabel('Laboratory mode', { exact: true }).selectOption('cohort');
  for (const route of ['sorting/bubble-sort', 'searching/linear-search', 'two-pointers/reverse-array']) {
    await page.goto(base + route);
    await page.getByLabel('Next step', { exact: true }).waitFor();
  }
  assert.deepEqual(errors, []);
  console.log('Verified explorer, technique laboratory, regression routes and browser errors');
} finally {
  await browser?.close();
  await server.close();
}
