const SEAT_CLASSES = ['Economy', 'Business', 'First'];

export function positiveInt(value) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

export function isSeatClass(value) {
  return SEAT_CLASSES.includes(value);
}
