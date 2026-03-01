import React from 'react';

interface SensorGaugeProps {
  value: number;
  min?: number;
  max?: number;
  unit?: string;
  label: string;
  color?: string;
  size?: number;
  warnThreshold?: number;
  critThreshold?: number;
  critDirection?: 'above' | 'below';
}

function polarToXY(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToXY(cx, cy, r, startDeg);
  const end = polarToXY(cx, cy, r, endDeg);
  const sweep = endDeg - startDeg;
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

const GAUGE_START = 135;
const GAUGE_END = 405; // 135 + 270

export function SensorGauge({
  value,
  min = 0,
  max = 100,
  unit = '%',
  label,
  color = '#16a34a',
  size = 160,
  warnThreshold,
  critThreshold,
  critDirection = 'above',
}: SensorGaugeProps) {
  const cx = 60;
  const cy = 60;
  const r = 46;
  const strokeWidth = 8;

  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const fillAngle = GAUGE_START + pct * 270;

  // Determine color based on thresholds
  let arcColor = color;
  if (critThreshold !== undefined) {
    if (critDirection === 'above' && value >= critThreshold) arcColor = '#ef4444';
    else if (critDirection === 'below' && value <= critThreshold) arcColor = '#ef4444';
  }
  if (warnThreshold !== undefined && arcColor !== '#ef4444') {
    if (critDirection === 'above' && value >= warnThreshold) arcColor = '#f59e0b';
    else if (critDirection === 'below' && value <= warnThreshold) arcColor = '#f59e0b';
  }

  const bgPath = describeArc(cx, cy, r, GAUGE_START, GAUGE_END);
  const fillPath = pct > 0 ? describeArc(cx, cy, r, GAUGE_START, Math.min(fillAngle, GAUGE_END - 0.01)) : '';

  const displayValue = Number.isInteger(value) ? value : value.toFixed(1);

  return (
    <div className="flex flex-col items-center gap-1" style={{ width: size }}>
      <svg viewBox="0 0 120 90" width={size} height={size * 0.75}>
        {/* Background track */}
        <path
          d={bgPath}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className="text-gray-200 dark:text-gray-700"
        />
        {/* Value fill */}
        {fillPath && (
          <path
            d={fillPath}
            fill="none"
            stroke={arcColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            style={{ transition: 'all 0.5s ease' }}
          />
        )}
        {/* Center value */}
        <text
          x={cx}
          y={cy - 4}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="18"
          fontWeight="600"
          fill="currentColor"
          className="text-gray-800 dark:text-gray-100"
        >
          {displayValue}
        </text>
        <text
          x={cx}
          y={cy + 13}
          textAnchor="middle"
          fontSize="10"
          fill={arcColor}
          fontWeight="500"
        >
          {unit}
        </text>
        {/* Min/Max labels */}
        <text
          x={polarToXY(cx, cy, r + 10, GAUGE_START).x}
          y={polarToXY(cx, cy, r + 10, GAUGE_START).y + 4}
          textAnchor="middle"
          fontSize="7"
          fill="currentColor"
          className="text-gray-400 dark:text-gray-500"
        >
          {min}
        </text>
        <text
          x={polarToXY(cx, cy, r + 10, GAUGE_END).x}
          y={polarToXY(cx, cy, r + 10, GAUGE_END).y + 4}
          textAnchor="middle"
          fontSize="7"
          fill="currentColor"
          className="text-gray-400 dark:text-gray-500"
        >
          {max}
        </text>
      </svg>
      <p className="text-xs text-center text-muted-foreground font-medium">{label}</p>
    </div>
  );
}
