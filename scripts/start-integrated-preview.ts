import { get } from 'node:http';
import { preview } from 'vite';
import { integrationHeadReader, integrationRoot } from './integrated-preview';

const root = integrationRoot(process.cwd());
const currentHead = integrationHeadReader(root);
const origin = 'http://127.0.0.1:4174';

function requestPreview() {
  return new Promise<{ root: string; head: string | null } | undefined>((resolve, reject) => {
    get(`${origin}/__integrated-preview`, async (response) => {
      try {
        response.setEncoding('utf8');
        let body = '';
        for await (const chunk of response) body += chunk;
        if (response.statusCode !== 200 && response.statusCode !== 202)
          throw new Error(body || '統合版のビルドに失敗しました。');
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    }).on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'ECONNREFUSED') resolve(undefined);
      else reject(error);
    });
  });
}

let running = await requestPreview();
const server = running
  ? undefined
  : await preview({ root, preview: { host: '127.0.0.1', port: 4174, strictPort: true } });

try {
  running ??= await requestPreview();
  if (running?.root !== root || (running.head !== null && !/^[0-9a-f]{40,64}$/i.test(running.head)))
    throw new Error('4174 の配信元または配信コミットを確認できません。');
  if (running.head === currentHead()) {
    console.log(`統合版プレビュー: ${origin}/playground.html`);
  } else if (running.head) {
    console.log(
      `再ビルド中。確認済みの ${running.head.slice(0, 8)} を配信しています: ${origin}/playground.html`,
    );
  } else {
    console.log(`初回ビルド中。完了後にプレビューを開けます: ${origin}/playground.html`);
  }
} catch (error) {
  await server?.close();
  throw error;
}
