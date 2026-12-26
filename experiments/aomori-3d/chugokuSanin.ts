import { coast } from './coast';
import { waterside } from './waterside';
import { civic, hall } from './ouSouthSites';
import { park } from './ouSouthLand';
import { garden, rocks } from './ouNorthScenery';
import { church, locomotive } from './kantoNorthCity';
import { falls, ridge, valleyBridge } from './kantoNorthNature';
import { torii } from './kantoNorthSacred';
import { museum } from './kantoEastCity';
import { shore } from './tokyoBaySites';
import { glazing } from './tokyoBaySkyline';
import { teaGarden } from './hokurikuKanazawa';
import { gardenBridge, spaFootbath, village } from './hokurikuCraft';
import { cliffs, goldMine } from './hokurikuLand';
import { lake } from './fujiLand';
import { gate, sanctuary } from './fujiTemples';
import { riverBoat } from './fujiRiver';
import { street } from './fujiTown';
import { castleWall, cypress, templeHall } from './tokaiHeritage';
import { greatHall, pagoda } from './kiiTemples';
import { banryutei, cedars, coastRocks } from './kiiNature';
import { castleGate, furoBridge, machiya, observatory } from './kiiSites';
import { boats, canal } from './keijiLake';
import { station } from './keijiCity';
import { toriiRow } from './keijiTemples';
import { aquarium } from './hanshinCraft';
import { foreignHouse, strait as seaBridge } from './hanshinPort';
import { blackKeep, izumo, nageiredo } from './chugokuHeritage';
import { benten, daisen, dunes, okiCoast, sandMuseum } from './chugokuNature';

// District order follows the local marker numbers, including Oki's separate map.
export const sanin = {
  'tottori-east': [
    dunes,
    () => museum('rock'),
    () => foreignHouse('settlement'),
    () => castleWall(4),
    castleGate,
    () => lake(0),
    () => museum('dolls'),
    () => cypress('palace'),
    () => teaGarden('lantern'),
    () => torii('stone'),
    () => shore('sand'),
    aquarium,
    () => cliffs('arch'),
    () => coastRocks('white'),
    boats,
    () => village('salmon'),
    machiya,
    () => locomotive(true),
    () => locomotive(false),
    () => ridge('snow'),
  ],
  'tottori-central': [
    () => village('merchant'),
    () => village('tea'),
    canal,
    () => civic('clock'),
    () => glazing('garden'),
    () => museum('art'),
    () => park('sakura'),
    () => teaGarden('iris'),
    nageiredo,
    () => sanctuary('stage'),
    () => templeHall('jimokuji'),
    () => gardenBridge('tenmon'),
    spaFootbath,
    () => hall('inn'),
    () => lake(2),
    () => gate('romon'),
    () => museum('media'),
    () => gardenBridge('bandai'),
    () => sanctuary('suwa'),
    () => falls(2, false),
  ],
  'tottori-west': [
    () => daisen(false),
    () => gate('zuishin'),
    () => sanctuary('takeda'),
    () => greatHall('kondo'),
    () => gardenBridge('red'),
    () => park('hill'),
    () => glazing('pacifico'),
    () => castleWall(5),
    () => civic('museum'),
    () => teaGarden('swan'),
    () => shore('beach'),
    () => museum('dolls'),
    station,
    () => coast('aomori-tappi-light'),
    () => seaBridge(false),
    () => torii('wood'),
    () => sanctuary('suwa'),
    () => waterside('aomori-oirase-stream'),
    () => daisen(true),
    () => museum('art'),
  ],
  'shimane-izumo': [
    () => blackKeep('matsue'),
    () => street('fukushima'),
    () => cypress('palace'),
    () => village('shukunegi'),
    () => gate('sanmon'),
    () => lake(2),
    () => glazing('art'),
    riverBoat,
    () => torii('wood'),
    () => izumo(false),
    () => izumo(true),
    benten,
    () => coast('aomori-shiriyazaki'),
    () => sanctuary('sengen'),
    () => civic('station'),
    () => cypress('ise'),
    banryutei,
    () => pagoda('hokkiji'),
    () => locomotive(true),
    () => valleyBridge(0xd7412a),
  ],
  'shimane-iwami': [
    () => goldMine('adit'),
    () => village('merchant'),
    () => cypress('takayama'),
    () => templeHall('nyoraido'),
    furoBridge,
    () => hall('inn'),
    () => foreignHouse('mint'),
    () => shore('sand'),
    sandMuseum,
    aquarium,
    () => coastRocks('shelf'),
    () => castleWall(4),
    () => museum('rock'),
    () => templeHall('betsuin'),
    () => greatHall('kondo'),
    canal,
    () => church(true),
    () => toriiRow(false),
    () => castleWall(6),
    () => locomotive(false),
  ],
  'shimane-oki': [
    () => okiCoast('candle'),
    () => rocks('sea'),
    () => coastRocks('white'),
    () => cliffs('jade'),
    () => coast('aomori-oma-lighthouse'),
    () => torii('stone'),
    () => falls(1, false),
    () => cedars(false),
    () => cypress('atsuta'),
    () => cypress('ise'),
    () => torii('wood'),
    () => sanctuary('suwa'),
    () => coastRocks('sandstone'),
    () => okiCoast('three'),
    () => cliffs('arch'),
    () => cliffs('tojinbo'),
    () => observatory(false),
    () => okiCoast('red'),
    () => garden('pasture'),
    nageiredo,
  ],
};
