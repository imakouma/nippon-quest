import { get } from 'node:http';
import { preview } from 'vite';
import { integrationHeadReader, integrationRoot } from './integrated-preview';

const root = integrationRoot(process.cwd());
const currentHead = integrationHeadReader(root);
const origin = 'http://127.0.0.1:4174';

function requestPreview() {
  // A cold build can exceed fetch's default response-header timeout.
  return new Promise<{ root: string; head: string } | undefined>((resolve, reject) => {
    get(`${origin}/__integrated-preview`, async (response) => {
      try {
        response.setEncoding('utf8');
        let body = '';
        for await (const chunk of response) body += chunk;
        if (response.statusCode !== 200) throw new Error(body || '統合版のビルドに失敗しました。');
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
  if (running?.root !== root || running.head !== currentHead())
    throw new Error('4174 の配信元またはコミットが現在の統合版と一致しません。');
  console.log(`統合版プレビュー: ${origin}/playground.html`);
} catch (error) {
  await server?.close();
  throw error;
}
