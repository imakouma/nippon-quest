import { z } from 'zod/v3';

export const elementSchema = z.enum([
  'hino',
  'mizu',
  'mori',
  'tsuchi',
  'denki',
  'esper',
  'kaze',
  'hikari',
  'yami',
  'none',
]);
