import { questionHasAnswerContext } from '../questions/engine/questionQuality';
import { calculationProblem } from '../questions/renderers/random-calculation/schema';
/**
 * 問題レビュー（docs/01 §3.4）
 * ゲームを起動せず、問題を探して実際に解き、フォームで編集する開発用ワークスペース。
 */
import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  questionBaseSchema,
  type Grade,
  type QuestionBase,
  type QuestionResult,
} from '../questions/contracts';
import { allRenderers, getRenderer } from '../questions/renderers/registry';
import { fetchReader, parseContentManifest, type QuestionCatalog } from '../core/content/loader';
import { setDictionary, tOpt, type I18nDict } from '../ui/i18n';
import { createSpeaker } from '../ui/overlay';
import { kanjiGradeTable, setKanjiLevel, stripRuby, type KanjiGradeTable } from '../ui/ruby';
import { RubyLabel } from '../ui/RubyLabel';
import { EditorQuestionForm } from './editorQuestionForm';
import { QuestionList, questionLabel } from './QuestionList';
import { checkQuestion, toEntries, type QuestionEntry } from './questionReviewEntries';
import { assignedSkillForQuestion } from '../core/progression/subjectSkillAssignments';
import { subjectSkillRows } from '../core/progression/subjectSkillRows';
import '../questions/renderers/shared/questions.css';
import './playground.css';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const read = fetchReader(`${base}/content`);
const QUESTION_FILE_CONCURRENCY = 8;
const assets = { image: (p: string) => `${base}/assets/${p}`, audio: (p: string) => `${base}/assets/${p}` };
// ゲームと同じ 読み上げ（英語だけの 文は 英語の 声）
const speak = createSpeaker();
const skillNames = new Map(
  subjectSkillRows.flatMap(([, rows]) => rows.map((skill) => [skill.id, skill.name] as const)),
);

async function readQuestionFiles(files: readonly string[], readFile: (file: string) => Promise<unknown>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(QUESTION_FILE_CONCURRENCY, files.length) }, async () => {
      while (next < files.length) {
        const index = next++;
        const file = files[index]!;
        await readFile(file);
      }
    }),
  );
}

function parseQuestion(text: string): QuestionBase | null {
  try {
    const parsed = questionBaseSchema.safeParse(JSON.parse(text));
    return parsed.success ? (parsed.data as QuestionBase) : null;
  } catch {
    return null;
  }
}

const pgText = (key: string) => stripRuby(tOpt(`tools.playground.${key}`) ?? '', 'kanji');

function resultStatus(result: QuestionResult): { key: string; label: string } {
  if (result.timedOut) return { key: 'timeout', label: pgText('statusTimeout') };
  if (result.score >= 1) return { key: 'correct', label: pgText('statusCorrect') };
  if (result.score > 0) return { key: 'partial', label: pgText('statusPartial') };
  return { key: 'review', label: pgText('statusReview') };
}

function App() {
  const [file, setFile] = useState('');
  const [entries, setEntries] = useState<QuestionEntry[]>([]);
  const [allQuestionsReady, setAllQuestionsReady] = useState(false);
  const [firstPage, setFirstPage] = useState<{ rows: QuestionEntry[]; total: number }>();
  const [units, setUnits] = useState<ReadonlyMap<string, string>>(new Map());
  const [subjects, setSubjects] = useState<ReadonlyMap<string, string>>(new Map());
  const [catalog, setCatalog] = useState<QuestionCatalog>();
  const [kanji, setKanji] = useState<{ table: KanjiGradeTable; names: ReadonlySet<string> } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [json, setJson] = useState('');
  const [draft, setDraft] = useState<QuestionBase | null>(null);
  const [undoHistory, setHistory] = useState<QuestionBase[]>([]);
  const [savedDraft, setSavedDraft] = useState<QuestionBase | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const sourceSnapshot = useRef<unknown[]>([]);
  const [grade, setGrade] = useState<Grade>(3);
  const [result, setResult] = useState<QuestionResult | null>(null);
  const [error, setError] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const runId = useRef(0);
  const opened = useRef(false);
  const manifestFiles = useRef<string[]>([]);
  const manifestVersion = useRef('');
  const loadedFiles = useRef(new Map<string, unknown>());
  const editedFiles = useRef(new Set<string>());
  const pendingFiles = useRef(new Map<string, Promise<unknown>>());
  const fullLoad = useRef<Promise<void>>();
  const reviewIndexReady = useRef(false);
  const pickRequest = useRef(0);
  const deferredLoad = useRef<number>();

  const readFile = (path: string, reader = read) => {
    if (loadedFiles.current.has(path)) return Promise.resolve(loadedFiles.current.get(path));
    const pending = pendingFiles.current.get(path);
    if (pending) return pending;
    const request = reader(path)
      .then((raw) => {
        loadedFiles.current.set(path, raw);
        return raw;
      })
      .finally(() => pendingFiles.current.delete(path));
    pendingFiles.current.set(path, request);
    return request;
  };

  const publishQuestions = () => {
    const files = manifestFiles.current.flatMap((path) =>
      loadedFiles.current.has(path) ? [{ file: path, raw: loadedFiles.current.get(path) }] : [],
    );
    setEntries(toEntries(files));
  };

  const loadReviewIndex = async () => {
    if (!import.meta.env.PROD) return false;
    const index = (await read('question-review-index.json').catch(() => null)) as {
      generatedAt: string;
      rows: Record<string, [QuestionBase | null, string | null, -1?][]>;
    } | null;
    if (index?.generatedAt !== manifestVersion.current) return false;
    if (!manifestFiles.current.every((file) => Array.isArray(index.rows?.[file]))) return false;
    const rows = manifestFiles.current.flatMap((file) => {
      if (editedFiles.current.has(file)) return toEntries([{ file, raw: loadedFiles.current.get(file) }]);
      return index.rows[file]!.map(([q, problem, invalidIndex], offset) => {
        const index = invalidIndex ?? offset;
        return { key: `${file}#${index}`, file, index, q, problem };
      });
    });
    reviewIndexReady.current = true;
    setEntries(rows);
    return true;
  };

  const loadFirstPage = async () => {
    if (!import.meta.env.PROD) return;
    const page = (await read('question-review-first-page.json').catch(() => null)) as {
      generatedAt: string;
      rows: Omit<QuestionEntry, 'key'>[];
      total: number;
    } | null;
    if (page?.generatedAt !== manifestVersion.current || !Array.isArray(page.rows)) return;
    setFirstPage({
      rows: page.rows.map((row) => ({ ...row, key: `${row.file}#${row.index}` })),
      total: page.total,
    });
  };

  const loadQuestions = async (files?: readonly string[]) => {
    window.clearTimeout(deferredLoad.current);
    if (reviewIndexReady.current) return;
    if (!fullLoad.current && !files) {
      fullLoad.current = loadFirstPage()
        .then(loadReviewIndex)
        .then(async (ready) => {
          if (ready) return;
          const bundled = import.meta.env.PROD
            ? ((await read('questions-bundle.json').catch(() => null)) as Record<string, unknown> | null)
            : null;
          // Keep folder requests independent while the full bundle is downloading.
          const reader = (path: string) =>
            Array.isArray(bundled?.[path]) ? Promise.resolve(bundled[path]) : read(path);
          await readQuestionFiles(manifestFiles.current, (path) => readFile(path, reader));
          publishQuestions();
        })
        .then(() => {
          setAllQuestionsReady(true);
        })
        .catch((error) => {
          fullLoad.current = undefined;
          throw error;
        });
    }
    try {
      if (files) {
        await readQuestionFiles(files, readFile);
        if (
          !reviewIndexReady.current &&
          (!fullLoad.current || loadedFiles.current.size < manifestFiles.current.length)
        )
          publishQuestions();
        // Give the selected folder a paint before the full search and folder-management index.
        requestAnimationFrame(() => requestAnimationFrame(() => void loadQuestions()));
      } else await fullLoad.current;
    } catch (error) {
      setError(String(error));
    }
  };

  // 漢字表示レベル：ゲームと同じく、えらんだ学年で まだ習っていない 漢字の ことばは ひらがなで 出す。
  // いちらんの 文字も ステージの 問題も この設定で 描くので、子を 描く前（ここ）で きめる
  if (kanji) setKanjiLevel({ grade, table: kanji.table, names: kanji.names });

  useEffect(() => {
    if (saveMessage !== '保存しました') return;
    const timer = window.setTimeout(() => setSaveMessage(''), 4000);
    return () => window.clearTimeout(timer);
  }, [saveMessage]);

  const loadAll = async () => {
    try {
      const m = parseContentManifest(await read('manifest.json'));
      manifestFiles.current = m.questions;
      manifestVersion.current = m.generatedAt;
      setCatalog(m.questionCatalog);
      const requestedId = new URLSearchParams(location.search).get('q');
      const directFile = requestedId ? m.questionIndex?.[requestedId] : undefined;
      if (requestedId && directFile) {
        await readFile(directFile);
        publishQuestions();
        setFile(directFile);
      }
      if (m.questionCatalog) {
        // Also prepare management controls when the user pauses on the initial screen.
        deferredLoad.current = window.setTimeout(() => void loadQuestions(), 4000);
      } else await loadQuestions();
    } catch (e) {
      setError(String(e));
    }
  };

  useEffect(() => {
    void loadAll();
    read('units.json')
      .then((u) => setUnits(new Map((u as { id: string; name: string }[]).map((x) => [x.id, x.name]))))
      .catch((e) => setError(String(e)));
    // レンダラーが使う 文言（content/i18n/ja.json）
    read('i18n/ja.json')
      .then((d) => {
        setDictionary(d as I18nDict);
        setSubjects(new Map(Object.entries((d as { subjects?: Record<string, string> }).subjects ?? {})));
      })
      .catch((e) => setError(String(e)));
    Promise.all([read('i18n/kanji-grades.json'), read('i18n/proper-nouns.json')])
      .then(([g, n]) =>
        setKanji({
          table: kanjiGradeTable((g as { byGrade: Record<string, string> }).byGrade),
          names: new Set((n as { names: string[] }).names),
        }),
      )
      .catch((e) => setError(String(e)));
    return () => window.clearTimeout(deferredLoad.current);
  }, []);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (draft && savedDraft && JSON.stringify(draft) !== JSON.stringify(savedDraft)) {
        event.preventDefault();
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [draft, savedDraft]);

  const run = async (text = json) => {
    // 前の 問題が まだ 出ていたら 中断して、あとから 来た 結果は 見ない
    abort.current?.abort();
    const id = ++runId.current;
    setRunning(false);
    setError('');
    setResult(null);
    let q: QuestionBase;
    try {
      const parsed = questionBaseSchema.safeParse(JSON.parse(text));
      if (!parsed.success)
        throw new Error(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n'));
      q = parsed.data as QuestionBase;
    } catch (e) {
      setError(`問題データのエラー: ${(e as Error).message}`);
      return;
    }
    const r = getRenderer(q.type);
    if (!r) {
      setError(
        `未登録の問題タイプ "${q.type}"。登録済み: ${allRenderers()
          .map((x) => x.type)
          .join(', ')}`,
      );
      return;
    }
    const p = r.schema.safeParse(q.payload);
    if (!p.success) {
      setError(
        `payload エラー (${q.type}):\n` +
          p.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n'),
      );
      return;
    }
    const problem =
      calculationProblem(q) ?? (!questionHasAnswerContext(q) ? pgText('missingQuestionContext') : null);
    if (problem) {
      setError(problem);
      return;
    }
    // Apply the selected grade before mounting; a later state render must not resize handwriting UI.
    setGrade(q.grade);
    if (kanji) setKanjiLevel({ grade: q.grade, table: kanji.table, names: kanji.names });
    const container = document.createElement('div');
    stage.current!.replaceChildren(container);
    const ctl = new AbortController();
    abort.current = ctl;
    setRunning(true);
    const started = performance.now();
    try {
      const res = await r.mount({
        container,
        question: { ...q, payload: p.data },
        grade: q.grade,
        assets,
        speak,
        timeLimitMs: (q.timeLimitSec ?? 20) * 1000,
        signal: ctl.signal,
      });
      if (id !== runId.current) return;
      setRunning(false);
      setResult({ ...res, timeMs: res.timeMs || Math.round(performance.now() - started) });
    } catch {
      if (id !== runId.current) return;
      setRunning(false);
      setError(tOpt('ui.loadError') ?? '');
    }
  };

  const replaceUrl = (questionId: string | undefined) => {
    const url = new URL(location.href);
    if (questionId) url.searchParams.set('q', questionId);
    else url.searchParams.delete('q');
    url.searchParams.delete('mode');
    history.replaceState(null, '', `${url.pathname}${url.search}`);
  };

  const updateDraft = (next: QuestionBase) => {
    setSaveMessage('');
    if (draft) setHistory((previous) => [...previous.slice(-99), draft]);
    setDraft(next);
    setGrade(next.grade);
    setJson(JSON.stringify(next, null, 2));
  };

  const undo = () => {
    const previous = undoHistory.at(-1);
    if (!previous) return;
    setHistory((items) => items.slice(0, -1));
    setDraft(previous);
    setGrade(previous.grade);
    setJson(JSON.stringify(previous, null, 2));
  };

  const updateDraftField = (field: keyof QuestionBase, value: unknown) => {
    if (draft) updateDraft({ ...draft, [field]: value });
  };

  const updateDraftPayload = (key: string, value: unknown) => {
    if (!draft) return;
    const payload =
      draft.payload && typeof draft.payload === 'object' ? (draft.payload as Record<string, unknown>) : {};
    updateDraft({ ...draft, payload: { ...payload, [key]: value } });
  };

  /** いちらんの 行を おした：JSON に 入れて、ステージで 出す（URL も ?q=<id> に） */
  const pick = async (e: QuestionEntry) => {
    if (saving) return;
    const request = ++pickRequest.current;
    setDetailLoading(false);
    if (e.key === selected) return;
    if (
      draft &&
      savedDraft &&
      JSON.stringify(draft) !== JSON.stringify(savedDraft) &&
      e.key !== selected &&
      !window.confirm('未保存の変更があります。変更を破棄しますか？')
    )
      return;
    let source: unknown;
    try {
      if (loadedFiles.current.has(e.file)) {
        source = loadedFiles.current.get(e.file);
      } else {
        setError('');
        setDetailLoading(true);
        source = await readFile(e.file);
      }
    } catch (error) {
      if (request === pickRequest.current) setError(String(error));
      return;
    } finally {
      if (request === pickRequest.current) setDetailLoading(false);
    }
    if (request !== pickRequest.current) return;
    const raw: unknown = Array.isArray(source) ? source[e.index] : source;
    if (e.q && (!raw || (raw as { id?: unknown }).id !== e.q.id)) {
      setError(pgText('staleQuestionIndex'));
      return;
    }
    const text = JSON.stringify(raw, null, 2);
    sourceSnapshot.current = Array.isArray(source) ? source : [];
    setHistory([]);
    setSelected(e.key);
    setFile(e.file);
    setSelectedItemId(e.q?.id ?? '');
    if (e.q) {
      setGrade(e.q.grade);
      setDraft(raw as QuestionBase);
      setSavedDraft(raw as QuestionBase);
      setSaveMessage('');
    }
    setJson(text);
    if (e.q) replaceUrl(e.q.id);
    stage.current?.scrollIntoView({ block: 'nearest' });
    void run(text);
  };

  // ?q=<問題 id> で ひらく（リロード・共有しても 同じ 問題が 出る）
  useEffect(() => {
    if (opened.current || !entries.length || !kanji) return;
    opened.current = true;
    const id = new URLSearchParams(location.search).get('q');
    const e = id ? entries.find((x) => x.q?.id === id) : undefined;
    if (e) pick(e);
  }, [entries, kanji]);

  const question = parseQuestion(json);
  const questionTitle = question
    ? (questionLabel(question) ?? units.get(question.unit) ?? question.id)
    : undefined;
  const status = result ? resultStatus(result) : null;

  const save = async () => {
    if (!draft || !file || !selectedItemId || saving) return;
    pickRequest.current += 1;
    setDetailLoading(false);
    setSaving(true);
    setSaveMessage('');
    try {
      const validation = checkQuestion(file, 0, draft);
      if (validation.problem) throw new Error(validation.problem);
      const response = await fetch(`${base}/__nq/save-question`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-NQ-Save': '1' },
        body: JSON.stringify({ file, id: selectedItemId, expected: sourceSnapshot.current, question: draft }),
      });
      const data = (await response.json()) as { questions?: unknown[]; error?: string };
      if (!response.ok || !data.questions) throw new Error(data.error ?? '保存できませんでした');
      sourceSnapshot.current = data.questions;
      loadedFiles.current.set(file, data.questions);
      editedFiles.current.add(file);
      setEntries((previous) => [
        ...previous.filter((entry) => entry.file !== file),
        ...toEntries([{ file, raw: data.questions }]),
      ]);
      setSavedDraft(draft);
      setSaveMessage('保存しました');
    } catch (e) {
      setSaveMessage(`保存できませんでした: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div class="pg">
      <header class="pg-header">
        <div class="pg-header-title">
          <a
            class="pg-link pg-link-secondary"
            href="https://nihon-quest-portal.imamurakouma623.chatgpt.site/"
          >
            {pgText('backToPortal')}
          </a>
          <h1>{pgText('title')}</h1>
        </div>
        <nav class="pg-header-actions" aria-label={pgText('pageNavigation')}>
          <a class="pg-link pg-link-secondary" href={`${base}/`}>
            ← {tOpt('ui.backToGame')}
          </a>
        </nav>
      </header>

      {saveMessage && (
        <div
          class={`pg-save-toast${saveMessage.startsWith('保存できませんでした') ? ' pg-save-toast-error' : ''}`}
          role={saveMessage.startsWith('保存できませんでした') ? 'alert' : 'status'}
        >
          {saveMessage}
        </div>
      )}

      <main class="pg-workspace">
        <QuestionList
          entries={entries}
          allQuestionsReady={allQuestionsReady}
          firstPage={firstPage}
          units={units}
          subjects={subjects}
          catalog={catalog}
          selected={selected}
          onPick={pick}
          onLoadQuestions={loadQuestions}
          onReload={() => {
            if (
              draft &&
              savedDraft &&
              JSON.stringify(draft) !== JSON.stringify(savedDraft) &&
              !window.confirm('未保存の変更があります。変更を破棄しますか？')
            )
              return;
            window.location.reload();
          }}
          imageUrl={assets.image}
        />

        <div class="pg-review">
          <div class="pg-preview-column">
            <section class="pg-preview" aria-label={pgText('preview')}>
              <div class="pg-preview-head">
                <div class="pg-question-heading">
                  <p class="pg-section-label">{pgText('selectedQuestion')}</p>
                  <h2>{questionTitle ? <RubyLabel text={questionTitle} /> : pgText('chooseQuestion')}</h2>
                  {question &&
                    (() => {
                      const skillId = assignedSkillForQuestion(question.subject, question.id);
                      const name = skillId && skillNames.get(skillId);
                      return (
                        <div class="pg-skill-assignment">
                          <strong>{pgText('assignedSkill')}</strong>{' '}
                          {name ? <RubyLabel text={name} /> : pgText('noAssignedSkill')}
                          {name && (
                            <a
                              href="https://nihon-quest-skill-library.imamurakouma623.chatgpt.site/"
                              target="_blank"
                              rel="noreferrer"
                            >
                              {pgText('skillDetails')}
                            </a>
                          )}
                          <small>{pgText('assignedSkillNote')}</small>
                        </div>
                      );
                    })()}
                </div>
                <div class="pg-test-controls" aria-label={pgText('testSettings')}>
                  <button
                    type="button"
                    class="pg-run"
                    onClick={() => void run()}
                    disabled={running || !question}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" fill="currentColor" />
                    </svg>
                    {pgText('playQuestion')}
                  </button>
                  <button
                    type="button"
                    class="pg-stop"
                    onClick={() => abort.current?.abort()}
                    disabled={!running}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                      <path d="M6 6h12v12H6z" fill="currentColor" />
                    </svg>
                    {pgText('stop')}
                  </button>
                  <button type="button" class="pg-stop" onClick={undo} disabled={!undoHistory.length}>
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                      <path
                        d="M9 7 5 11l4 4M5 11h8a5 5 0 0 1 0 10"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                    {pgText('undo')}
                  </button>
                  <button
                    type="button"
                    class="pg-run pg-save"
                    onClick={() => void save()}
                    disabled={saving || !draft || JSON.stringify(draft) === JSON.stringify(savedDraft)}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                      <path
                        d="M5 4h12l2 2v14H5zM8 4v6h8V4M8 20v-7h8v7"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linejoin="round"
                      />
                    </svg>
                    {saving ? pgText('saving') : pgText('save')}
                  </button>
                </div>
              </div>

              {detailLoading && <p role="status">{pgText('loadingQuestionDetail')}</p>}
              {error && (
                <pre class="pg-warn" role="alert">
                  {error}
                </pre>
              )}
              <div class="pg-stage-shell">
                <div class="pg-stage" ref={stage} />
                {!question && <p class="pg-stage-empty">{pgText('stageEmpty')}</p>}
              </div>
            </section>

            <section class="pg-editor" aria-label={pgText('editPanel')}>
              {draft ? (
                <div class="pg-editor-form">
                  <EditorQuestionForm
                    question={draft}
                    onQuestionChange={updateDraft}
                    onFieldChange={updateDraftField}
                    onPayloadChange={updateDraftPayload}
                  />
                </div>
              ) : (
                <p class="pg-editor-empty">{pgText('chooseQuestion')}</p>
              )}
            </section>

            <section class="pg-result-summary" aria-label={pgText('testResult')}>
              <div class="pg-result-heading">
                <p class="pg-section-label">{pgText('testResult')}</p>
                {running ? (
                  <strong class="pg-result-state">{pgText('answering')}</strong>
                ) : status ? (
                  <strong class={`pg-result-state pg-result-state-${status.key}`}>{status.label}</strong>
                ) : (
                  <strong class="pg-result-state">{pgText('noResult')}</strong>
                )}
              </div>
              {result ? (
                <dl class="pg-result-metrics">
                  <div>
                    <dt>{pgText('score')}</dt>
                    <dd>{Math.round(result.score * 100)}%</dd>
                  </div>
                  <div>
                    <dt>{pgText('duration')}</dt>
                    <dd>
                      {(result.timeMs / 1000).toFixed(1)}
                      {pgText('seconds')}
                    </dd>
                  </div>
                  <div>
                    <dt>{pgText('attempts')}</dt>
                    <dd>
                      {result.attempts}
                      {pgText('times')}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p class="pg-result-help">{pgText('resultHelp')}</p>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

render(<App />, document.getElementById('playground')!);
