import { mathReviewMatches, mathReviewRank } from './mathReviewOrder';
import { orderUnitQuestions } from './nonMathReviewOrder';
/**
 * 問題いちらん（開発用。問題レビューの左側に出す）。
 * content/questions の 問題を ぜんぶ 表にして、教科・学年・タイプ・単元・ことばで しぼりこむ。
 * 行を おすと、その問題を 上の ステージで 出す。スキーマに 合わない 問題は 赤く 出る。
 * 問題タイプごとの 分岐は しない（prompt・choices / words / cards・answer という よくある 形から 拾う）。
 */
import { useMemo, useState } from 'preact/hooks';
import type { QuestionCatalog } from '../core/content/manifest';
import type { QuestionBase } from '../questions/contracts';
import type { QuestionEntry } from './questionReviewEntries';
import { PICTURE_KEYS, pictureUrl, type PictureKey } from '../questions/renderers/shared/pictures';
import { tOpt } from '../ui/i18n';
import { RubyLabel } from '../ui/RubyLabel';
import { stripRuby } from '../ui/ruby';
import { QuestionTree } from './QuestionTree';
import {
  FIRST_GRADE_READING_UNITS,
  kanjiCategory,
  kanjiScopeMatches,
  type KanjiCategory,
} from './kanjiCategory';
import { defaultFolderHidden, defaultFolderKey, folderSubject, isUnfiled } from './folderLayout';
import { useFolderState } from './useFolderState';

export interface QuestionListProps {
  entries: QuestionEntry[];
  allQuestionsReady: boolean;
  firstPage?: { rows: QuestionEntry[]; total: number };
  /** 単元コード → 名前（units.json） */
  units: ReadonlyMap<string, string>;
  /** 教科コード → 名前（i18n の subjects） */
  subjects: ReadonlyMap<string, string>;
  catalog?: QuestionCatalog;
  selected: string | null;
  onPick: (e: QuestionEntry) => void;
  onLoadQuestions: (files?: readonly string[]) => Promise<void>;
  onOpenSearch: () => void;
  onReload: () => void;
  imageUrl: (path: string) => string;
}

type Facet = 'subject' | 'grade' | 'type' | 'unit';
const FACETS: Facet[] = ['subject', 'grade', 'type', 'unit'];

interface Option {
  text: string;
  image?: string;
  correct: boolean;
}
interface Summary {
  prompt?: string;
  picture?: PictureKey;
  image?: string;
  options: Option[];
}

const SUBJECT_ORDER = ['kokugo', 'sansu', 'rika', 'shakai', 'seikatsu', 'eigo'];
const PICTURES = new Set<string>(PICTURE_KEYS);
const str = (v: unknown) => (typeof v === 'string' ? v : undefined);
const isSample = (e: QuestionEntry) => e.file.startsWith('questions/_samples/');
const pgText = (key: string) => stripRuby(tOpt(`tools.playground.${key}`) ?? '', 'kanji');

export function questionLabel(q: QuestionBase): string | undefined {
  const payload = (q.payload ?? {}) as Record<string, unknown>;
  return str(payload.prompt) ?? str(payload.hintWord) ?? str(payload.kanji);
}

/** 表に 出す 中身。タイプを 知らなくても、よくある 形から 拾う */
function summarize(q: QuestionBase): Summary {
  const p = (q.payload ?? {}) as Record<string, unknown>;
  const list = [p.choices, p.words, p.cards].find(Array.isArray) as Record<string, unknown>[] | undefined;
  const picture = str(p.picture);
  return {
    prompt: questionLabel(q),
    picture: picture && PICTURES.has(picture) ? (picture as PictureKey) : undefined,
    image: str(p.promptImage) ?? str(p.image),
    options: (list ?? []).map((o) => ({
      text: str(o.text) ?? str(o.id) ?? '?',
      image: str(o.image),
      correct: o.id !== undefined && o.id === p.answer,
    })),
  };
}

/** さがす ときに 見る 文字（ルビは 漢字と よみの 両方） */
function haystack(e: QuestionEntry): string {
  const q = e.q;
  if (!q) return `${e.file} ${e.problem ?? ''}`.toLowerCase();
  const s = summarize(q);
  const texts = [s.prompt, ...s.options.map((o) => o.text), q.explanation].filter((t): t is string => !!t);
  return [
    q.id,
    q.unit,
    q.type,
    ...(q.tags ?? []),
    s.picture ?? '',
    ...texts.flatMap((t) => [stripRuby(t, 'kanji'), stripRuby(t, 'kana')]),
  ]
    .join('\n')
    .toLowerCase();
}

function filesForUnit(
  catalog: QuestionCatalog | undefined,
  scopeUnit: string | null | undefined,
  scopeCategory: KanjiCategory | undefined,
): string[] {
  return (
    catalog?.subjects.flatMap((subject) =>
      subject.grades.flatMap((grade) =>
        grade.units
          .filter(
            (unit) =>
              unit.unit === scopeUnit ||
              (scopeUnit === FIRST_GRADE_READING_UNITS[0] &&
                scopeCategory === 'reading' &&
                unit.unit === FIRST_GRADE_READING_UNITS[1]),
          )
          .flatMap((unit) => unit.sets.map((set) => set.file)),
      ),
    ) ?? []
  );
}

export function QuestionList({
  entries,
  allQuestionsReady,
  firstPage,
  units,
  subjects,
  catalog,
  selected,
  onPick,
  onLoadQuestions,
  onOpenSearch,
  onReload,
  imageUrl,
}: QuestionListProps) {
  const [f, setF] = useState<Record<Facet, string>>({ subject: '', grade: '', type: '', unit: '' });
  const [text, setText] = useState('');
  const [samples, setSamples] = useState(false);
  const [onlyBad, setOnlyBad] = useState(false);
  const [scopeUnit, setScopeUnit] = useState<string | null | undefined>(undefined);
  const [scopeCategory, setScopeCategory] = useState<KanjiCategory | undefined>();
  const folderTools = useFolderState();
  const activeFolderTools = { ...folderTools, busy: folderTools.busy || !allQuestionsReady };
  const needle = text.trim().toLowerCase();
  const searching = needle.length > 0;
  const search = useMemo(
    () => (searching ? new Map(entries.map((e) => [e.key, haystack(e)])) : undefined),
    [entries, searching],
  );

  const unitFiles = new Set(filesForUnit(catalog, scopeUnit, scopeCategory));
  const learningScope = scopeUnit?.startsWith('math-review:') ?? false;
  const pool = entries.filter(
    (e) =>
      (samples || !isSample(e)) &&
      (!scopeUnit ||
        (learningScope
          ? mathReviewMatches(e.q, scopeUnit)
          : scopeUnit.startsWith('kanji-scope:')
            ? !!e.q &&
              folderSubject(e.q, units) === 'kanji' &&
              kanjiScopeMatches(e.q, scopeUnit) &&
              !Object.hasOwn(folderTools.state?.layout.assignments ?? {}, e.q.id)
            : scopeUnit.startsWith('custom:')
              ? !!e.q &&
                !!folderTools.state &&
                folderTools.state.layout.assignments[e.q.id] === scopeUnit.slice(7) &&
                !isUnfiled(e.q, units, folderTools.state.layout)
              : scopeUnit.startsWith('unfiled:')
                ? !!e.q &&
                  !!folderTools.state &&
                  isUnfiled(e.q, units, folderTools.state.layout) &&
                  `unfiled:${folderSubject(e.q, units)}:${e.q.grade}` === scopeUnit
                : unitFiles.has(e.file) &&
                  (!e.q || !Object.hasOwn(folderTools.state?.layout.assignments ?? {}, e.q.id)))) &&
      (!scopeCategory || kanjiCategory(e.q) === scopeCategory),
  );
  const activeFacets = FACETS.filter((key) => f[key]);
  const filtering = searching || samples || onlyBad || activeFacets.length > 0;
  const awaitingFolder = !!catalog && scopeUnit === undefined && !filtering;
  const awaitingAll =
    !allQuestionsReady && (!catalog || filtering || (scopeUnit !== undefined && unitFiles.size === 0));
  const filtered: QuestionEntry[] = [];
  const counts: Record<Facet, Map<string, number>> = {
    subject: new Map(),
    grade: new Map(),
    type: new Map(),
    unit: new Map(),
  };
  let bad = 0;
  for (const entry of pool) {
    if (entry.problem) bad += 1;
    if ((onlyBad && !entry.problem) || (search && !search.get(entry.key)?.includes(needle))) continue;
    const { q } = entry;
    let mismatch: Facet | undefined;
    let matchesOtherFacets = true;
    for (const key of activeFacets) {
      if (q && String(q[key]) === f[key]) continue;
      if (mismatch) {
        matchesOtherFacets = false;
        break;
      }
      mismatch = key;
    }
    if (!matchesOtherFacets) continue;
    if (!mismatch && !awaitingFolder && !awaitingAll) filtered.push(entry);
    if (!q) continue;
    // Each option count ignores the current selection in its own dropdown.
    for (const key of FACETS) {
      if (mismatch && mismatch !== key) continue;
      const value = String(q[key]);
      const count = counts[key];
      count.set(value, (count.get(value) ?? 0) + 1);
    }
  }
  const shown = learningScope ? filtered : orderUnitQuestions(filtered);
  if (learningScope) shown.sort((a, b) => mathReviewRank(a.q) - mathReviewRank(b.q));
  const visible = shown.slice(0, 200);
  const initialPage = awaitingAll && scopeUnit === null && !filtering ? firstPage : undefined;

  const facet = (
    k: Facet,
    all: string,
    label: (v: string) => string,
    order: (a: string, b: string) => number,
  ) => {
    const n = counts[k];
    // えらんで いる ものは 0 件でも 出す（外せなく ならないように）
    if (f[k] && !n.has(f[k])) n.set(f[k], 0);
    return (
      <select
        id={`pg-f-${k}`}
        aria-label={all}
        value={f[k]}
        onChange={(ev) => setF({ ...f, [k]: (ev.target as HTMLSelectElement).value })}
      >
        <option value="">{all}</option>
        {[...n]
          .sort(([a], [b]) => order(a, b))
          .map(([v, c]) => (
            <option value={v}>
              {label(v)}（{c}）
            </option>
          ))}
      </select>
    );
  };
  const byText = (a: string, b: string) => a.localeCompare(b);
  const questionRows =
    awaitingAll && !initialPage ? (
      <p class="pg-empty" role="status">
        {pgText('loadingQuestions')}
      </p>
    ) : (
      <div class="pg-question-list" role="list">
        {(initialPage?.rows ?? visible).map((e) => (
          <Row
            key={e.key}
            e={e}
            unitName={e.q ? units.get(e.q.unit) : undefined}
            selected={selected === e.key}
            onPick={onPick}
            imageUrl={imageUrl}
            folderTools={activeFolderTools}
            allowFolderMove={!learningScope}
            units={units}
          />
        ))}
        {(initialPage ? initialPage.total > initialPage.rows.length : shown.length > visible.length) && (
          <p class="pg-empty">{pgText('first200')}</p>
        )}
      </div>
    );

  return (
    <nav class="pg-list" aria-label={pgText('find')}>
      <details
        class="pg-filter-details"
        onToggle={(event) => {
          if (event.currentTarget.open) onOpenSearch();
        }}
      >
        <summary>{pgText('filters')}</summary>
        <div class="pg-filters">
          <label class="pg-search" for="pg-f-text">
            <span>{pgText('searchLabel')}</span>
            <input
              id="pg-f-text"
              type="search"
              placeholder={pgText('searchPlaceholder')}
              value={text}
              onInput={(ev) => setText((ev.target as HTMLInputElement).value)}
            />
          </label>
          <div class="pg-filter-grid">
            {facet(
              'subject',
              pgText('allSubjects'),
              (v) => subjects.get(v) ?? v,
              (a, b) => SUBJECT_ORDER.indexOf(a) - SUBJECT_ORDER.indexOf(b),
            )}
            {facet(
              'grade',
              pgText('allGrades'),
              (v) => `${pgText('gradePrefix')}${v}`,
              (a, b) => Number(a) - Number(b),
            )}
            {facet('type', pgText('allTypes'), (v) => v, byText)}
            {facet(
              'unit',
              pgText('allUnits'),
              (v) => `${stripRuby(units.get(v) ?? '', 'kanji')} ${v}`,
              byText,
            )}
          </div>
          <div class="pg-filter-options">
            <label>
              <input
                type="checkbox"
                checked={samples}
                onChange={(ev) => setSamples((ev.target as HTMLInputElement).checked)}
              />
              {pgText('showSamples')}
            </label>
            <label>
              <input
                type="checkbox"
                checked={onlyBad}
                onChange={(ev) => setOnlyBad((ev.target as HTMLInputElement).checked)}
              />
              {pgText('onlyErrors')}
            </label>
          </div>
          <button type="button" class="pg-reload" onClick={onReload}>
            ↻ {pgText('reload')}
          </button>
        </div>
      </details>

      <div class={`pg-browser${filtering ? ' pg-browser-filtering' : ''}`}>
        {catalog && (
          <QuestionTree
            catalog={catalog}
            units={units}
            subjects={subjects}
            selectedUnit={scopeUnit}
            selectedCategory={scopeCategory}
            onSelectUnit={(unit, category) => {
              setScopeUnit(unit);
              setScopeCategory(category);
              if (unit !== undefined) {
                const files = filesForUnit(catalog, unit, category);
                void onLoadQuestions(files.length ? files : undefined);
              }
            }}
            entries={entries}
            questions={filtering ? null : questionRows}
            folderTools={activeFolderTools}
          />
        )}
        {(filtering || !catalog) && (
          <div class="pg-results">
            <div class="pg-results-head">
              <strong>{pgText('searchResults')}</strong>
              <span class="pg-count">
                {shown.length}
                {pgText('questionSuffix')} / {pool.length}
                {pgText('questionSuffix')}
                {bad > 0 && (
                  <b class="pg-err">
                    {' '}
                    · {pgText('error')} {bad}
                  </b>
                )}
              </span>
            </div>
            {questionRows}
            {!awaitingAll && shown.length === 0 && (
              <p class="pg-empty">{pgText(awaitingFolder ? 'chooseFolder' : 'noMatches')}</p>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}

interface RowProps {
  allowFolderMove: boolean;
  e: QuestionEntry;
  unitName?: string;
  selected: boolean;
  onPick: (e: QuestionEntry) => void;
  imageUrl: (path: string) => string;
  folderTools: ReturnType<typeof useFolderState>;
  units: ReadonlyMap<string, string>;
}

function Row({ e, unitName, selected, onPick, imageUrl, folderTools, units, allowFolderMove }: RowProps) {
  const q = e.q;
  const s = q ? summarize(q) : null;
  const cls = [selected && 'pg-sel', e.problem && 'pg-bad'].filter(Boolean).join(' ');
  return (
    <div role="listitem">
      <button
        type="button"
        class={`pg-question-row ${cls}`}
        title={e.file}
        aria-current={selected ? 'true' : undefined}
        data-question-type={q?.type}
        onClick={() => onPick(e)}
      >
        <span class="pg-mark" aria-label={e.problem ? pgText('error') : pgText('verified')}>
          {e.problem ? '!' : '✓'}
        </span>
        {(s?.picture || s?.image) && (
          <span class="pg-question-thumb">
            {s.picture && <img class="pg-thumb" src={pictureUrl(s.picture)} alt={s.picture} />}
            {s.image && <Thumb src={imageUrl(s.image)} />}
          </span>
        )}
        <span class="pg-question-copy">
          <strong>
            {s?.prompt ? (
              <RubyLabel text={s.prompt} />
            ) : unitName ? (
              <RubyLabel text={unitName} />
            ) : (
              (q?.id ?? `${e.file}[${e.index}]`)
            )}
          </strong>
          {s && s.options.length > 0 && (
            <span class="pg-question-options">
              {s.options.slice(0, 4).map((option) => (
                <span class={option.correct ? 'pg-option-correct' : undefined}>
                  <RubyLabel text={option.text} />
                </span>
              ))}
            </span>
          )}
          {e.problem && <span class="pg-err">{e.problem}</span>}
        </span>
        <span class="pg-question-arrow" aria-hidden="true">
          ›
        </span>
      </button>
      {allowFolderMove && q && !e.problem && selected && !isSample(e) && folderTools.state && (
        <select
          class="pg-folder-move"
          aria-label={`${pgText('folderMove')}: ${s?.prompt ?? q.id}`}
          disabled={folderTools.busy}
          value={
            isUnfiled(q, units, folderTools.state.layout)
              ? 'unfiled'
              : (folderTools.state.layout.assignments[q.id] ?? 'original')
          }
          onChange={(event) => {
            const value = (event.currentTarget as HTMLSelectElement).value;
            const layout = folderTools.state!.layout;
            const assignments = { ...layout.assignments };
            if (value === 'original') delete assignments[q.id];
            else assignments[q.id] = value === 'unfiled' ? null : value;
            void folderTools.change({ ...layout, assignments });
          }}
        >
          <option
            value="original"
            disabled={defaultFolderHidden(folderTools.state.layout, defaultFolderKey(q, units))}
          >
            {pgText('folderOriginal')}
          </option>
          <option value="unfiled">{pgText('folderUnfiled')}</option>
          {folderTools.state.layout.folders
            .filter(
              (folder) =>
                folder.grade === q.grade &&
                folder.subject === folderSubject(q, units) &&
                (!folder.category || folder.category === kanjiCategory(q)),
            )
            .map((folder) => (
              <option value={folder.id}>{folder.name}</option>
            ))}
        </select>
      )}
    </div>
  );
}

/** まだ 置いていない 画像は かくす（本番の絵は あとから 置く） */
function Thumb({ src }: { src: string }) {
  const [ok, setOk] = useState(true);
  return ok ? <img class="pg-thumb" src={src} alt="" onError={() => setOk(false)} /> : null;
}
