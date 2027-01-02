/**
 * メニュー：大きなカテゴリーボタンから、学習・図鑑・道具などの画面へ進む。
 * 操作：矢印で選択 / Z・Enter 決定 / X・Esc ひとつ戻る。
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type {
  MenuEntry,
  MenuHomeKey,
  MenuPartyMember,
  MenuTab,
  RoadmapNode,
  RoadmapViewModel,
} from '../../shared/menuModel';
import { t } from '../i18n';
import { GameIcon } from '../GameIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { playSfx } from '../sfx';
import { useModalFocus } from '../useModalFocus';
import { BagFootprint } from './BagFootprint';
import { DexToolbar, dexAreaGroups } from './DexToolbar';
import { DexTravelRecord } from './DexTravelRecord';
import { MenuPartyHp } from './MenuPartyHp';
import { MenuIcon } from '../MenuIcon';
import { MenuListRow, type MenuPick } from './MenuListRow';
import { initialMenuIndex } from './menuSelection';
import { RoadmapView } from './RoadmapView';
import { TreasurePager, TreasureDex } from './TreasureDex';
import { RoadmapAtlas } from './RoadmapAtlas';
import { RoadmapEntry, RoadmapEntryTitle } from './RoadmapEntry';
import { availableRoadmapSubjects } from '../../core/learning/subjectUnlocks';
import './field.css';
import './menu.css';
import './roadmap-entry.css';

export type { MenuEntry, MenuTab, RoadmapNode } from '../../shared/menuModel';
export interface MenuOverlayProps {
  tab: MenuTab;
  tabs: { key: MenuHomeKey; label: string; count?: string }[];
  entries: MenuEntry[];
  party?: readonly MenuPartyMember[];
  roadmap?: RoadmapNode[];
  /** 統合済みの純粋な表示モデル。Scene接続後はroadmap配列よりこちらを優先する。 */
  roadmapView?: RoadmapViewModel | ((bookshelfOnly: boolean) => RoadmapViewModel);
  /** 開発者向けの教材フィルタと未解放教科を表示する。 */
  developerMode?: boolean;
  /** リストの上に出す 行（そうびの タブの ステータス など） */
  summary?: string;
  empty: string;
  message: string | null;
  focusKey?: string;
  initialHome?: boolean;
  onTab: (tab: MenuTab) => void;
  onBag: () => void;
  onSkills?: () => void;
  onSettings: () => void;
  onAct: (key: string) => void;
  onRoadmapSelect: (unitId: string) => void;
  onSave: () => Promise<void>;
  onClose: () => void;
}

export function MenuOverlay({
  tab,
  tabs,
  entries,
  party = [],
  roadmap = [],
  roadmapView: roadmapSource,
  developerMode = false,
  summary,
  empty,
  message,
  focusKey,
  initialHome = true,
  onTab,
  onBag,
  onSkills,
  onSettings,
  onAct,
  onRoadmapSelect,
  onSave,
  onClose,
}: MenuOverlayProps) {
  const find = () => initialMenuIndex(tab, entries, { focusKey });
  const [sel, setSel] = useState(find);
  const [home, setHome] = useState(initialHome);
  const [atlasBook, setAtlasBook] = useState<{ subject?: string; grade?: number; focusKey?: string } | null>(
    !initialHome && tab === 'roadmap' && focusKey ? { focusKey } : null,
  );
  const [dexEntry, setDexEntry] = useState<string | null>(null);
  const dexScroll = useRef(0);
  const [dexGroup, setDexGroup] = useState('');
  const [homeSel, setHomeSel] = useState(() =>
    Math.max(
      0,
      tabs.findIndex((x) => x.key === tab),
    ),
  );
  const lastTab = useRef(tab);
  if (lastTab.current !== tab) {
    lastTab.current = tab;
    if (tab === 'monsters') setDexGroup('');
    setDexEntry(null);
    const k = find();
    if (k !== sel) setSel(k);
  }
  const isTreasure = tab === 'specialties';
  const isDex = tab === 'monsters' || isTreasure;
  const isMistakes = tab === 'mistakes';
  const dexColumns = isTreasure ? 1 : dexEntry ? 3 : 6;
  const groups = isDex ? dexAreaGroups(entries) : [];
  const activeGroup = groups.some(([id]) => id === dexGroup)
    ? dexGroup
    : isTreasure
      ? (entries.find((entry) => entry.treasureSet?.currentArea)?.group ?? groups[0]?.[0] ?? '')
      : '';
  const visibleEntries: typeof entries = [];
  const visibleIndexes: number[] = [];
  entries.forEach((entry, index) => {
    if (activeGroup && entry.group !== activeGroup) return;
    visibleEntries.push(entry);
    visibleIndexes.push(index);
  });
  const visibleSel = Math.max(0, visibleIndexes.indexOf(sel));
  const e = isDex
    ? visibleEntries.find((entry) => entry.key === dexEntry)
    : entries[Math.min(sel, entries.length - 1)];
  const listRef = useRef<HTMLUListElement>(null);
  const homeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalFocus(dialogRef, '.nq-menu-card', true, { preserveFocusedChild: true });

  useEffect(() => {
    if (home && !dialogRef.current?.contains(document.activeElement)) homeButtonRef.current?.focus();
  }, [home]);

  useLayoutEffect(() => {
    if (!home && tab === 'monsters')
      listRef.current?.querySelector('[data-menu-entry].nq-focus')?.scrollIntoView({ block: 'nearest' });
  }, [activeGroup, home, tab]);

  // 一覧を矢印で動かした時も、見た目の選択と実際のフォーカスを一致させる。
  useEffect(() => {
    if (
      home ||
      tab === 'roadmap' ||
      document.activeElement?.closest('.nq-dex-region, .nq-treasure-viewport[tabindex]:focus')
    )
      return;
    dialogRef.current
      ?.querySelector<HTMLButtonElement>('[data-menu-entry].nq-focus')
      ?.focus({ preventScroll: true });
  }, [activeGroup, home, sel, tab]);

  const pick = useCallback<MenuPick>(
    (k, ensureVisible = false) => {
      if (!entries[k]) return;
      setSel((current) => {
        if (k === current) return current;
        playSfx('move');
        if (ensureVisible)
          requestAnimationFrame(() =>
            listRef.current
              ?.querySelector<HTMLButtonElement>('[data-menu-entry].nq-focus')
              ?.scrollIntoView({ block: 'nearest' }),
          );
        return k;
      });
    },
    [entries],
  );
  const closeDex = () => {
    const restoreFocus = dialogRef.current?.querySelector('.nq-dex-info')?.contains(document.activeElement);
    setDexEntry(null);
    requestAnimationFrame(() => {
      if (listRef.current) listRef.current.scrollTop = dexScroll.current;
      if (restoreFocus)
        listRef.current
          ?.querySelector<HTMLButtonElement>('[data-menu-entry].nq-focus')
          ?.focus({ preventScroll: true });
    });
  };
  const activateDex = (index: number) => {
    const entry = entries[index];
    if (!entry) return;
    if (isTreasure) {
      setSel(index);
      playSfx('select');
      return;
    }
    if (dexEntry === entry.key) {
      closeDex();
      return;
    }
    if (!dexEntry) dexScroll.current = listRef.current?.scrollTop ?? 0;
    setSel(index);
    setDexEntry(entry.key);
    playSfx('select');
    requestAnimationFrame(() =>
      listRef.current?.querySelector('[aria-expanded="true"]')?.scrollIntoView({ block: 'nearest' }),
    );
  };
  const act = () => {
    if (isDex) {
      activateDex(visibleIndexes[visibleSel] ?? sel);
      return;
    }
    if (!e?.action?.ok) {
      playSfx('miss');
      return;
    }
    onAct(e.key);
  };
  const openTab = (index: number) => {
    const next = tabs[index];
    if (!next) return;
    playSfx('select');
    setHomeSel(index);
    if (next.key === 'skills') {
      onSkills?.();
      return;
    }
    if (next.key === 'party') {
      onBag();
      return;
    }
    setHome(false);
    if (next.key === 'roadmap') setAtlasBook(null);
    if (next.key !== tab) onTab(next.key);
  };
  const backToHome = () => {
    setDexEntry(null);
    playSfx('back');
    setHome(true);
  };
  const selectDexGroup = (group: string) => {
    if (tab === 'monsters' && activeGroup === group) return;
    const index = initialMenuIndex(tab, entries, { group });
    if (index < 0) return;
    playSfx('move');
    setDexEntry(null);
    if (listRef.current) listRef.current.scrollTop = 0;
    setDexGroup(group);
    setSel(index);
  };

  const actions = {
    activateDex,
    pick,
    act,
    openTab,
    backToHome,
    onClose,
    sel,
    n: entries.length,
    home,
    homeSel,
    isDex,
    dexColumns,
    closeDex: isDex && dexEntry ? closeDex : null,
    visibleIndexes,
    visibleSel,
  };
  const live = useRef(actions);
  live.current = actions;
  // Keep the callback stable so opening a model only updates the affected rows.
  const activateRow = useCallback((index: number) => live.current.activateDex(index), []);
  // Accept Escape on the first frame, without reusing the field button's opening key.
  useLayoutEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.defaultPrevented) return;
      if (ev.repeat && (/^(escape|[ix])$/i.test(ev.key) || (live.current.home && /^z$/i.test(ev.key))))
        return;
      if (ev.target instanceof Element && ev.target.closest('.nq-dex-region') && ev.key !== 'Escape') return;
      if (
        (ev.key === 'Enter' || ev.key === ' ') &&
        ev.target instanceof HTMLElement &&
        ev.target.closest('button, input, select, textarea, [contenteditable="true"]')
      )
        return;
      if (ev.target instanceof HTMLSelectElement) return;
      const L = live.current;
      if (L.home) {
        const moveHome = (delta: number) => {
          const next = (live.current.homeSel + delta + tabs.length) % tabs.length;
          live.current.homeSel = next;
          setHomeSel(next);
          dialogRef.current?.querySelectorAll<HTMLButtonElement>('.nq-menu-card')[next]?.focus();
        };
        switch (ev.key) {
          case 'ArrowLeft':
            moveHome(-1);
            playSfx('move');
            break;
          case 'ArrowRight':
            moveHome(1);
            playSfx('move');
            break;
          case 'ArrowUp':
            moveHome(-1);
            playSfx('move');
            break;
          case 'ArrowDown':
            moveHome(1);
            playSfx('move');
            break;
          case 'Enter':
          case ' ':
          case 'z':
          case 'Z':
            if (ev.target instanceof HTMLButtonElement && dialogRef.current?.contains(ev.target))
              ev.target.click();
            else L.openTab(L.homeSel);
            break;
          case 'Escape':
          case 'x':
          case 'X':
          case 'i':
          case 'I':
            L.onClose();
            break;
          default:
            return;
        }
        ev.preventDefault();
        return;
      }
      switch (ev.key) {
        case 'ArrowUp':
        case 'ArrowDown': {
          const direction = ev.key === 'ArrowUp' ? -1 : 1;
          const count = L.visibleIndexes.length;
          if (L.isDex && count)
            L.pick(
              L.visibleIndexes[(L.visibleSel + direction * (L.dexColumns % count) + count) % count]!,
              true,
            );
          else if (L.n) L.pick((L.sel + direction + L.n) % L.n, true);
          break;
        }
        case 'ArrowLeft':
          if (L.isDex && L.visibleIndexes.length)
            L.pick(
              L.visibleIndexes[(L.visibleSel - 1 + L.visibleIndexes.length) % L.visibleIndexes.length]!,
              true,
            );
          break;
        case 'ArrowRight':
          if (L.isDex && L.visibleIndexes.length)
            L.pick(L.visibleIndexes[(L.visibleSel + 1) % L.visibleIndexes.length]!, true);
          break;
        case 'Enter':
        case ' ':
        case 'z':
        case 'Z':
          if (L.isDex && ev.repeat) break;
          if (/^z$/i.test(ev.key) && ev.target === dialogRef.current?.querySelector('.nq-menu-back'))
            L.backToHome();
          else L.act();
          break;
        case 'Escape':
        case 'x':
        case 'X':
          if (L.closeDex) L.closeDex();
          else L.backToHome();
          break;
        case 'i':
        case 'I':
          L.onClose();
          break;
        default:
          return;
      }
      ev.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const source = !home && tab === 'roadmap' ? roadmapSource : undefined;
  const showLearningEntry = (typeof source === 'function' || Boolean(source?.atlas)) && !atlasBook;
  const roadmapView = useMemo(
    () => (typeof source === 'function' ? source(showLearningEntry) : source),
    [source, showLearningEntry],
  );
  const atlasProgress = roadmapView?.atlas;
  const windowStyle = home
    ? 'nq-menu-drawer'
    : isTreasure
      ? 'nq-treasure-window'
      : showLearningEntry
        ? 'nq-learning-entry-window'
        : '';
  const showMonsterDexTitle = !home && tab === 'monsters';
  const section = tabs.find((x) => x.key === tab);
  return (
    <div
      class={home ? 'nq-wmap nq-menu-drawer-layer' : 'nq-wmap'}
      onClick={isDex && dexEntry && !home ? closeDex : onClose}
    >
      <div
        ref={dialogRef}
        class={`nq-win nq-wmap-box nq-menu-box ${windowStyle}`}
        role="dialog"
        aria-modal="true"
        aria-label={showLearningEntry ? displayText(t('field.learningEntryTitle')) : t('field.menu')}
        tabindex={-1}
        onClick={(ev) => {
          ev.stopPropagation();
          if (
            isDex &&
            dexEntry &&
            ev.target instanceof Element &&
            !ev.target.closest('button, .nq-dex-region, .nq-dex-info')
          )
            closeDex();
        }}
      >
        {(home || !atlasProgress || showLearningEntry) && (
          <div class="nq-menu-head">
            {showLearningEntry ? (
              <RoadmapEntryTitle />
            ) : (
              <>
                <span class="nq-menu-title">
                  <MenuIcon name={showMonsterDexTitle ? 'monsters' : 'menu'} size={24} />
                  <RubyLabel text={t(showMonsterDexTitle ? 'field.monsterDexTitle' : 'field.menu')} />
                </span>
                {!home && !showMonsterDexTitle && section && (
                  <span class="nq-menu-section-title">
                    <MenuIcon name={section.key} size={18} />
                    <RubyLabel text={section.label} />
                  </span>
                )}
              </>
            )}
            {showMonsterDexTitle && (
              <DexToolbar groups={groups} activeGroup={activeGroup} onSelectArea={selectDexGroup} />
            )}
            {home ? (
              <button key="close" type="button" class="nq-back nq-menu-close" onClick={onClose}>
                × {t('ui.close')}
              </button>
            ) : (
              <button key="back" type="button" class="nq-back nq-menu-back" onClick={backToHome}>
                ← {t('ui.back')}
              </button>
            )}
          </div>
        )}
        {home ? (
          <>
            <MenuPartyHp members={party} />
            <div class="nq-menu-home" role="group" aria-label={t('field.menu')}>
              {tabs.map((x, index) => (
                <button
                  key={x.key}
                  ref={index === homeSel ? homeButtonRef : undefined}
                  type="button"
                  class={`nq-menu-card nq-menu-card-${x.key} ${index === homeSel ? 'nq-focus' : ''}`}
                  onPointerEnter={(event) => event.currentTarget.focus()}
                  onFocus={() => setHomeSel(index)}
                  onClick={() => openTab(index)}
                >
                  <span class="nq-menu-card-icon">
                    <MenuIcon name={x.key} />
                  </span>
                  {x.key === 'party' && x.label.includes('・') ? (
                    <span class="nq-menu-card-label" aria-label={displayText(x.label)}>
                      <span aria-hidden="true">{displayText(x.label).split('・')[0]}・</span>
                      <span aria-hidden="true">{displayText(x.label).split('・').slice(1).join('・')}</span>
                    </span>
                  ) : (
                    <RubyLabel text={x.label} class="nq-menu-card-label" />
                  )}
                  {x.count && Number(x.count) > 0 && <span class="nq-menu-card-count">{x.count}</span>}
                </button>
              ))}
            </div>
            <div class="nq-menu-footer">
              <button type="button" class="nq-opt nq-menu-save" onClick={() => void onSave()}>
                <MenuIcon name="save" size={24} /> {t('menu.save')}
              </button>
              <button
                type="button"
                class="nq-opt nq-menu-settings"
                aria-label={displayText(t('field.settingsMenu'))}
                onClick={onSettings}
              >
                <span class="nq-settings-gear" aria-hidden="true">
                  ⚙
                </span>
              </button>
            </div>
          </>
        ) : showLearningEntry ? (
          <RoadmapEntry
            nodes={roadmapView?.nodes ?? roadmap}
            available={availableRoadmapSubjects(roadmapView?.nodes ?? roadmap, developerMode)}
            onOpen={(subject, grade) => setAtlasBook({ subject, grade })}
          />
        ) : atlasProgress ? (
          <RoadmapAtlas
            nodes={roadmapView?.nodes ?? roadmap}
            progress={atlasProgress}
            developerMode={developerMode}
            focusKey={atlasBook?.focusKey}
            selectedSubject={atlasBook?.subject}
            initialGrade={atlasBook?.grade}
            onClose={() => setAtlasBook(null)}
            onUnit={(node) => onRoadmapSelect(node.id)}
          />
        ) : tab === 'roadmap' ? (
          <RoadmapView
            nodes={roadmapView?.nodes ?? roadmap}
            onSelect={onRoadmapSelect}
            developerMode={developerMode}
            initialUnitId={focusKey}
          />
        ) : (
          <>
            {isTreasure ? (
              <TreasurePager
                areas={groups}
                area={activeGroup}
                onChange={selectDexGroup}
                renderPage={(id, active) => (
                  <TreasureDex
                    entries={active ? visibleEntries : entries.filter((entry) => entry.group === id)}
                    selected={active ? visibleSel : 0}
                    onSelect={(index) => activateDex(visibleIndexes[index] ?? sel)}
                    listRef={active ? listRef : undefined}
                    empty={empty}
                  />
                )}
              />
            ) : (
              <div class={`nq-menu-body ${isDex ? 'nq-dex-body' : isMistakes ? 'nq-mistake-menu' : ''}`}>
                <div class="nq-wmap-left">
                  {summary && <RubyLabel text={summary} class="nq-menu-summary" as="p" />}
                  {entries.length ? (
                    <ul
                      class={`nq-party-list nq-town-list ${isDex ? 'nq-dex-grid nq-dex-numbered' : ''} ${isMistakes ? 'nq-mistake-list' : ''}`}
                      ref={listRef}
                    >
                      {visibleEntries.map((x, i) => {
                        const k = visibleIndexes[i]!;
                        return (
                          <MenuListRow
                            key={x.key}
                            entry={x}
                            index={k}
                            selected={k === sel}
                            compactMeta={isMistakes}
                            numberOnly={isDex}
                            onPick={pick}
                            onActivate={isDex ? activateRow : undefined}
                            expanded={isDex ? x.key === dexEntry : undefined}
                          />
                        );
                      })}
                    </ul>
                  ) : (
                    <RubyLabel text={empty} class="nq-town-empty" as="p" />
                  )}
                </div>

                {(!isDex || e) && (
                  <div class="nq-wmap-right">
                    {message && <RubyLabel text={message} class="nq-party-msg" as="p" />}
                    {e &&
                      (e.monsterRecord ? (
                        <DexTravelRecord
                          entry={e}
                          entries={entries}
                          onClose={closeDex}
                          onSelect={(index) => {
                            const form = entries[index];
                            if (!form || form.key === dexEntry) return;
                            if (activeGroup !== '') setDexGroup(form.group ?? '');
                            activateDex(index);
                          }}
                        />
                      ) : (
                        <div
                          class={`nq-wmap-info nq-party-info ${isDex ? 'nq-dex-info' : ''} ${isMistakes ? 'nq-mistake-info' : ''}`}
                        >
                          {isDex && (
                            <div class="nq-dex-record-head">
                              <RubyLabel text={e.right ?? ''} />
                              <button type="button" class="nq-back" onClick={closeDex}>
                                × {t('ui.close')}
                              </button>
                            </div>
                          )}
                          <div class="nq-party-head">
                            {!isMistakes && <MenuEntryArt entry={e} />}
                            <div class="nq-party-who">
                              <div class="nq-dex-name-row">
                                <RubyLabel text={e.name} class="nq-party-name" />
                                {e.bagSize && <BagFootprint size={e.bagSize} />}
                              </div>
                              {e.detailIndex && <span class="nq-menu-detail-count">{e.detailIndex}</span>}
                              {e.sub && <RubyLabel text={e.sub} class="nq-party-sub" />}
                            </div>
                          </div>
                          <ul class="nq-town-lines">
                            {e.lines.map((l, i) => (
                              <li key={i}>
                                <RubyLabel text={l} />
                              </li>
                            ))}
                          </ul>
                          {e.blurb && <RubyLabel text={e.blurb} class="nq-party-blurb" as="p" />}
                        </div>
                      ))}
                    {e?.action && (
                      <div class="nq-wmap-foot nq-party-foot">
                        <button
                          type="button"
                          class={`nq-opt nq-wmap-go ${e.action.ok ? 'nq-party-evolve-ok' : ''}`}
                          disabled={!e.action.ok}
                          onClick={act}
                        >
                          <RubyLabel text={e.action.label} />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function MenuEntryArt({ entry }: { entry: MenuEntry }) {
  const pic = entry.art ?? entry.icon ?? entry.getIcon?.();
  return (
    <div class={`nq-party-art ${entry.known ? '' : 'nq-menu-unknown-art'}`}>
      {pic ? <img src={pic} alt="" /> : <GameIcon name="star-off" scale={6} />}
    </div>
  );
}
