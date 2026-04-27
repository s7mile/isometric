import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gridDeltaToDirection } from '../utils/direction.js';
import { SCALE, TILE_H, TILE_W, toGrid, toScreen } from '../utils/iso.js';
import { findPath } from '../utils/pathfinding.js';
import { drawCharacter, drawTile, drawWallSegment } from '../utils/sprite.js';
import { useCharacterImages } from '../hooks/useCharacterImages.js';

const CANVAS_W = 900;
const CANVAS_H = 620;
const GRID_W = 32;
const GRID_H = 32;
const ORIGIN_X = CANVAS_W / 2;
const ORIGIN_Y = 100;
const BASE_MOVE_DURATION = 88;
const WALK_FRAME_INTERVAL = 500;
const WALL_H = 136;

const TILE_COLORS = {
  even: { fill: '#EAF3DE', stroke: '#639922' },
  odd: { fill: '#C0DD97', stroke: '#639922' },
  blocked: { fill: '#888780', stroke: '#5F5E5A' },
  hover: { fill: '#FAC775', stroke: '#BA7517' },
};

const WALL_COLORS = {
  left: { fill: '#d9d0bd', stroke: '#8a7f6d', cap: '#f2eadb' },
  right: { fill: '#cfc6b6', stroke: '#807766', cap: '#e9e0d0' },
};

const characterSources = {
  SE: ['/char_SE_f0.png', '/char_SE_f1.png'],
  SW: ['/char_SW_f0.png', '/char_SW_f1.png'],
  NE: ['/char_NE_f0.png', '/char_NE_f1.png'],
  NW: ['/char_NW_f0.png', '/char_NW_f1.png'],
};

function makeWalkable() {
  const walkable = Array.from({ length: GRID_H }, () => Array.from({ length: GRID_W }, () => 1));

  const blockedTiles = [
    [2, 3],
    [2, 4],
    [5, 1],
    [4, 5],
  ];

  blockedTiles.forEach(([y, x]) => {
    const baseY = y * 4;
    const baseX = x * 4;

    for (let offsetY = 0; offsetY < 4; offsetY += 1) {
      for (let offsetX = 0; offsetX < 4; offsetX += 1) {
        walkable[baseY + offsetY][baseX + offsetX] = 0;
      }
    }
  });

  return walkable;
}

function getTileCenter(tile) {
  const top = toScreen(tile.x, tile.y, ORIGIN_X, ORIGIN_Y);
  return {
    x: top.x,
    y: top.y + TILE_H / 2,
  };
}

function isSameTile(a, b) {
  return a.x === b.x && a.y === b.y;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function getStepDuration(fromTile, toTile) {
  const from = getTileCenter(fromTile);
  const to = getTileCenter(toTile);
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const baseDistance = Math.hypot(TILE_W / 2, TILE_H / 2);
  const pixelsPerMs = baseDistance / BASE_MOVE_DURATION;
  return Math.max(1, distance / pixelsPerMs);
}

function drawBackWalls(ctx) {
  for (let y = GRID_H - 1; y >= 0; y -= 1) {
    const start = toScreen(0, y, ORIGIN_X, ORIGIN_Y);
    const end = toScreen(0, y + 1, ORIGIN_X, ORIGIN_Y);
    drawWallSegment(ctx, start, end, WALL_H, WALL_COLORS.left.fill, WALL_COLORS.left.stroke, WALL_COLORS.left.cap);
  }

  for (let x = GRID_W - 1; x >= 0; x -= 1) {
    const start = toScreen(x, 0, ORIGIN_X, ORIGIN_Y);
    const end = toScreen(x + 1, 0, ORIGIN_X, ORIGIN_Y);
    drawWallSegment(ctx, start, end, WALL_H, WALL_COLORS.right.fill, WALL_COLORS.right.stroke, WALL_COLORS.right.cap);
  }
}

export default function IsoRoom() {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const lastTimeRef = useRef(0);
  const imagesRef = useCharacterImages(characterSources);
  const walkable = useMemo(makeWalkable, []);
  const hoverRef = useRef(null);
  const characterRef = useRef({
    grid: { x: 0, y: 0 },
    from: { x: 0, y: 0 },
    to: { x: 0, y: 0 },
    path: [],
    direction: 'SE',
    moving: false,
    moveProgress: 0,
    moveDuration: BASE_MOVE_DURATION,
    walkFrame: 1,
    walkTimer: 0,
  });
  const [status, setStatus] = useState('대기 · 방향: SE');

  const getCanvasPoint = useCallback((event) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }, []);

  const getHoverTile = useCallback((event) => {
    const point = getCanvasPoint(event);
    const tile = toGrid(point.x, point.y, ORIGIN_X, ORIGIN_Y);

    if (tile.x < 0 || tile.y < 0 || tile.x >= GRID_W || tile.y >= GRID_H) {
      return null;
    }

    return tile;
  }, [getCanvasPoint]);

  const startMove = useCallback((target) => {
    const character = characterRef.current;

    if (walkable[target.y][target.x] === 0) {
      character.path = [];
      character.moving = false;
      character.walkFrame = 1;
      character.walkTimer = 0;
      character.moveDuration = BASE_MOVE_DURATION;
      setStatus('이동 불가 · 장애물 타일');
      return;
    }

    const path = findPath(walkable, character.grid, target);

    if (!path || path.length <= 1) {
      setStatus(isSameTile(character.grid, target) ? `대기 · 방향: ${character.direction}` : '이동 불가 · 경로 없음');
      return;
    }

    character.path = path.slice(1);
    character.from = { ...character.grid };
    character.to = character.path.shift();
    const direction = gridDeltaToDirection(character.to.x - character.from.x, character.to.y - character.from.y);
    character.direction = direction ?? character.direction;
    character.moveProgress = 0;
    character.moveDuration = getStepDuration(character.from, character.to);
    character.walkFrame = 0;
    character.walkTimer = 0;
    character.moving = true;
    setStatus(`이동 중 · 방향: ${character.direction}`);
  }, [walkable]);

  const draw = useCallback((ctx) => {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#f0ede5';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.imageSmoothingEnabled = false;

    drawBackWalls(ctx);

    for (let y = 0; y < GRID_H; y += 1) {
      for (let x = 0; x < GRID_W; x += 1) {
        const top = toScreen(x, y, ORIGIN_X, ORIGIN_Y);
        const isBlocked = walkable[y][x] === 0;
        const isHover = hoverRef.current?.x === x && hoverRef.current?.y === y;
        const parity = (x + y) % 2 === 0 ? TILE_COLORS.even : TILE_COLORS.odd;
        const colors = isHover ? TILE_COLORS.hover : isBlocked ? TILE_COLORS.blocked : parity;
        drawTile(ctx, top.x, top.y, TILE_W, TILE_H, colors.fill, colors.stroke);
      }
    }

    const character = characterRef.current;
    ctx.save();
    ctx.fillStyle = 'rgba(55,138,221,0.4)';
    for (const tile of character.path) {
      const center = getTileCenter(tile);
      ctx.beginPath();
      ctx.ellipse(center.x, center.y, 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const from = getTileCenter(character.from);
    const to = getTileCenter(character.to);
    const px = character.moving ? lerp(from.x, to.x, character.moveProgress) : getTileCenter(character.grid).x;
    const py = character.moving ? lerp(from.y, to.y, character.moveProgress) : getTileCenter(character.grid).y;
    drawCharacter(ctx, px, py, TILE_H, character.direction, imagesRef.current, character.walkFrame);
  }, [imagesRef, walkable]);

  const tick = useCallback((time) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const lastTime = lastTimeRef.current || time;
    const delta = time - lastTime;
    lastTimeRef.current = time;
    const character = characterRef.current;

    if (character.moving) {
      character.moveProgress += delta / character.moveDuration;
      character.walkTimer += delta;

      if (character.walkTimer >= WALK_FRAME_INTERVAL) {
        character.walkFrame = character.walkFrame === 0 ? 1 : 0;
        character.walkTimer %= WALK_FRAME_INTERVAL;
      }

      while (character.moveProgress >= 1 && character.moving) {
        character.grid = { ...character.to };

        if (character.path.length > 0) {
          character.from = { ...character.grid };
          character.to = character.path.shift();
          const direction = gridDeltaToDirection(character.to.x - character.from.x, character.to.y - character.from.y);
          character.direction = direction ?? character.direction;
          character.moveDuration = getStepDuration(character.from, character.to);
          character.moveProgress -= 1;
          setStatus(`이동 중 · 방향: ${character.direction}`);
        } else {
          character.from = { ...character.grid };
          character.to = { ...character.grid };
          character.moving = false;
          character.moveProgress = 0;
          character.moveDuration = BASE_MOVE_DURATION;
          character.walkFrame = 1;
          character.walkTimer = 0;
          setStatus(`도착 · 방향: ${character.direction}`);
        }
      }
    } else {
      character.walkFrame = 1;
      character.walkTimer = 0;
    }

    draw(ctx);
    animationRef.current = requestAnimationFrame(tick);
  }, [draw]);

  useEffect(() => {
    animationRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [tick]);

  const handleMouseMove = useCallback((event) => {
    hoverRef.current = getHoverTile(event);
  }, [getHoverTile]);

  const handleMouseLeave = useCallback(() => {
    hoverRef.current = null;
  }, []);

  const handleClick = useCallback((event) => {
    const tile = getHoverTile(event);

    if (!tile) {
      setStatus('이동 불가 · 방 밖');
      return;
    }

    startMove(tile);
  }, [getHoverTile, startMove]);

  return (
    <div className="roomShell">
      <div className="canvasWrap">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={handleClick}
          aria-label="클릭 가능한 아이소메트릭 방 캔버스"
        />
      </div>
      <div className="statusBar">
        <span>
          상태: <strong>{status}</strong>
        </span>
        <span>32x32 · 장애물 4개(4x4) · A* 8방향 이동</span>
      </div>
    </div>
  );
}
