'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import { PENALTY_RED, POINTS_GREEN, useFlipTapGame } from '@/hooks/useFlipTapGame';
import { preloadModel } from '@/lib/preloadModel';
import { WarmGlow } from './WarmGlow';

const Scene = dynamic(() => import('@/components/canvas/Scene').then((m) => m.Scene), { ssr: false });
const PlayProduct = dynamic(() => import('@/components/canvas/PlayProduct').then((m) => m.PlayProduct), { ssr: false });

/** Положение модели: фронтом к игроку → переворот → игровое поле → возврат */
type Pose = 'front' | 'flipping' | 'top' | 'returning';

export function PlayExperience() {
  preloadModel();
  const [pose, setPose] = useState<Pose>('front');
  const game = useFlipTapGame();
  const { phase, start: startRound, stop } = game;

  const pressStart = useCallback(() => setPose('flipping'), []);
  const goBack = useCallback(() => {
    stop();
    setPose('returning');
  }, [stop]);

  // Модель перевернулась — сразу запускаем раунд
  const onSettled = useCallback(
    (isTop: boolean) => {
      setPose(isTop ? 'top' : 'front');
      if (isTop) startRound();
    },
    [startRound],
  );

  // Клавиатура: Enter/пробел — START или «ещё раз»; цифры 1–6 — люки
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target !== document.body) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (pose === 'front') {
          e.preventDefault();
          pressStart();
        } else if (pose === 'top' && phase === 'over') {
          e.preventDefault();
          startRound();
        }
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 6) game.tap(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pose, phase, pressStart, startRound, game]);

  const secs = Math.ceil(game.timeLeft / 1000);
  const multiplier = Math.min(3, 1 + Math.floor(game.combo / 5));
  const total = game.hits + game.wrong + game.misses;
  const accuracy = total ? Math.round((game.hits / total) * 100) : 0;
  const newRecord = phase === 'over' && game.score > 0 && game.score >= game.best;

  return (
    <section className="relative h-svh overflow-hidden select-none" aria-label="Игра FlipTap">
      <WarmGlow />
      <div className="grid-paper absolute inset-0" aria-hidden />

      <div className="absolute inset-0">
        <Scene cameraPosition={[0, 0.7, 6.2]} fov={30} floorY={null}>
          <PlayProduct
            flipped={pose === 'flipping' || pose === 'top'}
            awaitingStart={pose === 'front'}
            playing={phase === 'playing'}
            hatches={game.hatches}
            lastEvent={game.lastEvent}
            onStart={pressStart}
            onHatchTap={game.tap}
            onSettled={onSettled}
          />
        </Scene>
      </div>

      {/* Заголовок до игры */}
      {(pose === 'front' || pose === 'flipping' || pose === 'returning') && (
        <div className="pointer-events-none absolute inset-x-0 top-24 px-5 text-center md:top-28">
          <p className="label text-amber">FlipTap · Играть</p>
          <h1 className="mt-3 font-display text-[clamp(1.6rem,3.6vw,3rem)] leading-tight font-semibold">
            {pose === 'flipping' ? 'Открываем поле…' : 'Готовы? Нажмите START на корпусе.'}
          </h1>
        </div>
      )}

      {/* HUD */}
      {pose === 'top' && (phase === 'playing' || phase === 'countdown') && (
        <div className="pointer-events-none absolute inset-x-0 top-20 px-5 md:top-24">
          <div className="mx-auto flex max-w-3xl items-end justify-between gap-4">
            <div>
              <p className="label text-ink-soft">Счёт</p>
              <p
                key={game.lastEvent?.points && game.lastEvent.points < 0 ? game.lastEvent.id : 'score'}
                className={`font-display text-4xl font-bold tabular-nums md:text-5xl ${game.lastEvent && game.lastEvent.points < 0 ? 'score-flash-bad' : ''}`}
              >
                {game.score}
              </p>
            </div>
            <div className="text-center">
              <p className="label text-ink-soft">Серия</p>
              <p className="font-display text-2xl tabular-nums md:text-3xl">
                {game.combo}
                {multiplier > 1 && <span className="ml-2 text-amber">×{multiplier}</span>}
              </p>
            </div>
            <div className="text-right">
              <p className="label text-ink-soft">Время</p>
              <p className={`font-display text-4xl font-bold tabular-nums md:text-5xl ${secs <= 5 && phase === 'playing' ? 'text-[#ff3b2f]' : ''}`}>
                {phase === 'playing' ? secs : 30}
              </p>
            </div>
          </div>
          <div className="mx-auto mt-3 h-1 max-w-3xl overflow-hidden rounded-full bg-ink/10">
            <div
              className="h-full rounded-full bg-amber transition-[width] duration-100 ease-linear"
              style={{ width: `${(game.timeLeft / game.roundMs) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Обратный отсчёт */}
      {phase === 'countdown' && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-live="assertive">
          <span key={game.countdown} className="count-pop font-display text-[22vw] leading-none font-bold text-amber md:text-[12rem]">
            {game.countdown}
          </span>
        </div>
      )}

      {/* Итоги */}
      {pose === 'top' && phase === 'over' && (
        <div className="absolute inset-0 grid place-items-center bg-paper/85 px-5" role="dialog" aria-label="Результат">
          <div className="w-full max-w-sm rounded-3xl border border-amber/30 bg-surface p-7 text-center">
            <p className="label text-amber">{newRecord ? 'Новый рекорд!' : 'Раунд окончен'}</p>
            <p className="mt-3 font-display text-6xl font-bold tabular-nums">{game.score}</p>
            <p className="mt-1 text-sm text-ink-soft">очков</p>
            <dl className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
              {[
                ['Зелёных', game.hits],
                ['Красных', game.wrong],
                ['Упущено', game.misses],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between py-2.5">
                  <dt className="text-sm text-ink-soft">{k}</dt>
                  <dd className="font-display text-lg tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 flex items-center justify-center gap-4 text-sm text-ink-soft">
              <span>
                Точность: <span className="text-ink tabular-nums">{accuracy}%</span>
              </span>
              <span>
                Рекорд: <span className="text-ink tabular-nums">{game.best}</span>
              </span>
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <button
                type="button"
                onClick={startRound}
                autoFocus
                className="inline-flex items-center justify-center gap-2 rounded-full bg-amber py-3 font-medium text-black transition-colors hover:bg-amber-deep"
              >
                Ещё раз
              </button>
              <button
                type="button"
                onClick={goBack}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/20 py-3 text-sm transition-colors hover:border-ink"
              >
                Перевернуть обратно
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Нижняя строка */}
      <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 px-5" aria-live="polite">
        {pose === 'front' && (
          <>
            <p className="max-w-2xl text-center text-sm text-ink-soft">
              Люки открываются случайно, кнопка внутри светится зелёным или красным. 30 секунд.
            </p>
            <Legend />
            <button
              type="button"
              onClick={pressStart}
              className="label rounded-full border border-ink/15 px-4 py-2 text-ink-soft transition-colors hover:border-amber hover:text-amber"
            >
              Или нажмите здесь / Enter
            </button>
          </>
        )}
        {phase === 'playing' && (
          <>
            <Legend />
            <p className="label text-ink-soft">Тап по кнопке · клавиши 1–6</p>
          </>
        )}
      </div>
    </section>
  );
}

/** Легенда: зелёный — жми, красный — не жми */
function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-2 rounded-full border border-[#19ff6a]/40 bg-[#19ff6a]/10 px-3 py-1 text-sm">
        <span className="size-2.5 rounded-full bg-[#19ff6a]" /> Жми · +{POINTS_GREEN}
      </span>
      <span className="inline-flex items-center gap-2 rounded-full border border-[#ff1e1e]/40 bg-[#ff1e1e]/10 px-3 py-1 text-sm">
        <span className="size-2.5 rounded-full bg-[#ff1e1e]" /> Не жми · −{PENALTY_RED}
      </span>
    </div>
  );
}
