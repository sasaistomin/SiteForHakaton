import type { ReactNode } from 'react';

/** Только функциональные значки: без них кнопки непонятны. Декоративных иконок на сайте нет. */
type Props = { size?: number; className?: string };

function Svg({ size = 16, className, children }: Props & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
      {children}
    </svg>
  );
}

export const PlusIcon = (p: Props) => <Svg {...p}><path d="M8 2v12M2 8h12" /></Svg>;
export const MinusIcon = (p: Props) => <Svg {...p}><path d="M2 8h12" /></Svg>;
export const MenuIcon = (p: Props) => <Svg {...p}><path d="M1 5h14M1 11h14" /></Svg>;
export const CloseIcon = (p: Props) => <Svg {...p}><path d="m3 3 10 10M13 3 3 13" /></Svg>;
export const DownloadIcon = (p: Props) => <Svg {...p}><path d="M8 1v10M4 7l4 4 4-4M2 15h12" /></Svg>;
