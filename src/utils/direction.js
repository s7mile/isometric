export function gridDeltaToDirection(dx, dy) {
  if (dx > 0 && dy > 0) return 'SE';
  if (dx < 0 && dy < 0) return 'SW';
  if (dx > 0 && dy < 0) return 'NE';
  if (dx < 0 && dy > 0) return 'NW';
  if (dx > 0) return 'SE';
  if (dx < 0) return 'NW';
  if (dy > 0) return 'SW';
  if (dy < 0) return 'NE';
  return null;
}
