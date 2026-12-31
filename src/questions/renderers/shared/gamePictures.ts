import type { PictureKey } from './pictureKeys';

/**
 * 問題用の 絵（16×16 の ドット絵）。英単語の picture-word などで使う。
 * 本番の絵（assets/questions/eigo/<word>.png）が できるまでの 仮の絵で、レンダラーが SVG にして 描く。
 *
 * 色は NQ-48 パレット（src/rendering/palette.ts）と同じ値。レンダラーは scenes を import できないので、
 * 使う色だけ ここに 写している（テストで パレットの中の色か 確かめる）。
 * 1 文字が 1 ドット。'.' は すけ、'k' は 輪郭（ink）。ほかの文字の 色は 絵ごとに 決める。
 */
export const C = {
  ink: '#1a1428',
  gray: '#6b6f80',
  silver: '#a3aabb',
  cloud: '#d2d7e2',
  paper: '#f4f1e8',
  white: '#ffffff',
  brick: '#a8341f',
  red: '#e5484d',
  apricot: '#ff9e5e',
  ochre: '#c79a1a',
  yellow: '#ffd447',
  cream: '#fff3a3',
  forest: '#1f5a2e',
  green: '#2a7a36',
  leaf: '#4cbf4c',
  lime: '#8fe36f',
  sprout: '#e8f7a0',
  navy: '#1a2b5e',
  blue: '#1f4fa3',
  azure: '#3d8ef0',
  sky: '#80c6ff',
  ice: '#c8f4ff',
  indigo: '#3a2672',
  violet: '#6e4fc4',
  lavender: '#a28be6',
  brown: '#7a5230',
  tan: '#c08a55',
  blush: '#ff8fb1',
  berry: '#c2405a',
  orange: '#f2a93b',
  amber: '#b8741f',
} as const;

export interface Picture {
  rows: readonly string[];
  colors: Readonly<Record<string, string>>;
}

export const pic = (colors: Record<string, string>, rows: string[]): Picture => ({
  rows,
  colors: { k: C.ink, ...colors },
});

/** 配信中の問題とサンプルに必要な絵。gamePictures.test.ts で過不足を調べる。 */
export const GAME_PICTURES = {
  // ───── くだもの ─────
  apple: pic({ r: C.red, d: C.brick, w: C.white, b: C.brown, g: C.leaf, G: C.green }, [
    '................',
    '........k.kkk...',
    '.......kbkgggk..',
    '.......kbkGgk...',
    '...kkkkkbkkkk...',
    '..krwwrrrrrrrk..',
    '.krwwrrrrrrrrrk.',
    '.krwrrrrrrrrrrk.',
    '.krrrrrrrrrrrrk.',
    '.krrrrrrrrrrrdk.',
    '.krrrrrrrrrrrdk.',
    '.krrrrrrrrrrddk.',
    '..krrrrrrrrddk..',
    '...krrrrrrddk...',
    '....kkkkkkkk....',
    '................',
  ]),

  // ───── どうぶつ ─────
  dog: pic({ b: C.brown, t: C.tan, w: C.paper, p: C.blush }, [
    '................',
    '................',
    '..kkk......kkk..',
    '.kbbbkkkkkkbbbk.',
    '.kbbkttttttkbbk.',
    '.kbbkttttttkbbk.',
    '.kbbtkttttktbbk.',
    '.kbbttttttttbbk.',
    '..kbttwwwwttbk..',
    '..kbtwwkkwwtbk..',
    '...kkwwwwwwkk...',
    '....kwwkkwwk....',
    '.....kwppwk.....',
    '......kkkk......',
    '................',
    '................',
  ]),

  // ───── うみの いきもの ─────
  fish: pic({ a: C.azure, b: C.blue, s: C.ice, w: C.white }, [
    '................',
    '................',
    '................',
    '................',
    '.....kkkk.......',
    '...kkaaaakk..kk.',
    '..kaaaaaaaak.kak',
    '.kawkaaaaaaakaak',
    'kaaaaabaaaaaaaak',
    'kssssbsssssaaaak',
    '.kssssssssskbak.',
    '..kssssssssk.kbk',
    '...kkssssskk..kk',
    '.....kkkk.......',
    '................',
    '................',
  ]),
  crab: pic({ r: C.red, d: C.brick, w: C.white }, [
    '................',
    '................',
    '.kk..........kk.',
    'krrk.kk..kk.krrk',
    'k.rk.wk..kw.kr.k',
    '.krk.kk..kk.krk.',
    '..kkkkkkkkkkkk..',
    '.krrrrrrrrrrrrk.',
    'krrrrrrrrrrrrrdk',
    'krrrrrrrrrrrrrdk',
    '.krrrrrrrrrrrdk.',
    'k.kkrrrrrrrrkk.k',
    '.k.kkkkkkkkkk.k.',
    'k.k..........k.k',
    '................',
    '................',
  ]),
  octopus: pic({ r: C.red, d: C.brick, p: C.blush, w: C.white }, [
    '................',
    '.....kkkkkk.....',
    '...kkrrrrrrkk...',
    '..krpprrrrrrrk..',
    '.krpprrrrrrrrrk.',
    '.krrrrrrrrrrrdk.',
    '.krrwkrrrrwkrdk.',
    '.krrwkrrrrwkrdk.',
    '..krrrrkkrrrrk..',
    '.krrrrrrrrrrrrk.',
    'krrkrrkrrkrrkrrk',
    'krrkrrkrrkrrkrrk',
    'kr.kr.krrk.rk.rk',
    '.k..k..kk..k..k.',
    '................',
    '................',
  ]),
  whale: pic({ b: C.blue, n: C.navy, s: C.sky, w: C.white, a: C.ice }, [
    '................',
    '................',
    '..a..a..........',
    '...aa...........',
    '....a...........',
    '...kkkkkkk...kk.',
    '..kbbbbbbbkk.kbk',
    '.kbbbbbbbbbbkbk.',
    'kbbwkbbbbbbbbbk.',
    'kbbbbbbbbbbbbbk.',
    'knnnnbbbbbbbbk..',
    'kssssssssbbbk...',
    '.kssssssssbk....',
    '..kkkkkkkkk.....',
    '................',
    '................',
  ]),
  turtle: pic({ l: C.lime, G: C.green, F: C.forest }, [
    '................',
    '................',
    '......kkkk......',
    '.....kllllk.....',
    '.....klkklk.....',
    '..kk..kllk..kk..',
    '.kllkkkkkkkkllk.',
    '...kGGFGGFGGk...',
    '..kGGFlllFGGGk..',
    '..kFFFlllFFFFk..',
    '..kGGFlllFGGGk..',
    '...kGGFGGFGGk...',
    '.kllkkkkkkkkllk.',
    '..kk...kk...kk..',
    '................',
    '................',
  ]),
  starfish: pic({ o: C.orange, a: C.amber, y: C.yellow }, [
    '................',
    '.......kk.......',
    '......koak......',
    '......koak......',
    '.....kooaak.....',
    'kkkkkkooaakkkkkk',
    'kooooyooooyoooak',
    '.kaooooooooooak.',
    '..kaaooyoooaak..',
    '...kooooooook...',
    '..kooookkooook..',
    '..kooak..kaook..',
    '.kooak....kaook.',
    '.koak......kaok.',
    'kkk..........kkk',
    '................',
  ]),
} satisfies Partial<Record<PictureKey, Picture>>;

export function gamePicture(key: PictureKey): Picture | undefined {
  const pictures: Partial<Record<PictureKey, Picture>> = GAME_PICTURES;
  return pictures[key];
}

/** 絵を SVG の 文字列に（横に つづく 同じ色は 1 本の rect に まとめる） */
export function toPictureSvg({ rows, colors }: Picture): string {
  const rects: string[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const ch = row[x]!;
      let w = 1;
      while (row[x + w] === ch) w++;
      const fill = colors[ch];
      if (fill) rects.push(`<rect x="${x}" y="${y}" width="${w}" height="1" fill="${fill}"/>`);
      x += w;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects.join('')}</svg>`;
}

/** <img src> に そのまま 入れられる形 */
export const toPictureUrl = (picture: Picture): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(toPictureSvg(picture))}`;
