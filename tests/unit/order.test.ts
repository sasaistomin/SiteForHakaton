import { describe, expect, it } from 'vitest';
import { CONTACT_LIMITS, EDITIONS, formatPrice, parseContact, shippingFor } from '@/lib/order';

const valid = { name: 'Анна', phone: '+38 (050) 123-45-67', email: 'anna@example.com', city: 'Киев' };

describe('parseContact: позитивные', () => {
  it('принимает корректные данные и обрезает пробелы', () => {
    expect(parseContact({ ...valid, name: '  Анна  ' })).toEqual({ contact: valid, errors: {} });
  });
  it.each([
    ['имя из 2 символов', { name: 'Ян' }],
    ['имя предельной длины', { name: 'a'.repeat(CONTACT_LIMITS.name) }],
    ['телефон ровно из 10 цифр', { phone: '0501234567' }],
    ['email с плюсом и поддоменом', { email: 'a+b@mail.example.com' }],
  ])('граница: %s', (_, patch) => {
    expect(parseContact({ ...valid, ...patch }).errors).toEqual({});
  });
  it('отбрасывает лишние поля', () => {
    expect(parseContact({ ...valid, total: 1, status: 'x' }).contact).toEqual(valid);
  });
});

describe('parseContact: негативные', () => {
  it.each([
    ['name', 'Я'],
    ['name', '   '],
    ['name', 'a'.repeat(CONTACT_LIMITS.name + 1)],
    ['phone', '050123456'],
    ['phone', 'телефон'],
    ['email', 'anna'],
    ['email', 'anna@example'],
    ['email', 'a b@example.com'],
    ['email', `${'a'.repeat(CONTACT_LIMITS.email)}@example.com`],
    ['city', ''],
    ['name', undefined],
    ['name', { toString: () => 'Анна' }],
    ['phone', 501234567890],
  ])('%s = %j отклоняется, остальные поля без ошибок', (field, value) => {
    expect(Object.keys(parseContact({ ...valid, [field]: value }).errors)).toEqual([field]);
  });
  it('пустой объект даёт ошибку по каждому полю', () => {
    expect(Object.keys(parseContact({}).errors).sort()).toEqual(['city', 'email', 'name', 'phone']);
  });
});

describe('цены', () => {
  it('доставка платная за 1 шт. и бесплатная от 2', () => {
    expect([1, 2, 10].map(shippingFor)).toEqual([590, 0, 0]);
  });
  it('формат в гривнах', () => {
    expect(formatPrice(12900).replace(/\s/g, ' ')).toBe('12 900 ₴');
  });
  it('у каждой комплектации положительная цена и свой id', () => {
    expect(EDITIONS.every((e) => e.price > 0)).toBe(true);
    expect(new Set(EDITIONS.map((e) => e.id)).size).toBe(EDITIONS.length);
  });
});
