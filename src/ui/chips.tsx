/** 属性・教科の小さな札（色だけに頼らず、記号＋文字） */
import type { Element } from '../core/content/schemas';
import { t } from './i18n';
import { GameIcon } from './GameIcon';

export function ElementChip({ el }: { el: Element }) {
  return (
    <span class={`nq-chip nq-el-${el}`}>
      <GameIcon name={`el-${el}`} scale={2} />
      {t(`elements.${el}`)}
    </span>
  );
}

export function SubjectChip({ subject }: { subject: string }) {
  return (
    <span class={`nq-chip nq-subj-${subject}`}>
      <GameIcon name={`subj-${subject}`} scale={2} />
      {t(`subjects.${subject}`)}
    </span>
  );
}
