export const MUSUBI_DAMA_ID = 'common-musubi-dama';
export const KIZUNA_MUSUBI_DAMA_ID = 'common-kizuna-musubi-dama';

export function isMusubiDama(id: string): boolean {
  return id === MUSUBI_DAMA_ID || id === KIZUNA_MUSUBI_DAMA_ID;
}
