export const SCALE = 0.5;
export const TILE_W = 48 * SCALE;
export const TILE_H = 24 * SCALE;

export function toScreen(gx, gy, originX, originY) {
  return {
    x: originX + (gx - gy) * (TILE_W / 2),
    y: originY + (gx + gy) * (TILE_H / 2),
  };
}

export function toGrid(sx, sy, originX, originY) {
  const dx = sx - originX;
  const dy = sy - originY;

  return {
    x: Math.floor((dx / (TILE_W / 2) + dy / (TILE_H / 2)) / 2),
    y: Math.floor((dy / (TILE_H / 2) - dx / (TILE_W / 2)) / 2),
  };
}
