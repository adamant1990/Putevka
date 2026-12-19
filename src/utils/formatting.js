export const format = value => Number(value || 0).toLocaleString('ru-RU', {
  maximumFractionDigits: 2
});

// Отображение топлива без округления: лишние знаки после сотых отсекаются.
export const formatFuel = value => {
  const number = Number(value || 0);
  const truncated = Math.trunc((number + Math.sign(number) * Number.EPSILON) * 100) / 100;
  return truncated.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
};

export const formatDate = value => {
  if (!value) return 'Без даты';
  const [year, month, day] = String(value).split('-');
  return year && month && day ? `${day}.${month}.${year}` : value;
};
