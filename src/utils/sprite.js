export function drawTile(ctx, screenX, screenY, tileW, tileH, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(screenX, screenY);
  ctx.lineTo(screenX + tileW / 2, screenY + tileH / 2);
  ctx.lineTo(screenX, screenY + tileH);
  ctx.lineTo(screenX - tileW / 2, screenY + tileH / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawWallSegment(ctx, start, end, height, fill, stroke, capFill) {
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.lineTo(end.x, end.y - height);
  ctx.lineTo(start.x, start.y - height);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(start.x, start.y - height);
  ctx.lineTo(end.x, end.y - height);
  ctx.strokeStyle = capFill;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawShadow(ctx, px, py) {
  ctx.save();
  ctx.fillStyle = 'rgba(36, 34, 28, 0.24)';
  ctx.beginPath();
  ctx.ellipse(px, py + 6, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFallbackCharacter(ctx, px, py, direction, frameIndex) {
  const facingSouth = direction === 'SE' || direction === 'SW';
  const facingEast = direction === 'SE' || direction === 'NE';
  const step = frameIndex === 0 ? 2 : 0;
  const eyeOffset = facingEast ? 2 : -2;
  const frontLegX = facingEast ? 4 : -4;
  const backLegX = -frontLegX;

  ctx.save();
  ctx.translate(Math.round(px), Math.round(py));
  ctx.scale(2, 2);

  ctx.fillStyle = '#263238';
  ctx.fillRect(backLegX - 2, -5, 3, 3 + step);
  ctx.fillRect(frontLegX - 1, -5, 3, 5 - step + 1);

  ctx.fillStyle = '#3f7fbf';
  ctx.fillRect(-6, -17, 12, 11);
  ctx.fillStyle = '#2f6398';
  ctx.fillRect(facingEast ? 3 : -6, -16, 3, 9);

  if (facingSouth) {
    ctx.fillStyle = '#f0bf86';
    ctx.fillRect(-5, -26, 10, 9);
    ctx.fillStyle = '#4b2e22';
    ctx.fillRect(-6, -29, 12, 4);
    ctx.fillRect(facingEast ? 3 : -6, -25, 3, 6);
    ctx.fillStyle = '#1e2529';
    ctx.fillRect(eyeOffset - 2, -23, 2, 2);
    ctx.fillRect(eyeOffset + 2, -23, 2, 2);
  } else {
    ctx.fillStyle = '#4b2e22';
    ctx.fillRect(-6, -29, 12, 12);
    ctx.fillStyle = '#382116';
    ctx.fillRect(facingEast ? 2 : -5, -27, 4, 8);
  }

  ctx.fillStyle = '#f0bf86';
  ctx.fillRect(facingEast ? 6 : -8, -15, 3, 8);
  ctx.fillRect(facingEast ? -9 : 5, -15, 3, 6);

  ctx.restore();
}

export function drawCharacter(ctx, px, py, tileH, direction, imagesMap, frameIndex) {
  drawShadow(ctx, px, py);

  const image = imagesMap?.[direction]?.[frameIndex];
  if (image?.complete && image.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const scale = 2;
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    ctx.drawImage(image, Math.round(px - width / 2), Math.round(py - height + tileH * 0.18), width, height);
    ctx.restore();
    return;
  }

  drawFallbackCharacter(ctx, px, py, direction, frameIndex);
}
