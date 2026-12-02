import { PRODUCT } from './content';

/** Каталог и правила заказа — общие для формы и сервера (сервер пересчитывает цену сам). */
export const SHELLS = [
  { id: 'graphite', name: 'Графит', hex: '#1b1c20' },
  { id: 'bone', name: 'Кость', hex: '#d8d2c4' },
  { id: 'signal', name: 'Сигнальный синий', hex: '#2b45e0' },
  { id: 'olive', name: 'Олива', hex: '#4d5a3a' },
];
export const ACCENTS = [
  { id: 'amber', name: 'Янтарь', hex: '#ffbf6b' },
  { id: 'red', name: 'Красный', hex: '#e0442b' },
  { id: 'mint', name: 'Мята', hex: '#7fe0b8' },
  { id: 'white', name: 'Белый', hex: '#f4f2ec' },
];
export const EDITIONS = [
  { id: 'assembled', name: 'Собранный', note: 'Готов к игре из коробки', price: PRODUCT.price },
  { id: 'kit', name: 'DIY-кит', note: 'Все детали + электроника, сборка ~3 ч', price: 8400 },
];
export const MAX_QTY = 10;

export const shippingFor = (qty: number) => (qty >= 2 ? 0 : 590);
export const formatPrice = (n: number) => `${n.toLocaleString('ru-RU')} ₴`;

export const CONTACT_LIMITS = { name: 100, phone: 25, email: 254, city: 100 } as const;
export type Contact = Record<keyof typeof CONTACT_LIMITS, string>;

export type Order = Contact & {
  id: string;
  createdAt: string;
  edition: string;
  shell: string;
  accent: string;
  qty: number;
  total: number;
};

export function parseContact(input: Record<string, unknown>) {
  const contact = { name: '', phone: '', email: '', city: '' } as Contact;
  const errors: Partial<Contact> = {};
  for (const key of Object.keys(CONTACT_LIMITS) as (keyof Contact)[]) {
    const value = input[key];
    contact[key] = typeof value === 'string' ? value.trim() : '';
    if (contact[key].length > CONTACT_LIMITS[key]) errors[key] = 'Слишком длинное значение';
  }
  if (!errors.name && contact.name.length < 2) errors.name = 'Укажите имя';
  if (!errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) errors.email = 'Нужен корректный email';
  if (!errors.phone && contact.phone.replace(/\D/g, '').length < 10) errors.phone = 'Минимум 10 цифр';
  if (!errors.city && contact.city.length < 2) errors.city = 'Укажите город';
  return { contact, errors };
}
