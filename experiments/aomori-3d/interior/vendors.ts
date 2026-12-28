// Match the merchant descriptions in the town dialogue data.
const caps = new Set([
  'hokkaido',
  'miyagi',
  'fukushima',
  'ibaraki',
  'saitama',
  'tokyo',
  'fukui',
  'nagano',
  'aichi',
  'shiga',
  'osaka',
  'okayama',
  'hiroshima',
  'kagawa',
  'fukuoka',
  'kumamoto',
  'miyazaki',
]);
const elders = new Set([
  'aomori',
  'akita',
  'gunma',
  'niigata',
  'toyama',
  'shizuoka',
  'nara',
  'tottori',
  'tokushima',
  'oita',
  'kagoshima',
  'okinawa',
]);
export const merchantCap = (id: string) => caps.has(id);
export const elderMerchant = (id: string) => elders.has(id);
