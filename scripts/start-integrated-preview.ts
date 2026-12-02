import { preview } from 'vite';
import { integrationHeadReader, integrationRoot } from './integrated-preview';

const root = integrationRoot(process.cwd());
const currentHead = integrationHeadReader(root);
const origin = 'http://127.0.0.1:4174';

async function requestPreview() {
  try {
    return await fetch(`${origin}/__integrated-preview`);
  } catch (error) {
    if (error instanceof TypeError && (error.cause as NodeJS.ErrnoException)?.code === 'ECONNREFUSED')
      return undefined;
    throw error;
  }
}

let response = await requestPreview();
const server = response
  ? undefined
  : await preview({ root, preview: { host: '127.0.0.1', port: 4174, strictPort: true } });

try {
  response ??= await requestPreview();
  if (!response?.ok) throw new Error((await response?.text()) || '統合版プレビューに接続できません。');
  const running = await response.json();
  if (running.root !== root || running.head !== currentHead())
    throw new Error('4174 の配信元またはコミットが現在の統合版と一致しません。');
  console.log(`統合版プレビュー: ${origin}/playground.html`);
} catch (error) {
  await server?.close();
  throw error;
}
