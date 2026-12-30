// The banks are two tiles either side of the centre. Only the three deck tiles may cross water.
export type WalkBridge = [x: number, z: number, northSouth: boolean];
export const walkBridges: Partial<Record<string, WalkBridge>> = {
  'hokkaido-nusamai': [83, 54, false],
  'hokkaido-taushubetsu': [66, 45, true],
  'aomori-bay-bridge': [70, 57, true],
  'akita-sanzugawa': [34, 72, false],
  'yamagata-hijiori-bridge': [30, 42, false],
  'tokyo-bay-01': [84, 37, true],
  'niigata-bandai-bridge': [64, 32, true],
  'ishikawa-noto-11': [31, 22, true],
  'fukui-fukui-sakai-03': [58, 10, true],
  'nagano-ina-05': [33, 56, false],
  'kyoto-sea-02': [27, 18, true],
  'kyoto-tea-03': [65, 78, false],
  'wakayama-wakayama-city-06': [19, 22, true],
  'tottori-west-15': [12, 14, true],
  'shimane-iwami-05': [47, 40, false],
  'hiroshima-bingo-09': [58, 49, true],
  'ehime-nanyo-14': [28, 68, true],
  'nagasaki-saikai-02': [25, 38, false],
  'nagasaki-saikai-03': [22, 34, true],
  'nagasaki-hirado-matsuura-06': [9, 18, true],
  'miyazaki-west-03': [14, 62, false],
  'kagoshima-hoksatsu-05': [9, 15, true],
  'okinawa-nago-motobu-07': [44, 30, false],
};
export function bridgeTile([x, z, northSouth]: WalkBridge, step: number) {
  return { x: x + (northSouth ? 0 : step), z: z + (northSouth ? step : 0) };
}
