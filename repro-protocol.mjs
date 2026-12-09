// The same at the protocol level, deterministically: Browser.newPage for a context, then Browser.removeBrowserContext for it
// at once. Uses Playwright internals (the server-side Firefox connection) only to send the two Juggler commands.
import { firefox } from 'playwright';

const settle = (promise) => Promise.race([
  promise.then(() => 'ok', (e) => 'error: ' + e.message.split('\n')[0]),
  new Promise((resolve) => setTimeout(() => resolve('hung'), 10_000)),
]);

const browser = await firefox.launch();
const connection = browser._connection;
const juggler = connection.toImpl(browser)._connection.rootSession;
await browser.newPage(); // the browser's first page
const context = await browser.newContext();
const browserContextId = connection.toImpl(context)._browserContextId;
const [newPage, removeBrowserContext] = await Promise.all([
  settle(juggler.send('Browser.newPage', { browserContextId })),
  settle(juggler.send('Browser.removeBrowserContext', { browserContextId })),
]);
console.log(JSON.stringify({ newPage, removeBrowserContext }));
await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 5000))]);
process.exit(newPage === 'hung' ? 1 : 0);
