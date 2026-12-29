import { isWalkDungeon, type DungeonId } from '../../src/shared/walkDungeons';
import dungeons from './content/dungeons.json';
import { isWalkTown, townRoute } from '../../src/shared/walkTowns';
import northernRooms from './content/northernRooms.json';
import townLabels from './content/appleTown.json';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { MenuOverlay, type MenuTab } from '../../src/ui/field/MenuOverlay';
import { buildRuntimeRoadmapViewModel } from '../../src/scenes/overworld/roadmap';
import { buildMenuView, menuTabs } from '../../src/scenes/overworld/menuEntries';
import { bundledFetchReader, loadContent, type ContentIndex } from '../../src/core/content/loader';
import { unitSchema } from '../../src/core/content/schemas';
import { monsterMenuArtUrl } from '../../src/rendering/menuArt';
import { MistakeNotebook } from '../../src/ui/field/MistakeNotebook';
import { QuestionBank } from '../../src/questions/engine/bank';
import { useTerrain } from '../../src/ui/field/journalMapTerrain';
import { RubyLabel } from '../../src/ui/RubyLabel';
import { displayText } from '../../src/ui/ruby';
import { t } from '../../src/ui/i18n';
import { useModalFocus } from '../../src/ui/useModalFocus';
import units from '../../content/units.json';
import world from '../../content/world/japan.json';
import { areas, regionIds, routeFor, travelGroup, travelGroups } from './regions';
import boss from '../../content/monsters/tohoku-boss-rokufuyu.json';
import labels from './content/ja.json';
import { area, regionId, base, nearbyPlace, regionName } from './field';
import { party, trialGame, TrialBag, TrialSkills } from './party';
import type { Orbit, Point } from './walk';

export type Screen = 'field' | 'menu' | 'map' | 'sign' | 'settings' | 'save' | 'bag' | 'skills' | 'unit';
interface Props {
  reward?: string;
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
  action,
  close,
  back,
}: {
  title: string;
  children: ComponentChildren;
  action?: ComponentChildren;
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
          {action}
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

const mapTitle = labels.location.replace('{area}', area.name);

function DungeonLink({ id }: { id: DungeonId }) {
  return (
    <a class="nq-opt" href={'?dungeon=' + id}>
      <RubyLabel text={northernRooms.to.replace('{place}', dungeons[id].name)} />
    </a>
  );
}

function FieldPlan({ tile }: { tile: Point }) {
  const [group, setGroup] = useState(travelGroup(regionId));
  const destinations = regionIds.filter((id) => travelGroup(id) === group);
  const { width, tiles, key } = base;
  const height = tiles.length / width;
  const ref = useTerrain({ width, height, tiles, key, hero: null, region: null, marks: [] }, 1);
  // Keep individual islands legible on long charts. The strip below shows the entire chain.
  const span = width > height * 2.5 ? Math.round(height * 1.5) : width;
  const start = Math.min(width - span, Math.max(0, Math.round(tile.x - span / 2)));
  const overview = useTerrain({ width, height, tiles, key, hero: null, region: null, marks: [] }, 1);
  const left = (100 * (tile.x - start + 0.5)) / span;
  const top = (100 * (tile.z + 0.5)) / height;
  return (
    <div class="travel-layout">
      <div class="travel-chart">
        <div class="travel-plans">
          <div
            class="field-plan"
            style={{ aspectRatio: span + '/' + height, maxWidth: 'calc(51cqh * ' + span / height + ')' }}
          >
            <canvas
              ref={ref}
              aria-label={displayText(mapTitle)}
              style={{ width: (100 * width) / span + '%', marginLeft: (-100 * start) / span + '%' }}
            />
            <span class="nq-mini-hero" style={{ left: left + '%', top: top + '%' }} />
          </div>
          {span < width && (
            <div class="island-strip" aria-hidden="true">
              <canvas ref={overview} />
              <span style={{ left: (100 * start) / width + '%', width: (100 * span) / width + '%' }} />
            </div>
          )}
        </div>
        <RubyLabel text={labels.mapHint} />
      </div>
      <nav class="travel-routes" data-group={group} aria-label={displayText(labels.destinations)}>
        <div class="travel-groups">
          {travelGroups.map((key) => (
            <button
              type="button"
              key={key}
              class="nq-opt"
              data-group={key}
              aria-pressed={group === key}
              onClick={() => setGroup(key)}
            >
              <RubyLabel text={labels[key]} />
            </button>
          ))}
        </div>
        {destinations.map((id) =>
          id === regionId ? (
            <span class="nq-opt" key={id} aria-current="location">
              <RubyLabel text={areas[id].area.name} />
            </span>
          ) : (
            <a key={id} class="nq-opt" href={routeFor(id)}>
              <RubyLabel text={areas[id].area.name} />
            </a>
          ),
        )}
        {group === travelGroup(regionId) && isWalkTown(regionId) && (
          <a class="nq-opt" href={townRoute(regionId)}>
            <RubyLabel
              text={
                regionId !== 'aomori' ? northernRooms.to.replace('{place}', area.town.name) : townLabels.visit
              }
            />
          </a>
        )}
        {group === travelGroup(regionId) && isWalkDungeon(regionId) && <DungeonLink id={regionId} />}
        {bossBattle && group === 'north' && (
          <a class="nq-opt trial-boss-link" href={bossBattle} target="_blank" rel="noopener">
            <RubyLabel text={labels.regionalBoss} />
            <RubyLabel text={boss.name} />
          </a>
        )}
      </nav>
    </div>
  );
}

const roadmapUnits = new Map(
  units.map((source) => {
    const unit = unitSchema.parse(source);
    return [unit.id, unit] as const;
  }),
);

function trialRoadmap(bookshelfOnly: boolean) {
  return buildRuntimeRoadmapViewModel({
    content: { units: roadmapUnits },
    game: trialGame,
    bookshelfOnly,
    revealAll: false,
    now: Date.now(),
    subjectLabel: (subject) => t(`subjects.${subject}`),
  });
}

const trialQuestionBank = new QuestionBank();
let contentRequest: Promise<ContentIndex> | undefined;
function loadTrialContent() {
  return (contentRequest ??= loadContent(bundledFetchReader(import.meta.env.BASE_URL + 'content')).catch(
    (error: unknown) => {
      contentRequest = undefined;
      throw error;
    },
  ));
}

export function TrialMenu({ screen, reward, show, tile, orbit, grid, toggleGrid, remember, restore }: Props) {
  const [catalog, setCatalog] = useState<ContentIndex>();
  const [catalogFailed, setCatalogFailed] = useState(false);
  const [focusUnit, setFocusUnit] = useState<string>();
  const [tab, setTab] = useState<MenuTab>('roadmap');
  const wantsCatalog = screen === 'menu' && (tab === 'monsters' || tab === 'specialties');
  const needsContent = wantsCatalog || (screen === 'menu' && tab === 'mistakes');
  useEffect(() => {
    if (!needsContent || catalog) return;
    let current = true;
    setCatalogFailed(false);
    void loadTrialContent().then(
      (content) => {
        if (current) setCatalog(content);
      },
      () => {
        if (current) setCatalogFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [needsContent, catalog]);
  const catalogView = useMemo(
    () =>
      catalog && wantsCatalog
        ? buildMenuView({
            content: catalog,
            game: trialGame,
            tab,
            getStats: () => trialGame.player.baseStats,
            revealAll: false,
            heroArt: () => party[0]!.art ?? '',
            monsterArt: monsterMenuArtUrl,
          })
        : undefined,
    [catalog, tab, wantsCatalog],
  );
  const [saved, setSaved] = useState(false);
  const [unit, setUnit] = useState('');
  const close = () => show('field');
  const back = () => show('menu');
  if (screen === 'skills') return <TrialSkills onClose={back} />;
  if (screen === 'bag') return <TrialBag onClose={back} />;
  if (screen === 'sign') {
    const place = nearbyPlace(tile);
    return (
      <Panel title={place?.name ?? area.name} close={close}>
        {place?.travel?.labelKey && <RubyLabel text={t(place.travel.labelKey)} />}
        {reward && <RubyLabel text={reward} />}
        {(!reward || place?.detail) && <RubyLabel text={place?.detail ?? regionName(tile)} />}
        {place?.secret && (
          <a class="nq-opt trial-crossing" href={'?dungeon=' + place.secret + '-secret'}>
            <RubyLabel text={northernRooms.to.replace('{place}', place.name)} />
          </a>
        )}
        {place?.dungeon && <DungeonLink id={place.dungeon} />}
        {place?.town && (
          <a class="nq-opt" href={townRoute(place.town)}>
            <RubyLabel text={northernRooms.to.replace('{place}', place.name)} />
          </a>
        )}
        {place?.travel && (
          <a class="nq-opt trial-crossing" href={routeFor(place.travel.region, place.travel.spawn)}>
            <RubyLabel text={labels.travel.replace('{area}', place.name)} />
          </a>
        )}
      </Panel>
    );
  }
  if (screen === 'map')
    return (
      <Panel
        title={mapTitle}
        close={close}
        action={
          isWalkDungeon(regionId) && (
            <a
              class="nq-opt trial-secret"
              title={displayText(area.secret.name)}
              href={'?dungeon=' + regionId + '-secret'}
            >
              <RubyLabel text={labels.secretRoute} />
            </a>
          )
        }
      >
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
  if (tab === 'mistakes') {
    const returnToMenu = () => setTab('roadmap');
    return catalog ? (
      <MistakeNotebook
        content={catalog}
        bank={trialQuestionBank}
        getGame={() => trialGame}
        onBack={returnToMenu}
        onClose={close}
        onReview={async () => false}
        onStamp={() => {}}
      />
    ) : (
      <Panel title={t('field.tabMistakes')} close={returnToMenu} back>
        <RubyLabel text={catalogFailed ? labels.catalogError : labels.catalogLoading} />
      </Panel>
    );
  }
  const empty = wantsCatalog
    ? (catalogView?.empty ?? (catalogFailed ? labels.catalogError : labels.catalogLoading))
    : t('field.dexEmpty');
  return (
    <MenuOverlay
      tab={tab}
      tabs={menuTabs(0)}
      party={party}
      entries={catalogView?.entries ?? []}
      empty={empty}
      message={null}
      roadmapView={trialRoadmap}
      focusKey={focusUnit}
      initialHome={!focusUnit}
      onRoadmapSelect={(id) => {
        setFocusUnit(id);
        setUnit(roadmapUnits.get(id)?.name ?? t('field.tabRoadmap'));
        show('unit');
      }}
      onTab={(next) => {
        setFocusUnit(undefined);
        setTab(next);
      }}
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
