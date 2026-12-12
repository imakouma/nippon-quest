export const KNOWLEDGE_TALISMAN_IDS = {
  kokugo: 'common-knowledge-talisman-kokugo',
  sansu: 'common-knowledge-talisman-sansu',
  rika: 'common-knowledge-talisman-rika',
  shakai: 'common-knowledge-talisman-shakai',
  seikatsu: 'common-knowledge-talisman-seikatsu',
  eigo: 'common-knowledge-talisman-eigo',
} as const;

type TalismanSubject = keyof typeof KNOWLEDGE_TALISMAN_IDS;

export function knowledgeTalismanSubject(id: string): TalismanSubject | undefined {
  return (Object.keys(KNOWLEDGE_TALISMAN_IDS) as TalismanSubject[]).find(
    (subject) => KNOWLEDGE_TALISMAN_IDS[subject] === id,
  );
}

export const MUSUBI_DAMA_ID = 'common-musubi-dama';
export const KIZUNA_MUSUBI_DAMA_ID = 'common-kizuna-musubi-dama';
export const KIWAMI_MUSUBI_DAMA_ID = 'common-kiwami-musubi-dama';

export function isMusubiDama(id: string): boolean {
  return (
    id === MUSUBI_DAMA_ID ||
    id === KIZUNA_MUSUBI_DAMA_ID ||
    id === KIWAMI_MUSUBI_DAMA_ID ||
    knowledgeTalismanSubject(id) !== undefined
  );
}
