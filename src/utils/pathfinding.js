const NEIGHBORS = [
  { x: 1, y: 0, cost: 1 },
  { x: -1, y: 0, cost: 1 },
  { x: 0, y: 1, cost: 1 },
  { x: 0, y: -1, cost: 1 },
  { x: 1, y: 1, cost: Math.SQRT2 },
  { x: -1, y: -1, cost: Math.SQRT2 },
  { x: 1, y: -1, cost: Math.SQRT2 },
  { x: -1, y: 1, cost: Math.SQRT2 },
];

function keyOf(point) {
  return `${point.x},${point.y}`;
}

function heuristic(a, b) {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}

function isInside(walkable, point) {
  return (
    point.y >= 0 &&
    point.y < walkable.length &&
    point.x >= 0 &&
    point.x < walkable[0].length
  );
}

function isWalkable(walkable, point) {
  return isInside(walkable, point) && walkable[point.y][point.x] === 1;
}

function canMoveDiagonally(walkable, current, neighbor) {
  const dx = neighbor.x - current.x;
  const dy = neighbor.y - current.y;

  if (Math.abs(dx) !== 1 || Math.abs(dy) !== 1) {
    return true;
  }

  const horizontal = { x: current.x + dx, y: current.y };
  const vertical = { x: current.x, y: current.y + dy };
  return isWalkable(walkable, horizontal) && isWalkable(walkable, vertical);
}

function reconstructPath(cameFrom, current) {
  const path = [current];
  let currentKey = keyOf(current);

  while (cameFrom.has(currentKey)) {
    current = cameFrom.get(currentKey);
    currentKey = keyOf(current);
    path.unshift(current);
  }

  return path;
}

export function findPath(walkable, start, end) {
  if (!isWalkable(walkable, start) || !isWalkable(walkable, end)) {
    return null;
  }

  const open = [start];
  const cameFrom = new Map();
  const gScore = new Map([[keyOf(start), 0]]);
  const fScore = new Map([[keyOf(start), heuristic(start, end)]]);
  const closed = new Set();

  while (open.length > 0) {
    open.sort((a, b) => (fScore.get(keyOf(a)) ?? Infinity) - (fScore.get(keyOf(b)) ?? Infinity));
    const current = open.shift();
    const currentKey = keyOf(current);

    if (current.x === end.x && current.y === end.y) {
      return reconstructPath(cameFrom, current);
    }

    closed.add(currentKey);

    for (const offset of NEIGHBORS) {
      const neighbor = { x: current.x + offset.x, y: current.y + offset.y };
      const neighborKey = keyOf(neighbor);

      if (!isWalkable(walkable, neighbor) || !canMoveDiagonally(walkable, current, neighbor) || closed.has(neighborKey)) {
        continue;
      }

      const tentativeG = (gScore.get(currentKey) ?? Infinity) + offset.cost;

      if (!open.some((point) => point.x === neighbor.x && point.y === neighbor.y)) {
        open.push(neighbor);
      } else if (tentativeG >= (gScore.get(neighborKey) ?? Infinity)) {
        continue;
      }

      cameFrom.set(neighborKey, current);
      gScore.set(neighborKey, tentativeG);
      fScore.set(neighborKey, tentativeG + heuristic(neighbor, end));
    }
  }

  return null;
}
