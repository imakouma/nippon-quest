import type { RoomArt } from '../interior/art';

const cedar = 0x633427,
  sill = 0x391f24,
  bamboo = 0xbd8045;

// Tile 244 is a nine-pane shoji. The other exposed faces reveal the timber frame.
export function residenceBay(
  trim: (color: number, u: number, y: number, deep: number, w: number, h: number, d: number) => void,
  paper: boolean,
  frame: number,
) {
  trim(paper ? 0xffedc2 : 0x925338, 0, 0.64, 0.501, 1, 0.76, 0.024);
  for (const side of [-1, 1]) {
    trim(frame, side * 0.46, 0.61, 0.526, 0.082, 1.05, 0.08);
    trim(paper ? bamboo : cedar, side * 0.15, 0.64, 0.524, 0.03, 0.75, 0.026);
    if (paper) trim(bamboo, 0, 0.64 + side * 0.126, 0.524, 0.88, 0.031, 0.026);
  }
  trim(sill, 0, 0.16, 0.519, 1, 0.208, 0.074);
  trim(0xb3693c, 0, 0.264, 0.542, 1, 0.032, 0.062);
  trim(cedar, 0, 1.035, 0.512, 1, 0.106, 0.088);
  trim(frame, 0, 1.12, 0.433, 1, 0.079, 0.278);
  trim(0xc27e49, 0, 1.159, 0.482, 1, 0.01, 0.02);
}

// A free-standing screen has feet and a coarser crosspiece than the wall panels.
export function partition({ box }: RoomArt) {
  box(0xffedc6, 0, 0.571, 0, 0.742, 0.758, 0.04);
  for (const side of [-1, 1]) {
    box(sill, side * 0.31, 0.045, 0, 0.125, 0.09, 0.48);
    box(cedar, side * 0.378, 0.515, 0, 0.065, 0.906, 0.088);
    box(sill, 0, 0.563 + side * 0.388, 0, 0.856, 0.078, 0.112);
  }
  box(bamboo, 0, 0.558, 0, 0.031, 0.715, 0.059);
  box(bamboo, 0, 0.558, 0, 0.708, 0.034, 0.059);
}

export function andon({ box }: RoomArt, light: RoomArt) {
  box(sill, 0, 0.049, 0, 0.548, 0.098, 0.548);
  box(cedar, 0, 0.14, 0, 0.383, 0.126, 0.383);
  light.box(0xffdb82, 0, 0.544, 0, 0.43, 0.632, 0.43);
  for (const y of [0.218, 0.867]) box(sill, 0, y, 0, 0.523, 0.066, 0.523);
  for (const side of [-1, 1]) {
    box(bamboo, 0, 0.544 + side * 0.142, 0, 0.451, 0.024, 0.451);
    for (const end of [-1, 1]) box(cedar, side * 0.218, 0.543, end * 0.218, 0.042, 0.63, 0.042);
  }
  box(cedar, 0, 0.911, 0, 0.41, 0.032, 0.41);
  light.box(0xffb452, 0, 0.932, 0, 0.276, 0.016, 0.276);
}
