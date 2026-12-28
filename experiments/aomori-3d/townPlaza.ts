import { CylinderGeometry } from 'three';
import { Model } from './model';
import { blackKeep, izumo, shrineWalk } from './chugokuHeritage';
import { hall } from './ouSouthSites';
import { ouNorthModel } from './ouNorth';
import { castle } from './hanshinCity';
import { keep as tokaiKeep, cypress } from './tokaiHeritage';
import { keep as fujiKeep } from './fujiTemples';
import { hikone } from './keijiCity';
import { dazaifu, kumamotoKeep } from './kyushuNorthHeritage';
import { greatHall, pagoda } from './kiiTemples';
import { nikko } from './kantoNorthSacred';
import { castleAnnex } from './hokurikuCraft';
import type { RoomArt } from './interior/art';
import type { NorthTown } from './northernTownGround';

export function plazaCastle(id: NorthTown) {
  switch (id) {
    case 'ishikawa':
      return castleAnnex('gate');
    case 'nagano':
      return fujiKeep('matsumoto');
    case 'aichi':
      return tokaiKeep('nagoya');
    case 'shiga':
      return hikone();
    case 'osaka':
      return castle(false);
    case 'hyogo':
      return castle(true);
    case 'okayama':
      return blackKeep('okayama');
    case 'kumamoto':
      return kumamotoKeep('main');
    case 'okinawa':
      return shuriPalace();
    default:
      return hall('castle');
  }
}

export function plazaShrine(id: NorthTown) {
  switch (id) {
    case 'tochigi':
      return nikko('gate');
    case 'kanagawa':
      return greatHall('kondo');
    case 'mie':
      return cypress('ise');
    case 'shimane':
      return izumo(false);
    case 'hiroshima':
      return shrineWalk(false);
    case 'fukuoka':
      return dazaifu();
    case 'miyazaki':
      return cypress('atsuta');
    case 'kagawa':
      return greatHall('lantern');
    default:
      return ouNorthModel('chuson-hondo')!;
  }
}
export function plazaPagoda(id: NorthTown) {
  switch (id) {
    case 'nara':
      return pagoda('kofukuji');
    case 'kyoto':
      return pagoda('horyuji');
    case 'wakayama':
      return pagoda('muroji');
    default:
      return hall('pagoda');
  }
}

// The two red levels of the great hall share a white stone terrace and a gilded entrance.
function shuriPalace() {
  const m = new Model(),
    red = 0xbd3528,
    gold = 0xffbd44,
    ochre = 0xda603e;
  const hip = new CylinderGeometry(0.29, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
  m.box(0x978471, 0, 0.17, 0, 5.7, 0.34, 3.04);
  m.box(0xe3cdaa, 0, 0.37, 0, 5.6, 0.09, 3.11);
  for (let tier = 0; tier < 2; tier++) {
    const y = 0.41 + tier * 1.31,
      w = 4.85 - 1.3 * tier,
      d = 2.65 - 0.7 * tier;
    m.box(red, 0, y + 0.409, 0, w, 0.819, d);
    for (const side of [-1, 1]) {
      for (let i = -4; i <= 4; i++) {
        const x = (i * w) / 9;
        m.box(0x6d312b, x, y + 0.387, side * (d / 2 + 0.02), w * 0.086, 0.467, 0.064);
        m.box(0xf29357, x, y + 0.588, side * (d / 2 + 0.052), w * 0.074, 0.037, 0.032);
        m.box(gold, x, y + 0.655, side * (d / 2 + 0.05), 0.071, 0.058, 0.031);
      }
    }
    m.box(0x6b3427, 0, y + 0.82, 0, w + 0.38, 0.11, d + 0.35);
    m.part(hip, ochre, 0, y + 1.075, 0, w + 0.61, 0.486, d + 0.55);
    m.box(0xec9253, 0, y + 1.342, 0, w * 0.73, 0.118, 0.181);
    for (const side of [-1, 1]) {
      m.beam(gold, [side * w * 0.35, y + 1.334, 0], [side * w * 0.421, y + 1.511, 0], 0.087);
      m.box(gold, side * (w * 0.5 + 0.159), y + 0.896, 0, 0.025, 0.075, d + 0.33);
    }
  }
  for (let i = 0; i < 4; i++) m.box(0xf4dbad, 0, 0.09 + i * 0.105, 1.91 - 0.14 * i, 1.84, 0.176, 0.34);
  m.box(0x623124, 0, 0.978, 1.426, 1.317, 1.152, 0.31);
  for (const side of [-1, 1]) {
    m.post(red, side * 0.67, 0.981, 1.647, 0.175, 1.25);
    m.box(gold, side * 0.67, 1.38, 1.647, 0.191, 0.08, 0.205);
    m.beam(gold, [0, 1.879, 1.688], [side * 0.92, 1.47, 1.688], 0.091);
  }
  m.part(hip, red, 0, 1.695, 1.39, 1.816, 0.398, 0.875);
  return m;
}

export function fountain({ cylinder, oval }: RoomArt) {
  cylinder(0xa48d76, 0, 0.09, 0, 0.966, 0.18);
  cylinder(0xe8cd9d, 0, 0.235, 0, 0.966, 0.151, 0.996);
  cylinder(0x3fabae, 0, 0.308, 0, 0.852, 0.041);
  cylinder(0x8de1d8, 0, 0.332, 0, 0.672, 0.023);
  cylinder(0xc49b74, 0, 0.591, 0, 0.218, 0.552, 0.109);
  cylinder(0xffe0ad, 0, 0.855, 0, 0.26, 0.12, 0.397);
  cylinder(0x8fe3e0, 0, 0.928, 0, 0.365, 0.05);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    for (let k = 0; k < 5; k++) {
      const r = 0.328 + (0.298 * k) / 4;
      oval(
        k === 4 ? 0xd7fbeb : 0x8de6ef,
        Math.cos(a) * r,
        0.931 - k * k * 0.035,
        Math.sin(a) * r,
        0.078,
        k > 1 ? 0.16 : 0.085,
        0.078,
      );
    }
  }
  oval(0xbbfffa, 0, 1.14, 0, 0.108, 0.46, 0.108);
  oval(0xdbfff8, 0, 1.399, 0, 0.124, 0.134, 0.124);
}

export function hotSpringTile({ box, oval }: RoomArt, bg: number[], width: number, i: number) {
  box(0x3c9298, 0, 0.041, 0, 1, 0.082, 1);
  box(0x82dace, 0, 0.095, 0, 1, 0.049, 1);
  for (let k = -1; k <= 1; k++) {
    const f = Math.sin(i + k) * 0.073;
    box(0xacefd8, 0.117 + f, 0.121, 0.262 * k + f, 0.32 + f, 0.006, 0.027);
    for (const step of [-1, 1, -width, width]) {
      if (bg[i + step] === 95) continue;
      const edge = Math.sign(step) * 0.364;
      const along = k * 0.315;
      oval(
        (i + k) % 2 ? 0x817772 : 0xa19782,
        Math.abs(step) === 1 ? edge : along,
        0.159 + f * 0.4,
        Math.abs(step) === 1 ? along : edge,
        0.355,
        0.283 + f,
        0.346,
      );
    }
  }
}
