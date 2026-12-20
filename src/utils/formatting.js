import { truncateTo2 } from './calculations';

export const format = value => Number(value || 0).toLocaleString('ru-RU', {
  maximumFractionDigits: 2
});

// Отображение топлива без округления: лишние знаки после сотых отсекаются.
export const formatFuel = value => truncateTo2(value).toLocaleString('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export const formatDate = value => {
  if (!value) return 'Без даты';
  const [year, month, day] = String(value).split('-');
  return year && month && day ? `${day}.${month}.${year}` : value;
};
