import type { StoryCompanionId } from '../../core/progression/storyCompanion';
import { aomoriShot } from './aomoriPaper';

export const aomoriPlazaReunionArt = aomoriShot(23);
export const aomoriPlazaPartnerArt = (id: StoryCompanionId) => aomoriShot(5, id);
export const aomoriPlazaChallengeArt = (id: StoryCompanionId) => aomoriShot(6, id);
