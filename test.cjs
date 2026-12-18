const fs = require('node:fs');
const {
  join,
  dirname
} = require('node:path');
const {
  chromium
} = require('playwright');
const assert = require('node:assert/strict');
const {
  pathToFileURL
} = require('node:url');
async function test() {
  const dir = fs.mkdtempSync(join(require('node:os').tmpdir(), 'ui-test-'));
  function write(name, text) {
    const p = join(dir, name);
    fs.mkdirSync(dirname(p), {
      recursive: true
    });
    fs.writeFileSync(p, text);
    return p;
  }
  const browser = await chromium.launch({
    executablePath: chromium.executablePath(),
    args: ['--disable-background-networking']
  });
  let child;
  try {
    child = require('node:child_process').spawn(process.env.TEST_EXE || process.execPath, process.env.TEST_EXE ? ['--quiet'] : ['server.mjs','--quiet'], {
      cwd: process.env.TEST_EXE ? dir : __dirname,
      env: { SystemRoot: process.env.SystemRoot, LOCALAPPDATA: process.env.LOCALAPPDATA,
        ProgramFiles: process.env.ProgramFiles, TEMP: dir, TMP: dir,
        PATH: process.env.SystemRoot + '\\System32' },
      stdio: ['ignore', 'pipe', 'inherit']
    });
    const [text] = await require('node:events').once(child.stdout, 'data');
    const url = text.toString().split(' ')[1].split('\n')[0];
    assert.equal((await fetch(url + 'run', {
      method: 'POST'
    })).status, 403);
    const page = await browser.newPage({
      viewport: {
        width: 1140,
        height: 850
      }
    });
    page.setDefaultTimeout(50000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    assert.equal(await (await fetch(url+'license')).text(),fs.readFileSync(join(__dirname,'LICENSE'),'utf8'));
    const licence = await fetch(url+'licences');
    assert.equal(await licence.text(),fs.readFileSync(join(__dirname,'RUNTIME-LICENSE.txt'),'utf8'));
    if (process.argv[2]) await page.screenshot({
      path: process.argv[2],
      fullPage: true
    });
    const choose = (id, path) => page.setInputFiles('#' + id, path);
    const result = () => page.innerText('#result');
    async function run() {
      await page.click('#run');
      await page.waitForFunction(() => !document.querySelector('#run').disabled);
      assert.equal(await page.innerText('#status'), 'Done');
    }
    async function download() {
      const event = page.waitForEvent('download');
      await page.locator('#result a').first().click();
      return fs.readFileSync(await (await event).path());
    }
    if (process.env.LIVE_TEST === '1') {
      await run();
      assert.match(await result(), /Helper connected/);
      assert.doesNotMatch(await result(), /\.rbxl|[a-f0-9]{8}-[a-f0-9]{4}-/i);
    } else {
      await page.route('**/run', route => route.fulfill({
        json: {
          protocol: 'test',
          tools: ['list_roblox_studios'],
          sessions: 'Open Studio sessions: 1'
        }
      }));
      await run();
      assert.match(await result(), /Helper connected/);
    }
    await page.setViewportSize({
      width: 380,
      height: 800
    });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    const stopped = require('node:events').once(child, 'exit');
    await page.click('#quit');
    await page.getByText('Closed. You can close this tab now.').waitFor();
    assert.equal((await stopped)[0],0);
    console.log('Passed');
  } finally {
    child?.kill();
    await browser.close();
    fs.rmSync(dir, {
      recursive: true,
      force: true
    });
  }
}
test().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
