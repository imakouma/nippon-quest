import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { MenuOverlay, type MenuTab, type RoadmapNode } from '../../src/ui/field/MenuOverlay';
import { layoutRoadmapNodes } from '../../src/scenes/overworld/roadmapLayout';
import { menuTabs } from '../../src/scenes/overworld/menuEntries';
import { useTerrain } from '../../src/ui/field/journalMapTerrain';
import { RubyLabel } from '../../src/ui/RubyLabel';
import { displayText } from '../../src/ui/ruby';
import { t } from '../../src/ui/i18n';
import { useModalFocus } from '../../src/ui/useModalFocus';
import units from '../../content/units.json';
import world from '../../content/world/japan.json';
import area from '../../content/prefectures/aomori.json';
import boss from '../../content/monsters/tohoku-boss-rokufuyu.json';
import labels from './content/ja.json';
import { base, nearbyPlace, regionName } from './field';
import { party, TrialBag, TrialSkills } from './party';
import type { Orbit, Point } from './walk';

export type Screen = 'field' | 'menu' | 'map' | 'sign' | 'settings' | 'save' | 'bag' | 'skills' | 'unit';
interface Props {
  screen: Screen;
  show: (screen: Screen) => void;
  tile: Point;
  orbit: Orbit;
  grid: boolean;
  toggleGrid: () => void;
  remember: () => void;
  restore?: () => void;
}

function Panel({
  title,
  children,
  close,
  back,
}: {
  title: string;
  children: ComponentChildren;
  close: () => void;
  back?: boolean;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  useModalFocus(dialog);
  // Accept a quick dismissal as soon as the panel exists, even on a slow frame.
  useLayoutEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat || !['Escape', 'KeyX', 'KeyI', 'KeyM'].includes(e.code)) return;
      e.preventDefault();
      close();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [close]);
  return (
    <div class="nq-wmap trial-layer" onClick={close}>
      <div
        class="nq-win trial-panel"
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label={displayText(title)}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="nq-menu-head">
          <RubyLabel class="nq-menu-title" text={title} />
          <button class="nq-back" onClick={close}>
            {back ? '← ' + t('ui.back') : '× ' + t('ui.close')}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const regionalBoss = world.islands.find((region) => region.id === area.island)?.bossId;
const bossBattle =
  regionalBoss === boss.id ? `/?${new URLSearchParams({ debug: 'battle', enemy: boss.id })}` : undefined;

function FieldPlan({ tile }: { tile: Point }) {
  const { width, tiles, key } = base;
  const height = tiles.length / width;
  const ref = useTerrain({ width, height, tiles, key, hero: null, region: null, marks: [] }, 1);
  const left = (100 * (tile.x + 0.5)) / width;
  const top = (100 * (tile.z + 0.5)) / height;
  return (
    <>
      {bossBattle && (
        <a class="nq-opt trial-boss-link" href={bossBattle} target="_blank" rel="noopener">
          <RubyLabel text={labels.regionalBoss} />
          <RubyLabel text={boss.name} />
        </a>
      )}
      <div class="field-plan">
        <canvas ref={ref} aria-label={labels.location} />
        <span class="nq-mini-hero" style={{ left: left + '%', top: top + '%' }} />
      </div>
      <RubyLabel text={labels.mapHint} />
    </>
  );
}

function trialUnits(): RoadmapNode[] {
  const nodes: RoadmapNode[] = units
    .filter((u) => u.grade === 1 && u.courseKind !== 'supplementary')
    .map(({ id, name, subject, grade }) => ({
      id,
      name,
      subject,
      grade,
      subjectLabel: t('subjects.' + subject),
      mastery: 0,
      attempts: 0,
      retention: 0,
      prerequisiteIds: [],
      x: 0,
      y: 0,
      visibility: 'revealed',
      state: 'open',
    }));
  layoutRoadmapNodes(nodes);
  return nodes;
}

export function TrialMenu({ screen, show, tile, orbit, grid, toggleGrid, remember, restore }: Props) {
  const roadmap = useMemo(trialUnits, []);
  const [tab, setTab] = useState<MenuTab>('roadmap');
  const [saved, setSaved] = useState(false);
  const [unit, setUnit] = useState('');
  const close = () => show('field');
  const back = () => show('menu');
  if (screen === 'skills') return <TrialSkills onClose={back} />;
  if (screen === 'bag') return <TrialBag onClose={back} />;
  if (screen === 'sign') {
    const place = nearbyPlace(tile);
    return (
      <Panel title={place?.name ?? labels.area} close={close}>
        <RubyLabel text={place?.detail ?? regionName(tile)} />
      </Panel>
    );
  }
  if (screen === 'map')
    return (
      <Panel title={labels.location} close={close}>
        <FieldPlan tile={tile} />
      </Panel>
    );
  if (screen === 'unit')
    return (
      <Panel title={unit} close={back} back>
        <RubyLabel text={labels.unitNote} />
      </Panel>
    );
  if (screen === 'save')
    return (
      <Panel title={t('menu.save')} close={back} back>
        <span role="status">
          <RubyLabel text={saved ? labels.remembered : labels.saveHint} />
        </span>
        <button
          class="nq-opt"
          onClick={() => {
            remember();
            setSaved(true);
          }}
        >
          <RubyLabel text={labels.remember} />
        </button>
        {restore && (
          <button class="nq-opt" onClick={restore}>
            <RubyLabel text={labels.return} />
          </button>
        )}
      </Panel>
    );
  if (screen === 'settings') {
    const turn = (n: number) => {
      if (n) orbit.turn(n);
      else orbit.home();
      close();
    };
    return (
      <Panel title={t('field.settingsMenu')} close={back} back>
        <RubyLabel text={labels.swipe} />
        <div class="trial-views">
          <button class="nq-opt" onClick={() => turn(-1)}>
            <RubyLabel text={labels.leftView} />
          </button>
          <button class="nq-opt" onClick={() => turn(1)}>
            <RubyLabel text={labels.rightView} />
          </button>
        </div>
        <button class="nq-opt" onClick={() => turn(0)}>
          <RubyLabel text={labels.homeView} />
        </button>
        <button class="nq-opt" aria-pressed={grid} onClick={toggleGrid}>
          <RubyLabel text={labels.grid} />
          {grid ? ' ✓' : ''}
        </button>
      </Panel>
    );
  }
  const empty = tab === 'mistakes' ? t('field.mistakeEmpty') : t('field.dexEmpty');
  return (
    <MenuOverlay
      tab={tab}
      tabs={menuTabs(0)}
      party={party}
      entries={[]}
      empty={empty}
      message={null}
      roadmap={roadmap}
      onRoadmapSelect={(id) => {
        setUnit(roadmap.find((u) => u.id === id)?.name ?? t('field.tabRoadmap'));
        show('unit');
      }}
      onTab={setTab}
      onAct={() => {}}
      onClose={close}
      onSkills={() => show('skills')}
      onBag={() => show('bag')}
      onSettings={() => show('settings')}
      onSave={async () => {
        setSaved(false);
        show('save');
      }}
    />
  );
}
