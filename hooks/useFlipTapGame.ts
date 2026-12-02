'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * closed — люк закрыт
 * green / red — люк открыт, кнопка светится зелёным (жми!) или красным (не жми!)
 * hit — нажал на зелёный, wrong — нажал на красный, miss — не успел нажать зелёный
 */
export type HatchState = 'closed' | 'green' | 'red' | 'hit' | 'wrong' | 'miss';
export type GamePhase = 'idle' | 'countdown' | 'playing' | 'over';

export const HATCH_COUNT = 6;
export const POINTS_GREEN = 10;
export const PENALTY_RED = 15;
const ROUND_MS = 30_000;
const BEST_KEY = 'fliptap-best';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const isOpen = (s: HatchState) => s === 'green' || s === 'red';

/** localStorage может быть запрещён браузером или содержать мусор — игра не должна от этого падать */
function readBest() {
  try {
    const n = Number(localStorage.getItem(BEST_KEY));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}
function writeBest(value: number) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Рекорд останется только до перезагрузки страницы
  }
}

export type ScoreEvent = { id: number; points: number; hatch: number };

/**
 * Игровой движок FlipTap: люки открываются в случайном порядке, кнопка внутри
 * светится зелёным или красным. Зелёный — жми (+очки), красный — не трогай (−очки).
 * Темп растёт к концу раунда, красных становится больше.
 */
export function useFlipTapGame() {
  const [phase, setPhase] = useState<GamePhase>('idle');
  const [hatches, setHatches] = useState<HatchState[]>(() => Array(HATCH_COUNT).fill('closed'));
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [misses, setMisses] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_MS);
  const [countdown, setCountdown] = useState(3);
  const [best, setBest] = useState(0);
  const [isRecord, setIsRecord] = useState(false);
  const [lastEvent, setLastEvent] = useState<ScoreEvent | null>(null);

  const state = useRef<HatchState[]>(Array(HATCH_COUNT).fill('closed'));
  const expiry = useRef<(ReturnType<typeof setTimeout> | null)[]>(Array(HATCH_COUNT).fill(null));
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const startedAt = useRef(0);
  const comboRef = useRef(0);
  const scoreRef = useRef(0);
  const bestRef = useRef(0);
  const phaseRef = useRef<GamePhase>('idle');

  useEffect(() => {
    bestRef.current = readBest();
    setBest(bestRef.current);
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return id;
  }, []);

  const cancel = (id: ReturnType<typeof setTimeout> | null) => {
    if (!id) return;
    clearTimeout(id);
    timers.current.delete(id);
  };

  const setHatch = useCallback((i: number, s: HatchState) => {
    state.current = state.current.map((v, k) => (k === i ? s : v));
    setHatches(state.current);
  }, []);

  const setPhaseBoth = (p: GamePhase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const addScore = useCallback((delta: number, hatch: number) => {
    // Счёт не уходит ниже нуля
    const next = Math.max(0, scoreRef.current + delta);
    const applied = next - scoreRef.current;
    scoreRef.current = next;
    setScore(next);
    setLastEvent({ id: performance.now(), points: delta < 0 ? -Math.abs(delta) : applied, hatch });
  }, []);

  const resetCombo = () => {
    comboRef.current = 0;
    setCombo(0);
  };

  const clearAll = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
    expiry.current = Array(HATCH_COUNT).fill(null);
  }, []);

  /** Доля прошедшего раунда 0…1 — от неё зависит темп */
  const pace = () => Math.min(1, (performance.now() - startedAt.current) / ROUND_MS);

  const spawn = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const f = pace();
    const maxOpen = f < 0.3 ? 1 : f < 0.65 ? 2 : 3;
    const open = state.current.filter(isOpen).length;
    const closed = state.current.map((s, i) => (s === 'closed' ? i : -1)).filter((i) => i >= 0);

    if (open < maxOpen && closed.length) {
      const i = closed[Math.floor(Math.random() * closed.length)];
      const color: HatchState = Math.random() < lerp(0.3, 0.45, f) ? 'red' : 'green';
      setHatch(i, color);

      expiry.current[i] = later(() => {
        if (state.current[i] === 'green') {
          // Не успел нажать зелёный — серия сгорает
          setHatch(i, 'miss');
          resetCombo();
          setMisses((m) => m + 1);
          later(() => setHatch(i, 'closed'), 450);
        } else if (state.current[i] === 'red') {
          // Красный переждал — молодец, просто закрываем
          setHatch(i, 'closed');
        }
      }, lerp(1700, 800, f));
    }
    later(spawn, lerp(900, 380, f) * (0.7 + Math.random() * 0.6));
  }, [later, setHatch]);

  const finish = useCallback(() => {
    clearAll();
    state.current = Array(HATCH_COUNT).fill('closed');
    setHatches(state.current);
    setPhaseBoth('over');
    // Рекорд — только если прежний результат побит, а не повторён
    const record = scoreRef.current > bestRef.current;
    setIsRecord(record);
    if (record) {
      bestRef.current = scoreRef.current;
      setBest(bestRef.current);
      writeBest(bestRef.current);
    }
  }, [clearAll]);

  const start = useCallback(() => {
    clearAll();
    state.current = Array(HATCH_COUNT).fill('closed');
    setHatches(state.current);
    scoreRef.current = 0;
    comboRef.current = 0;
    setScore(0);
    setCombo(0);
    setHits(0);
    setWrong(0);
    setMisses(0);
    setTimeLeft(ROUND_MS);
    setLastEvent(null);
    setIsRecord(false);
    setPhaseBoth('countdown');
    setCountdown(3);
    later(() => setCountdown(2), 700);
    later(() => setCountdown(1), 1400);
    later(() => {
      setPhaseBoth('playing');
      startedAt.current = performance.now();
      later(spawn, 350);
      later(finish, ROUND_MS);
    }, 2100);
  }, [clearAll, finish, later, spawn]);

  /** Нажатие на кнопку люка i */
  const tap = useCallback(
    (i: number) => {
      if (phaseRef.current !== 'playing') return;
      const s = state.current[i];
      if (s === 'green') {
        cancel(expiry.current[i]);
        comboRef.current += 1;
        setCombo(comboRef.current);
        // Серия даёт множитель: от 5 подряд ×2, от 10 подряд ×3
        addScore(POINTS_GREEN * Math.min(3, 1 + Math.floor(comboRef.current / 5)), i);
        setHits((h) => h + 1);
        setHatch(i, 'hit');
        later(() => setHatch(i, 'closed'), 300);
      } else if (s === 'red') {
        cancel(expiry.current[i]);
        resetCombo();
        addScore(-PENALTY_RED, i);
        setWrong((w) => w + 1);
        setHatch(i, 'wrong');
        later(() => setHatch(i, 'closed'), 450);
      }
    },
    [addScore, later, setHatch],
  );

  const stop = useCallback(() => {
    clearAll();
    state.current = Array(HATCH_COUNT).fill('closed');
    setHatches(state.current);
    setPhaseBoth('idle');
  }, [clearAll]);

  // Таймер раунда для HUD
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(() => setTimeLeft(Math.max(0, ROUND_MS - (performance.now() - startedAt.current))), 100);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => clearAll, [clearAll]);

  return {
    phase,
    hatches,
    score,
    combo,
    hits,
    wrong,
    misses,
    best,
    isRecord,
    countdown,
    lastEvent,
    timeLeft,
    roundMs: ROUND_MS,
    start,
    tap,
    stop,
  };
}
