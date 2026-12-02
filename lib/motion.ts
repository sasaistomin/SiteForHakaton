/** Самый длинный шаг анимации: после фризов и возврата на вкладку модель не прыгает */
export const MAX_STEP = 1 / 15;

export const frameStep = (delta: number) => Math.min(Math.max(delta, 0), MAX_STEP);
