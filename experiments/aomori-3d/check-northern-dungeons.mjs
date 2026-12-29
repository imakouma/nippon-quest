// node experiments/aomori-3d/check-northern-dungeons.mjs [walk URL] [output] [pc|iphone|android|all] [area,...|secret]
// Defaults to the 47 regular dungeons. Use secret for all 47 hidden stages or e.g. aomori-secret,hokkaido-secret.
import { chromium, webkit, devices, expect } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dungeons from './content/dungeons.json' with { type: 'json' };
import labels from './content/ja.json' with { type: 'json' };
import messages from '../../content/i18n/ja.json' with { type: 'json' };

const [
  ,
  ,
  base = 'http://127.0.0.1:4174/experiments/aomori-3d/index.html',
  requestedOutput,
  only = 'all',
  area,
] = process.argv;
const profiles = {
  pc: [chromium, { viewport: { width: 1280, height: 720 } }],
  iphone: [webkit, devices['iPhone 13']],
  android: [chromium, devices['Pixel 5']],
};
export function readData(path) {
  return JSON.parse(readFileSync(new URL('../../' + path + '.json', import.meta.url), 'utf8'));
}

export function mapObjects(key) {
  const map = readData('maps/' + key);
  return map.layers
    .find((layer) => layer.name === 'objects')
    .objects.map((obj) => ({
      name: obj.name,
      type: obj.type,
      x: obj.x / map.tilewidth,
      z: obj.y / map.tileheight,
      props: Object.fromEntries((obj.properties ?? []).map((p) => [p.name, p.value])),
    }));
}

function locations(key) {
  const objects = mapObjects(key);
  return (name) => {
    const obj = objects.find((o) => o.name === name);
    if (!obj) throw new Error(key + ': missing ' + name);
    return obj;
  };
}

async function walkPage(page, profile, name, id, output) {
  const errors = [];
  page.on('pageerror', (e) => {
    console.error(id, e.message, e.stack?.slice(0, 360));
    errors.push(e.message);
  });
  await page.addInitScript(() => {
    window.addEventListener('webglcontextlost', () => console.error('WebGL context lost'), true);
  });
  page.on('console', (e) => {
    if (e.type() === 'error' || /WebGL/i.test(e.text())) console.log(id, e.type(), e.text().slice(0, 260));
    if (e.type() === 'error') errors.push(e.text().slice(0, 180));
  });
  const press = (el, position) => (profile.hasTouch ? el.tap({ position }) : el.click({ position }));
  // A visible action button does not prove that the GPU drew the room.
  // Sample the actual screenshot, excluding the HUD and any letterboxing.
  async function capture(state) {
    const path = output + '/' + name + '-' + id + '-' + state + '.png';
    await expect
      .poll(
        async () => {
          const png = await page.screenshot({ path, scale: 'css' });
          return page.evaluate(
            async (url) => {
              const image = new Image();
              image.src = url;
              await image.decode();
              const c = document.createElement('canvas');
              c.width = c.height = 16;
              const context = c.getContext('2d');
              context.drawImage(
                image,
                image.width * 0.35,
                image.height * 0.35,
                image.width * 0.3,
                image.height * 0.3,
                0,
                0,
                16,
                16,
              );
              const pixels = context.getImageData(0, 0, 16, 16);
              return new Set(new Uint32Array(pixels.data.buffer)).size;
            },
            'data:image/png;base64,' + png.toString('base64'),
          );
        },
        { message: id + ' ' + state + ' must show the scene', timeout: 30000 },
      )
      .toBeGreaterThan(16);
  }
  const canvas = page.locator('canvas#field');
  return { page, profile, name, id, output, base, press, capture, canvas, errors };
}

async function check({ page, profile, name, id, output, base, press, capture, canvas }) {
  const secret = id.endsWith('-secret');
  const region = secret ? id.slice(0, -7) : id;
  const returnSpawn = secret ? 'from_secret' : 'from_dungeon';
  const at = ({ x, z }) =>
    expect(canvas).toHaveAttribute('data-player-tile', x + ',' + z, { timeout: 45000 });
  const dungeon = locations(secret ? id : id + '-dungeon');
  const spawn = dungeon('from_field');
  const exit = dungeon('to_field');
  const field = locations(region + '-field')(returnSpawn);
  const treasureId = 'chest_' + region + (secret ? '_secret_treasure' : '_treasure');
  const treasure = dungeon(treasureId);
  const walk = '?dungeon=' + id;
  const outside = async () => {
    await at(field);
    await expect(canvas).toHaveAttribute('data-region', region);
    expect(new URL(page.url()).searchParams.get('spawn')).toBe(returnSpawn);
  };

  await page.goto(new URL(walk + '&spot=treasure', base).href, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  await expect(canvas).toHaveAttribute('data-dungeon', id, { timeout: 45000 });
  const title = secret ? readData('content/prefectures/' + region).secret.name : dungeons[id].name;
  await expect(page).toHaveTitle(title.replace(/\[[^\]]+\]/g, ''));
  await expect(canvas).toHaveAttribute('data-view', '0');
  const action = page.locator('.apple-action');
  await expect(action).toHaveAttribute('data-chest', treasureId);
  await expect(action).toHaveText(labels.openChest);
  const [x, z] = (await canvas.getAttribute('data-player-tile')).split(',').map(Number);
  expect(Math.abs(x - treasure.x) + Math.abs(z - treasure.z)).toBe(1);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const caption = await page.locator('.apple-caption').boundingBox();
  const leave = await page.locator('.apple-leave').boundingBox();
  expect(caption.x + caption.width + 6).toBeLessThanOrEqual(leave.x);
  await capture('treasure');
  await press(action);
  const message = page.locator('.apple-message');
  const loot = messages.field.chestOpen
    .replace('{item}', treasure.props.itemName)
    .replace('{n}', treasure.props.count);
  await expect(message).toContainText(loot.replaceAll('[', '').replaceAll(']', ''));
  await expect(canvas).toHaveAttribute('data-opened', '1');
  if (profile.hasTouch) {
    const { width, height } = profile.viewport;
    await page.setViewportSize({ width: height, height: width });
    await expect(message).toBeInViewport({ ratio: 0.98 });
  }
  await capture('open');
  await press(message);
  await press(action);
  await expect(message).toContainText(messages.field.chestEmpty);
  await expect(canvas).toHaveAttribute('data-opened', '1');
  await press(message);
  await page.keyboard.press('KeyE');
  await expect(canvas).toHaveAttribute('data-view', '1');
  await capture('turned');
  await press(page.locator('.apple-leave'));
  await outside();
  await press(page.locator('.nq-context-action:visible'));
  await press(page.locator('a[href="' + walk + '"]'));
  await at(spawn);
  await expect(canvas).toHaveAttribute('data-dungeon', id);
  await expect(canvas).toHaveAttribute('data-opened', '0');
  await capture('entrance');
  const stick = page.locator('.nq-virtual-stick');
  for (let z = spawn.z + 1; z <= exit.z; z++) {
    const box = await stick.boundingBox();
    await press(stick, { x: box.width / 2, y: box.height * 0.81 });
    if (z < exit.z) await at({ x: spawn.x, z });
  }
  await outside();
  await press(page.locator('.nq-mini'));
  const link = page.locator('.trial-panel a[href="' + walk + '"]');
  await expect(link).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await expect(link).toBeInViewport({ ratio: 0.98 });
  const clipped = await page
    .locator('.trial-panel .nq-opt')
    .evaluateAll((links) =>
      links.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
    );
  expect(clipped, id + ' map labels must fit their buttons').toEqual([]);
  await page.screenshot({ path: output + '/' + name + '-' + id + '-map.png', scale: 'css' });
  await press(link);
  await at(spawn);
  await expect(canvas).toHaveAttribute('data-dungeon', id);
  return 'treasure, empty chest, rotate, exit, re-entry, walk to exit, map link';
}

// Share the touch profiles, WebGL screenshot check and error handling with island visits.
export async function runWalkChecks(folder, selected, check) {
  if (only !== 'all' && !Object.hasOwn(profiles, only)) throw new Error('Unknown profile: ' + only);
  const output = requestedOutput ?? '.cache/' + folder;
  mkdirSync(output, { recursive: true });
  for (const [name, [engine, profile]] of Object.entries(profiles)) {
    if (only !== 'all' && only !== name) continue;
    const browser = await engine.launch(
      engine === chromium && process.platform === 'darwin'
        ? { channel: 'chrome', args: ['--enable-gpu', '--use-angle=metal'] }
        : {},
    );
    try {
      for (const id of selected) {
        const page = await browser.newPage({ ...profile, serviceWorkers: 'block', reducedMotion: 'reduce' });
        try {
          const visit = await walkPage(page, profile, name, id, output);
          const result = await check(visit);
          expect(visit.errors).toEqual([]);
          console.log(name, id, 'PASS:', result);
        } finally {
          await page.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const areas = Object.keys(dungeons);
  const secrets = areas.map((id) => id + '-secret');
  const selected = area === 'secret' ? secrets : area ? area.split(',') : areas;
  for (const id of selected)
    if (!areas.includes(id) && !secrets.includes(id)) throw new Error('Unknown dungeon: ' + id);
  await runWalkChecks('northern-dungeons', selected, check);
}
