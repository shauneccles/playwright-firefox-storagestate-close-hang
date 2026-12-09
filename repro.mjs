// browserContext.storageState() with browserContext.close() running beside it never settles on Firefox.
// storageState() opens a page to read each visited origin's localStorage; when the context is removed while that page is
// still opening, the page is never created and Browser.newPage never answers.
import http from 'node:http';
import { firefox } from 'playwright';

const DELAYS_MS = [0, 10, 30, 60, 100, 200, 300];
const ROUNDS = 3;
const HUNG_AFTER_MS = 10_000;

const settle = (promise) => Promise.race([
  promise.then(() => 'ok', (e) => 'error: ' + e.message.split('\n')[0]),
  new Promise((resolve) => setTimeout(() => resolve('hung'), HUNG_AFTER_MS)),
]);

const server = http.createServer((_req, res) => { res.setHeader('content-type', 'text/html'); res.end('<p>hello</p>'); });
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/`;

let hung = 0;
for (let round = 1; round <= ROUNDS; round++) {
  for (const delay of DELAYS_MS) {
    const browser = await firefox.launch();
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(url);
    await page.evaluate(() => localStorage.setItem('key', 'value')); // gives storageState() an origin to visit
    await page.close();

    const saving = settle(context.storageState()); // its handlers attach now, so an early rejection is recorded
    await new Promise((resolve) => setTimeout(resolve, delay));
    const close = await settle(context.close());
    const storageState = await saving;
    if (storageState === 'hung') hung++;
    console.log(JSON.stringify({ round, delayMs: delay, close, storageState }));
    await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 5000))]);
  }
}
server.close();
console.log(hung ? `storageState() never settled in ${hung} of ${ROUNDS * DELAYS_MS.length} runs` : 'every storageState() settled');
process.exit(hung ? 1 : 0);
