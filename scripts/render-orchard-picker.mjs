// Run with the port of a local Vite development server. Use the game's WebGL assets
// directly so the chooser needs no extra runtime WebGL contexts on a phone.
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const port = Number(process.argv[2]);
if (!Number.isInteger(port) || port < 4175 || port > 65535) throw Error('Pass the Vite development port');
const region = process.argv[3]?.slice(2);
if (region && region !== 'east' && region !== 'west' && region !== 'regalia')
  throw Error('Use --east, --west or --regalia');
if (region && region !== 'regalia')
  await mkdir(new URL('../src/ui/orchardBattle/' + region + '/', import.meta.url), { recursive: true });
// The software renderer is especially slow for hundreds of shadow passes on macOS.
const browser = await chromium.launch(
  process.platform === 'darwin'
    ? { channel: 'chromium', args: ['--enable-gpu', '--use-angle=metal'] }
    : { args: ['--enable-unsafe-swiftshader'] },
);
try {
  const page = await browser.newPage();
  await page.route('**/picker-render', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
  );
  await page.goto('http://127.0.0.1:' + port + '/picker-render');
  const sheets = await page.evaluate(async (region) => {
    const { aomoriModel, aomoriOpponents } = await import('/src/rendering/orchardBattle/aomoriCast.ts');
    const { renderer } = await import('/src/rendering/orchardBattle/renderer.ts');
    const { grounds } = await import('/src/rendering/orchardBattle/grounds.ts');
    const { battleView } = await import('/src/rendering/orchardBattle/direction.ts');
    const { previewGrounds } = await import('/src/scenes/battle/orchardSelection.ts');
    const canvas = document.createElement('canvas');
    const gpu = renderer(canvas);
    if (!gpu) throw Error('WebGL 2 unavailable');
    const outside = [300, 0, 300];
    function sheet(keys, cols, width, height, render) {
      const target = document.createElement('canvas');
      target.width = cols * width;
      target.height = Math.ceil(keys.length / cols) * height;
      const ctx = target.getContext('2d');
      canvas.width = width * 2;
      canvas.height = height * 2;
      for (const [i, key] of keys.entries()) {
        const [objects, view] = render(key);
        gpu.draw(objects, view, outside, undefined, outside, 0);
        ctx.drawImage(canvas, (i % cols) * width, Math.floor(i / cols) * height, width, height);
      }
      return target.toDataURL('image/webp', 0.9).split(',')[1];
    }
    function framing(model) {
      // Keep even outstretched wings and fins within one cell.
      let radius = 0;
      const v = model.vertices;
      for (let i = 0; i < v.length; i += 9)
        radius = Math.max(radius, Math.abs(0.974 * v[i] - 0.228 * v[i + 2]));
      const mesh = gpu.upload(model);
      return [
        [{ mesh, origin: [0, 0, 0], yaw: -0.23, material: 2 }],
        { eye: [0, 1.89, 6.75], focus: [0, 0.96, 0], lens: Math.min(5.22, 5.65 / radius) },
      ];
    }
    if (region) {
      const { battleModel } = await import('/src/rendering/orchardBattle/battleModel.ts');
      if (region === 'regalia') {
        const { regalia } = await import('/src/rendering/orchardBattle/bossRegalia.ts');
        return {
          regalia: sheet(Object.keys(regalia).sort(), 11, 176, 176, (id) => framing(battleModel(id))),
        };
      }
      const { eastPages, eastPortraitForms } = await import('/src/rendering/orchardBattle/eastRoster.ts');
      const { westPages, westForms } = await import('/src/rendering/orchardBattle/westRoster.ts');
      const pages =
        region === 'east'
          ? [...eastPages, { area: 'forms', ids: eastPortraitForms, columns: 6 }]
          : [...westPages, { area: 'forms', ids: westForms.map((id) => id + '.p0'), columns: 6 }];
      return Object.fromEntries(
        pages.map(({ area, ids, columns }) => [
          region + '/' + area,
          sheet(ids, columns, 176, 176, (id) => framing(battleModel(id))),
        ]),
      );
    }
    const cast = sheet(aomoriOpponents, 6, 192, 192, (id) => framing(aomoriModel(id)));
    const maps = sheet(previewGrounds, 4, 448, 252, (kind) => [
      grounds(kind, gpu),
      battleView(16 / 9, 0, 0, 0),
    ]);
    return { cast, maps };
  }, region);
  for (const [name, data] of Object.entries(sheets)) {
    await writeFile(
      new URL('../src/ui/orchardBattle/' + name + '.webp', import.meta.url),
      Buffer.from(data, 'base64'),
    );
  }
} finally {
  await browser.close();
}
