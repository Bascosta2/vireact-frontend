import { MARINE_VOCABULARY, drawMarine, resolveMarineId, type MarinePalette } from './marine';
import { STORY_EXTRA_VOCABULARY, drawStoryExtra, resolveStoryExtraId } from './story';

export { MARINE_VOCABULARY, STORY_EXTRA_VOCABULARY, drawMarine, drawStoryExtra, resolveMarineId, resolveStoryExtraId };
export type { MarinePalette };

/** Full SubjectDraw vocabulary: marine + characters/vehicles/nature/fauna/abstract. */
export const STORY_VOCABULARY = [...MARINE_VOCABULARY, ...STORY_EXTRA_VOCABULARY] as const;

/** Draw any known story subject in the given palette; null when unknown. */
export function drawStorySubject(subject: string | undefined, visualId: string | undefined, frame: number, palette: MarinePalette) {
  const marine = resolveMarineId(subject, visualId);
  if (marine) return drawMarine(marine, frame, palette);
  const extra = resolveStoryExtraId(subject, visualId);
  if (extra) return drawStoryExtra(extra, frame, palette);
  return null;
}
