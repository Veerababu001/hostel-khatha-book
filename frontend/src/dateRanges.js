export const localToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export const currentMonth = () => localToday().slice(0, 7);

export function monthWeekRange(month, week) {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  const startDay = (Number(week) - 1) * 7 + 1;
  const endDay = Math.min(startDay + 6, lastDay);
  const format = (day) => `${month}-${String(day).padStart(2, '0')}`;
  return { from: format(startDay), to: format(endDay) };
}

export function monthWeekCount(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return Math.ceil(new Date(year, monthNumber, 0).getDate() / 7);
}

export function isoWeekCode(date = new Date()) {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function isoWeekRange(value) {
  const [year, week] = value.split('-W').map(Number);
  const januaryFourth = new Date(Date.UTC(year, 0, 4));
  const monday = new Date(januaryFourth);
  monday.setUTCDate(januaryFourth.getUTCDate() - ((januaryFourth.getUTCDay() + 6) % 7) + (week - 1) * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const format = (date) => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
  return { from: format(monday), to: format(sunday) };
}

export function capRangeToToday(range) {
  const today = localToday();
  if (range.from > today) return { from: today, to: today, futureOnly: true };
  return { ...range, to: range.to > today ? today : range.to, futureOnly: false };
}

export function formatDateRange({ from, to }) {
  const start = new Date(`${from}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const end = new Date(`${to}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  return from === to ? end : `${start} – ${end}`;
}
