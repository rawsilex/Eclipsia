import { encode } from 'uqr';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
}

interface QrPngCardOptions {
  value: string;
  title: string;
  shortUrl: string;
  filename: string;
}

interface EmblemGeometry {
  center: number;
  haloRadius: number;
  emblemSize: number;
}

function computeEmblemGeometry(matrixSize: number, border: number): EmblemGeometry {
  const innerSize = matrixSize - border * 2;
  // Keep halo strictly ~19% of inner QR width (<5% total area), well inside Level-H 30% error recovery.
  const haloRadius = Math.max(3.2, innerSize * 0.115);
  return {
    center: matrixSize / 2,
    haloRadius,
    emblemSize: haloRadius * 1.48,
  };
}

function isInsideEmblemHalo(x: number, y: number, geometry: EmblemGeometry): boolean {
  const dx = x + 0.5 - geometry.center;
  const dy = y + 0.5 - geometry.center;
  return dx * dx + dy * dy <= (geometry.haloRadius + 0.35) * (geometry.haloRadius + 0.35);
}

function drawEclipseEmblemOnCanvas(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  radius: number,
) {
  // Crisp outer eclipse ring matching BrandMark.tsx geometry
  ctx.save();
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = Math.max(2.5, radius * 0.165);
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  // Inner eclipse crescent carved inside the ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.68, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#09090B';
  ctx.beginPath();
  ctx.arc(centerX - radius * 0.14, centerY, radius * 0.64, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(centerX + radius * 0.3, centerY, radius * 0.56, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

export function downloadQrPngCard({ value, title, shortUrl, filename }: QrPngCardOptions): void {
  const border = 4;
  const { data, size: matrixSize } = encode(value, { ecc: 'H', border });
  const geometry = computeEmblemGeometry(matrixSize, border);

  const width = 960;
  const height = 1180;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Clean high-contrast studio canvas
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural outer frame
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Top studio brand header
  drawEclipseEmblemOnCanvas(ctx, width / 2 - 58, 78, 16);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#09090B';
  ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('Eclipsia', width / 2 - 32, 86);

  // QR matrix area
  const qrArea = 740;
  const cellSize = Math.floor(qrArea / matrixSize);
  const actualQrSize = cellSize * matrixSize;
  const offsetX = Math.floor((width - actualQrSize) / 2);
  const offsetY = 124;

  ctx.fillStyle = '#09090B';
  for (let y = 0; y < matrixSize; y += 1) {
    const row = data[y];
    if (!row) continue;
    for (let x = 0; x < matrixSize; x += 1) {
      if (row[x] && !isInsideEmblemHalo(x, y, geometry)) {
        ctx.fillRect(offsetX + x * cellSize, offsetY + y * cellSize, cellSize, cellSize);
      }
    }
  }

  // Protective white quiet halo + centered Eclipsia eclipse emblem
  const emblemCenterX = offsetX + geometry.center * cellSize;
  const emblemCenterY = offsetY + geometry.center * cellSize;
  const haloPx = geometry.haloRadius * cellSize;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(emblemCenterX, emblemCenterY, haloPx, 0, Math.PI * 2);
  ctx.fill();

  drawEclipseEmblemOnCanvas(ctx, emblemCenterX, emblemCenterY, haloPx * 0.72);

  // Divider hairline
  const metaTop = offsetY + actualQrSize + 44;
  ctx.strokeStyle = '#F4F4F5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, metaTop);
  ctx.lineTo(width - 96, metaTop);
  ctx.stroke();

  // Profile title, short URL, and scan cue
  ctx.textAlign = 'center';
  ctx.fillStyle = '#09090B';
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(title.slice(0, 38), width / 2, metaTop + 62);

  ctx.fillStyle = '#52525B';
  ctx.font = '500 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(shortUrl.slice(0, 56), width / 2, metaTop + 106);

  ctx.fillStyle = '#71717A';
  ctx.font = '500 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('Scan with your phone or TV remote app to paste in Nuvio', width / 2, height - 56);

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

export function QrCodeSvg({ value, size = 192, label = 'Manifest URL QR code' }: QrCodeSvgProps) {
  const border = 2;
  const { data, size: matrixSize } = encode(value, { ecc: 'H', border });
  const geometry = computeEmblemGeometry(matrixSize, border);

  const rects: { x: number; y: number }[] = [];
  for (let y = 0; y < matrixSize; y += 1) {
    const row = data[y];
    if (!row) continue;
    for (let x = 0; x < matrixSize; x += 1) {
      if (row[x] && !isInsideEmblemHalo(x, y, geometry)) {
        rects.push({ x, y });
      }
    }
  }

  const emblemScale = geometry.emblemSize / 20;
  const emblemOffset = geometry.center - geometry.emblemSize / 2;

  return (
    <div className="inline-flex rounded-2xl border border-[var(--border)] bg-white p-3.5 shadow-xs">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${matrixSize} ${matrixSize}`}
        role="img"
        aria-label={label}
      >
        <rect width={matrixSize} height={matrixSize} fill="#FFFFFF" />
        <g shapeRendering="crispEdges">
          {rects.map((cell) => (
            <rect
              key={`${cell.x}-${cell.y}`}
              x={cell.x}
              y={cell.y}
              width={1}
              height={1}
              fill="#09090B"
            />
          ))}
        </g>

        <circle
          cx={geometry.center}
          cy={geometry.center}
          r={geometry.haloRadius}
          fill="#FFFFFF"
          shapeRendering="geometricPrecision"
        />
        <g
          transform={`translate(${emblemOffset} ${emblemOffset}) scale(${emblemScale})`}
          shapeRendering="geometricPrecision"
        >
          <circle cx="10" cy="10" r="8" stroke="#09090B" strokeWidth="1.65" fill="none" />
          <path d="M12.9 4.2A6.5 6.5 0 1 0 12.9 15.8A5.15 5.15 0 1 1 12.9 4.2Z" fill="#09090B" />
        </g>
      </svg>
    </div>
  );
}
