// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Configurator } from '@/components/ui/Configurator';
import { Header } from '@/components/ui/Header';
import { PlayExperience } from '@/components/ui/PlayExperience';
import { useReducedMotion } from '@/hooks/useMediaQuery';

const nav = vi.hoisted(() => ({ path: '/', onSettled: undefined as undefined | ((top: boolean) => void) }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));
// 3D-слой заменяем заглушкой, но запоминаем обратный вызов «модель перевернулась»
vi.mock('next/dynamic', () => ({
  default: () => (props: { children?: React.ReactNode; onSettled?: (top: boolean) => void }) => {
    if (props.onSettled) nav.onSettled = props.onSettled;
    return <div>{props.children}</div>;
  },
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const text = () => document.body.textContent!.replace(/\s/g, ' ');

describe('Configurator', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  async function fillAndSubmit() {
    const user = userEvent.setup();
    render(<Configurator />);
    await user.type(screen.getByLabelText('Ім’я'), 'Анна');
    await user.type(screen.getByLabelText('Телефон'), '0501234567');
    await user.type(screen.getByLabelText('Email'), 'a@example.com');
    await user.type(screen.getByLabelText('Місто'), 'Киев');
    await user.click(screen.getByRole('button', { name: /Оформити передзамовлення/ }));
  }

  it('позитивный: пересчитывает сумму при смене комплектации и количества', () => {
    render(<Configurator />);
    expect(text()).toContain('Оформити передзамовлення · 13 490 ₴');
    fireEvent.click(screen.getByRole('button', { name: /DIY-кит/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Збільшити' }));
    expect(text()).toContain('Оформити передзамовлення · 16 800 ₴');
  });
  it('граница: количество от 1 до 10', () => {
    render(<Configurator />);
    const plus = screen.getByRole<HTMLButtonElement>('button', { name: 'Збільшити' });
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Зменшити' }).disabled).toBe(true);
    for (let i = 0; i < 15; i++) fireEvent.click(plus);
    expect(document.querySelector('output')!.textContent).toBe('10');
    expect(plus.disabled).toBe(true);
  });
  it('позитивный: отправляет выбранное без цены и показывает успех', async () => {
    fetchMock.mockResolvedValue(Response.json({ ok: true }, { status: 201 }));
    await fillAndSubmit();
    await screen.findByText('Замовлення оформлено');
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({ name: 'Анна', edition: 'assembled', shell: 'graphite', accent: 'amber', qty: 1 });
    expect(body).not.toHaveProperty('total');
  });
  it('негативный: пустая форма показывает 4 ошибки и не уходит на сервер', async () => {
    render(<Configurator />);
    fireEvent.click(screen.getByRole('button', { name: /Оформити передзамовлення/ }));
    await waitFor(() => expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(4));
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('негативный: ошибка сервера видна, форму можно отправить снова', async () => {
    fetchMock.mockResolvedValue(Response.json({ error: 'Слишком много заказов' }, { status: 429 }));
    await fillAndSubmit();
    await screen.findByText('Слишком много заказов');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /Оформити передзамовлення/ }).disabled).toBe(false);
  });
  it('негативный: нет сети', async () => {
    fetchMock.mockRejectedValue(new TypeError('offline'));
    await fillAndSubmit();
    await screen.findByText(/Не вдалося надіслати замовлення/);
  });
});

describe('Header', () => {
  it('подсвечивает текущую страницу, а не главную', () => {
    nav.path = '/about';
    render(<Header />);
    expect([...document.querySelectorAll('[aria-current="page"]')].map((a) => a.textContent)).toEqual(['Що це?']);
  });
  it('мобильное меню открывается и закрывается', () => {
    render(<Header />);
    fireEvent.click(screen.getByRole('button', { name: 'Відкрити меню' }));
    expect(screen.getAllByRole('navigation')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Закрити меню' }));
    expect(screen.getAllByRole('navigation')).toHaveLength(1);
  });
});

describe('PlayExperience', () => {
  it('Enter → переворот → отсчёт → итоги → возврат', () => {
    vi.useFakeTimers();
    render(<PlayExperience />);
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(text()).toContain('Відкриваємо поле');
    act(() => nav.onSettled!(true));
    expect(text()).toContain('Рахунок');
    act(() => vi.advanceTimersByTime(2100));
    fireEvent.keyDown(document.body, { key: '1' });
    act(() => vi.advanceTimersByTime(30_000));
    expect(screen.getByRole('dialog').textContent).toContain('Раунд завершено');
    fireEvent.click(screen.getByRole('button', { name: 'Перевернути назад' }));
    act(() => nav.onSettled!(false));
    expect(text()).toContain('Натисніть START');
  });
  it('негативный: посторонние клавиши не запускают игру', () => {
    render(<PlayExperience />);
    fireEvent.keyDown(document.body, { key: 'a' });
    fireEvent.keyDown(document.body, { key: '3' });
    expect(text()).toContain('Натисніть START');
  });
});

it.each([true, false])('useReducedMotion повторяет настройку системы: %s', (matches) => {
  vi.stubGlobal('matchMedia', () => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  expect(renderHook(() => useReducedMotion()).result.current).toBe(matches);
});
