/**
 * メニュー：大きなカテゴリーボタンから、学習・図鑑・道具などの画面へ進む。
 * ロジックは持たない（中身は Overworld が GameState と content から作って渡す）。
 * 操作：矢印で選択 / Z・Enter 決定 / X・Esc ひとつ戻る。
 */
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type {
  MenuEntry,
  MenuHomeKey,
  MenuPartyMember,
  MenuTab,
  RoadmapNode,
  RoadmapViewModel,
} from '../../shared/menuModel';
import { t } from '../i18n';
import { PixelIcon } from '../PixelIcon';
import { RubyLabel } from '../RubyLabel';
import { displayText } from '../ruby';
import { playSfx } from '../sfx';
import { useModalFocus } from '../useModalFocus';
import { DexRegionPicker } from './DexRegionPicker';
import { DexTravelRecord } from './DexTravelRecord';
import { MenuPartyHp } from './MenuPartyHp';
import { MenuCategoryIcon } from './MenuCategoryIcon';
import { MenuListRow, type MenuPick } from './MenuListRow';
import { RoadmapView } from './RoadmapView';
import { TreasureDex } from './TreasureDex';
import { RoadmapAtlas } from './RoadmapAtlas';
import { RoadmapEntry } from './RoadmapEntry';
import { availableRoadmapSubjects } from '../../core/learning/subjectUnlocks';
import './field.css';
import './menu.css';

export type { MenuEntry, MenuTab, RoadmapNode } from '../../shared/menuModel';

export interface MenuOverlayProps {
  tab: MenuTab;
  /** group があると、その なかまの さいしょの タブの 前に 小さな 見出し（「ずかん」）を出す */
  tabs: { key: MenuHomeKey; label: string; icon: string; count?: string; group?: string }[];
  entries: MenuEntry[];
  party?: readonly MenuPartyMember[];
  roadmap?: RoadmapNode[];
  /** 統合済みの純粋な表示モデル。Scene接続後はroadmap配列よりこちらを優先する。 */
  roadmapView?: RoadmapViewModel;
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
  onParent: () => void;
  onClose: () => void;
}

export function MenuOverlay({
  tab,
  tabs,
  entries,
  party = [],
  roadmap = [],
  roadmapView,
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
  onParent,
  onClose,
}: MenuOverlayProps) {
  const find = () =>
    Math.max(
      0,
      entries.findIndex((e) => e.key === focusKey),
    );
  const [sel, setSel] = useState(find);
  const [home, setHome] = useState(initialHome);
  const [atlasSubject, setAtlasSubject] = useState<string | null>(null);
  const [dexEntry, setDexEntry] = useState<string | null>(null);
  const dexScroll = useRef(0);
  const [dexGroup, setDexGroup] = useState('');
  const [homeSel, setHomeSel] = useState(() =>
    Math.max(
      0,
      tabs.findIndex((x) => x.key === tab),
    ),
  );
  // タブが かわったら いちばん上（か focusKey）から
  const lastTab = useRef(tab);
  if (lastTab.current !== tab) {
    lastTab.current = tab;
    setDexEntry(null);
    const k = find();
    if (k !== sel) setSel(k);
  }
  const isTreasure = tab === 'specialties';
  const isDex = tab === 'monsters' || isTreasure;
  const isMistakes = tab === 'mistakes';
  const dexColumns = isTreasure ? 1 : dexEntry ? 3 : 6;
  const groups = isDex
    ? [
        ...new Map(
          entries.filter((entry) => entry.group).map((entry) => [entry.group!, entry.groupLabel!]),
        ).entries(),
      ]
    : [];
  const activeGroup = groups.some(([id]) => id === dexGroup)
    ? dexGroup
    : isTreasure
      ? (groups[0]?.[0] ?? '')
      : '';
  const visibleEntries = activeGroup ? entries.filter((entry) => entry.group === activeGroup) : entries;
  const visibleIndexes = visibleEntries.map((entry) => entries.indexOf(entry));
  const visibleSel = Math.max(0, visibleIndexes.indexOf(sel));
  const e = isDex
    ? visibleEntries.find((entry) => entry.key === dexEntry)
    : entries[Math.min(sel, entries.length - 1)];
  const listRef = useRef<HTMLUListElement>(null);
  const homeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalFocus(dialogRef, '.nq-menu-card');

  useEffect(() => {
    if (home) homeButtonRef.current?.focus();
  }, [home]);

  // 一覧を矢印で動かした時も、見た目の選択と実際のフォーカスを一致させる。
  useEffect(() => {
    if (home || tab === 'roadmap' || document.activeElement?.closest('.nq-dex-region, .nq-dex-region-select'))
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
  const tabIdx = tabs.findIndex((x) => x.key === (tab === 'specialties' ? 'monsters' : tab));
  const openTab = (index: number) => {
    const next = tabs[index];
    if (!next) return;
    playSfx('select');
    setHomeSel(index);
    if (next.key === 'settings') {
      onSettings();
      return;
    }
    if (next.key === 'skills') {
      onSkills?.();
      return;
    }
    if (next.key === 'party') {
      onBag();
      return;
    }
    setHome(false);
    if (next.key === 'roadmap') setAtlasSubject(null);
    if (next.key !== tab) onTab(next.key);
  };
  const backToHome = () => {
    setDexEntry(null);
    playSfx('back');
    setHome(true);
  };
  const selectDexGroup = (group: string) => {
    const index = group ? entries.findIndex((entry) => entry.group === group) : 0;
    if (index < 0) return;
    playSfx('move');
    setDexEntry(null);
    if (listRef.current) listRef.current.scrollTop = 0;
    setDexGroup(group);
    setSel(index);
  };

  const live = useRef({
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
  });
  live.current = {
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
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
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
            L.openTab(L.homeSel);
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
          if (L.isDex && L.visibleIndexes.length)
            L.pick(
              L.visibleIndexes[
                (L.visibleSel - (L.dexColumns % L.visibleIndexes.length) + L.visibleIndexes.length) %
                  L.visibleIndexes.length
              ]!,
              true,
            );
          else if (L.n) L.pick((L.sel - 1 + L.n) % L.n, true);
          break;
        case 'ArrowDown':
          if (L.isDex && L.visibleIndexes.length)
            L.pick(L.visibleIndexes[(L.visibleSel + L.dexColumns) % L.visibleIndexes.length]!, true);
          else if (L.n) L.pick((L.sel + 1) % L.n, true);
          break;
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
          L.act();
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

  const pic = e?.art ?? e?.icon ?? e?.getIcon?.();
  const atlasProgress = tab === 'roadmap' ? roadmapView?.atlas : undefined;
  return (
    <div
      class={home ? 'nq-wmap nq-menu-drawer-layer' : 'nq-wmap'}
      onClick={isDex && dexEntry && !home ? closeDex : onClose}
    >
      <div
        ref={dialogRef}
        class={`nq-win nq-wmap-box nq-menu-box${home ? ' nq-menu-drawer' : isTreasure ? ' nq-treasure-window' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t('field.menu')}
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
        {(home || !atlasProgress || (!atlasSubject && !focusKey && !developerMode)) && (
          <div class="nq-menu-head">
            <span class="nq-menu-title">
              <PixelIcon name="cmd-item" scale={2} />
              {t('field.menu')}
            </span>
            {!home && (
              <span class="nq-menu-section-title">
                <PixelIcon name={tabs[tabIdx]?.icon ?? 'star'} scale={1} />
                <RubyLabel text={tabs[tabIdx]?.label ?? ''} />
              </span>
            )}
            {home ? (
              <button type="button" class="nq-back nq-menu-close" onClick={onClose}>
                × {t('ui.close')}
              </button>
            ) : (
              <button type="button" class="nq-back nq-menu-back" onClick={backToHome}>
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
                    <MenuCategoryIcon name={x.key} />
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
                <MenuCategoryIcon name="save" /> {t('menu.save')}
              </button>
              <button type="button" class="nq-opt nq-parent-open" onClick={onParent}>
                <MenuCategoryIcon name="parent" /> {t('menu.parent')}
              </button>
            </div>
          </>
        ) : atlasProgress && !atlasSubject && !focusKey && !developerMode ? (
          <RoadmapEntry
            nodes={roadmapView?.nodes ?? roadmap}
            available={availableRoadmapSubjects(roadmapView?.nodes ?? roadmap, developerMode)}
            onOpen={setAtlasSubject}
            onContinue={onRoadmapSelect}
          />
        ) : atlasProgress ? (
          <RoadmapAtlas
            nodes={roadmapView?.nodes ?? roadmap}
            progress={atlasProgress}
            developerMode={developerMode}
            focusKey={focusKey}
            selectedSubject={atlasSubject ?? undefined}
            onClose={() => {
              setAtlasSubject(null);
              if (focusKey || developerMode) backToHome();
            }}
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
            {isDex && (
              <div class="nq-dex-toolbar">
                <div class="nq-menu-subtabs" role="group" aria-label={t('field.dexGroup')}>
                  <button
                    type="button"
                    class={`nq-opt ${tab === 'monsters' ? 'nq-focus' : ''}`}
                    aria-pressed={tab === 'monsters'}
                    onClick={() => onTab('monsters')}
                  >
                    {t('field.tabMonsters')}
                  </button>
                  <button
                    type="button"
                    class={`nq-opt ${tab === 'specialties' ? 'nq-focus' : ''}`}
                    aria-label={displayText(t('field.tabSpecialties'))}
                    aria-pressed={tab === 'specialties'}
                    onClick={() => onTab('specialties')}
                  >
                    <RubyLabel text={t('field.tabSpecialties')} />
                  </button>
                </div>
                {groups.length > 0 &&
                  (isTreasure ? (
                    <select
                      class="nq-dex-region-select"
                      aria-label={displayText(t('field.treasureArea'))}
                      value={activeGroup}
                      onChange={(event) => selectDexGroup(event.currentTarget.value)}
                    >
                      {groups.map(([id, label]) => (
                        <option key={id} value={id}>
                          {displayText(label)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <DexRegionPicker groups={groups} value={activeGroup} onSelect={selectDexGroup} />
                  ))}
              </div>
            )}
            {isTreasure ? (
              <TreasureDex
                entries={visibleEntries}
                selected={visibleSel}
                onSelect={(index) => activateDex(visibleIndexes[index] ?? sel)}
                listRef={listRef}
                summary={summary}
                empty={empty}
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
                      {visibleEntries.map((x) => {
                        const k = entries.indexOf(x);
                        return (
                          <MenuListRow
                            key={x.key}
                            entry={x}
                            index={k}
                            selected={k === sel}
                            compactMeta={isMistakes}
                            numberOnly={isDex}
                            onPick={pick}
                            onActivate={isDex ? activateDex : undefined}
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
                          pic={pic}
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
                            <div class={`nq-party-art ${e.known ? '' : 'nq-menu-unknown-art'}`}>
                              {pic ? <img src={pic} alt="" /> : <PixelIcon name="star-off" scale={6} />}
                            </div>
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

function BagFootprint({ size }: { size: { w: number; h: number } }) {
  const count = size.w * size.h;
  return (
    <span
      class={`nq-dex-bag-size nq-dex-bag-${size.w}x${size.h}`}
      aria-label={t('field.bagCost', { n: count })}
    >
      <span class="nq-dex-bag-cells" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <i key={index} />
        ))}
      </span>
    </span>
  );
}
