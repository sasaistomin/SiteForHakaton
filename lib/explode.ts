import { EXPLODE_STAGES } from './content';

/** Доля скролла на вступление и на финальную «полностью разобранную» паузу */
export const EXPLODE_INTRO = 0.08;
export const EXPLODE_OUTRO = 0.12;

/** Окно прогресса [start, end] для этапа i взрыв-схемы — общее для 3D и UI. */
export function stageWindow(i: number): [number, number] {
  const span = (1 - EXPLODE_INTRO - EXPLODE_OUTRO) / EXPLODE_STAGES.length;
  const start = EXPLODE_INTRO + i * span;
  return [start, start + span];
}
