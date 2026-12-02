// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFlipTapGame } from '@/hooks/useFlipTapGame';

const BEST = 'fliptap-best';
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** Math.random: 0.99 → люк зелёный, 0 → красный */
const color = (c: 'green' | 'red') => vi.spyOn(Math, 'random').mockReturnValue(c === 'green' ? 0.99 : 0);

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function play() {
  const { result, unmount } = renderHook(() => useFlipTapGame());
  act(() => result.current.start());
  tick(2100);
  /** Ждёт открытый люк и нажимает его */
  const hit = () => {
    for (let t = 0; t < 5000; t += 20) {
      const i = result.current.hatches.findIndex((h) => h === 'green' || h === 'red');
      if (i >= 0) return act(() => result.current.tap(i));
      tick(20);
    }
    throw new Error('люк не открылся');
  };
  return { result, unmount, hit };
}

describe('игра: позитивные', () => {
  it('отсчёт 3-2-1, затем раунд', () => {
    const { result } = renderHook(() => useFlipTapGame());
    expect(result.current.phase).toBe('idle');
    act(() => result.current.start());
    expect(result.current.countdown).toBe(3);
    tick(700);
    expect(result.current.countdown).toBe(2);
    tick(700);
    expect(result.current.countdown).toBe(1);
    tick(700);
    expect(result.current.phase).toBe('playing');
  });
  it('зелёный даёт +10, с пятого подряд ×2, с десятого ×3', () => {
    color('green');
    const { result, hit } = play();
    for (let i = 0; i < 4; i++) hit();
    expect(result.current.score).toBe(40);
    hit();
    expect(result.current.score).toBe(60);
    for (let i = 0; i < 5; i++) hit();
    expect(result.current).toMatchObject({ combo: 10, hits: 10, score: 60 + 4 * 20 + 30 });
  });
  it('красный, который не тронули, просто закрывается', () => {
    color('red');
    const { result } = play();
    tick(6000);
    expect(result.current).toMatchObject({ score: 0, wrong: 0, misses: 0 });
  });
  it('раунд длится 30 секунд, рекорд сохраняется', () => {
    color('green');
    const { result, hit } = play();
    hit();
    tick(30_000);
    expect(result.current).toMatchObject({ phase: 'over', best: 10, isRecord: true });
    expect(localStorage.getItem(BEST)).toBe('10');
    expect(result.current.hatches.every((h) => h === 'closed')).toBe(true);
  });
});

describe('игра: негативные', () => {
  it('красный отнимает 15 и сбрасывает серию', () => {
    color('green');
    const { result, hit } = play();
    hit();
    hit();
    tick(300);
    color('red');
    hit();
    expect(result.current).toMatchObject({ score: 5, combo: 0, wrong: 1 });
  });
  it('счёт не уходит ниже нуля', () => {
    color('red');
    const { result, hit } = play();
    hit();
    expect(result.current.score).toBe(0);
    expect(result.current.lastEvent?.points).toBe(-15);
  });
  it('пропущенный зелёный сбрасывает серию', () => {
    color('green');
    const { result, hit } = play();
    hit();
    tick(4000);
    expect(result.current.misses).toBeGreaterThan(0);
    expect(result.current.combo).toBe(0);
  });
  it('нажатия до старта, по закрытому и несуществующему люку ничего не меняют', () => {
    const { result } = renderHook(() => useFlipTapGame());
    act(() => result.current.tap(0));
    act(() => result.current.start());
    tick(2100);
    act(() => [0, 5, 99, -1].forEach(result.current.tap));
    expect(result.current).toMatchObject({ score: 0, hits: 0, wrong: 0 });
  });
  it('двойное нажатие засчитывается один раз', () => {
    color('green');
    const { result, hit } = play();
    hit();
    const i = result.current.hatches.indexOf('hit');
    act(() => result.current.tap(i));
    expect(result.current.hits).toBe(1);
  });
  it('повтор рекорда не считается новым рекордом', () => {
    localStorage.setItem(BEST, '10');
    color('green');
    const { result, hit } = play();
    hit();
    tick(30_000);
    expect(result.current).toMatchObject({ score: 10, best: 10, isRecord: false });
  });
  it.each(['мусор', '-5', '1.5', 'Infinity'])('испорченный рекорд «%s» читается как 0', (v) => {
    localStorage.setItem(BEST, v);
    expect(renderHook(() => useFlipTapGame()).result.current.best).toBe(0);
  });
  it('запрещённый localStorage не ломает раунд', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
      clear: () => {},
    });
    color('green');
    const { result, hit } = play();
    hit();
    tick(30_000);
    expect(result.current).toMatchObject({ phase: 'over', best: 10 });
  });
  it('stop и размонтирование снимают все таймеры', () => {
    const { result, unmount } = play();
    act(() => result.current.stop());
    expect(result.current.phase).toBe('idle');
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
