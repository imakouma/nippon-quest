// node experiments/aomori-3d/check-island-treasures.mjs [walk URL] [output] [pc|iphone|android|all] [tokyo-enclave,...]
import { expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { mapObjects, readData, runWalkChecks } from './check-northern-dungeons.mjs';
import messages from '../../content/i18n/ja.json' with { type: 'json' };
import labels from './content/ja.json' with { type: 'json' };

const islands = readdirSync(new URL('../../maps/', import.meta.url))
  .filter((file) => file.endsWith('-enclave.json'))
  .map((file) => file.slice(0, -5));
const treasures = (objects) => objects.filter((o) => o.type === 'chest' || o.type === 'specialty');
expect(islands).toHaveLength(8);
const boxes = islands.flatMap((id) => treasures(mapObjects(id)));
expect(boxes.filter((o) => o.type === 'chest')).toHaveLength(8);
expect(boxes.filter((o) => o.type === 'specialty')).toHaveLength(6);
const selected = process.argv[5]?.split(',') ?? islands;
for (const id of selected) if (!islands.includes(id)) throw new Error('Unknown island: ' + id);

async function check({ page, profile, name, id, output, base, press, capture, canvas }) {
  const objects = mapObjects(id);
  const region = id.replace(/-enclave$/, '');
  const action = page.locator('.nq-context-action:visible');
  const panel = page.locator('.trial-panel');
  const close = panel.locator('.nq-back');
  const timeout = 45000;
  async function visit(params) {
    const query = new URLSearchParams({ region: id, ...params });
    await page.goto(new URL('?' + query, base).href, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await expect(canvas).toHaveAttribute('data-region', id, { timeout });
    await expect(canvas).toHaveAttribute('data-player-tile', /^\d+,\d+$/, { timeout });
    await expect(canvas).toHaveAttribute('data-opened', '0');
  }
  function at(regionId, point) {
    return Promise.all([
      expect(canvas).toHaveAttribute('data-region', regionId, { timeout }),
      expect(canvas).toHaveAttribute('data-player-tile', point.x + ',' + point.z, { timeout }),
    ]);
  }

  const chests = treasures(objects);
  expect(chests.filter((o) => o.type === 'chest')).toHaveLength(1);
  for (const chest of chests) {
    const spot = chest.type === 'chest' ? 'treasure' : chest.name;
    const { itemId, motifId, count = 1 } = chest.props;
    // The game displays inventory names, including the aliases for Sado and Ishigaki.
    const item = readData('content/items/' + (itemId ?? region + '-' + motifId)).name;
    await visit({ spot });
    const [x, z] = (await canvas.getAttribute('data-player-tile')).split(',').map(Number);
    // The only free cardinal tile beside Ishigaki's chest is the ferry boarding point.
    if (chest.name === 'chest_okinawa-enclave') expect([x, z]).toEqual([83, 5]);
    else expect(Math.abs(x - chest.x) + Math.abs(z - chest.z), chest.name).toBe(1);
    await expect(action).toHaveAccessibleName(labels.openChest);
    await expect(action).toBeInViewport({ ratio: 0.98 });
    if (profile.hasTouch) {
      const stick = await page.locator('.nq-virtual-stick').boundingBox();
      const open = await action.boundingBox();
      expect(stick.x + stick.width).toBeLessThan(open.x);
      const field = await canvas.boundingBox();
      expect(open.y).toBeGreaterThan(field.y + field.height / 2);
      expect(open.y + open.height).toBeLessThanOrEqual(field.y + field.height);
    }
    await capture(spot);
    await press(action);
    await expect(canvas).toHaveAttribute('data-opened', '1');
    const loot = messages.field.chestOpen.replace('{item}', item).replace('{n}', String(count));
    await expect(panel).toContainText(loot.replaceAll('[', '').replaceAll(']', ''));
    await expect(close).toBeInViewport({ ratio: 0.98 });
    expect(await panel.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    await page.screenshot({
      path: output + '/' + name + '-' + id + '-' + spot + '-reward.png',
      scale: 'css',
    });
    await press(close);
    await expect(panel).toBeHidden();
    await expect(action).toHaveAccessibleName(labels.inspect);
    await capture(spot + '-open');
    await press(action);
    await expect(panel).toContainText(messages.field.chestEmpty);
    await expect(canvas).toHaveAttribute('data-opened', '1');
    await press(close);
  }

  if (profile.hasTouch) {
    const { width, height } = profile.viewport;
    await page.setViewportSize({ width: height, height: width });
  }
  const arrival = objects.find((o) => o.name === 'from_field');
  const dock = objects.find((o) => o.name === 'to_field');
  const { targetMap, targetSpawn } = dock.props;
  expect(targetMap).toBe(region + '-field');
  const mainland = mapObjects(targetMap);
  const port = mainland.find((o) => o.name === targetSpawn);
  const outbound = mainland.find((o) => o.type === 'transition' && o.props.targetMap === id);
  expect(outbound.props.targetSpawn).toBe(arrival.name);
  const ship = panel.locator('a.trial-crossing');
  async function sail(destination, point) {
    await press(action);
    await expect(ship).toHaveAttribute('href', '?region=' + destination + '&spawn=' + point.name);
    await expect(ship).toBeInViewport({ ratio: 0.98 });
    await press(ship);
    await at(destination, point);
    expect(new URL(page.url()).searchParams.get('spawn')).toBe(point.name);
  }
  await visit({ spawn: arrival.name });
  await at(id, arrival);
  await capture('pier');
  await sail(region, port);
  await capture('mainland');
  await sail(id, arrival);
  await expect(canvas).toHaveAttribute('data-opened', '0');
  return chests.length + ' chest(s), empty after opening, return ferry and re-entry';
}

await runWalkChecks('island-treasures', selected, check);
