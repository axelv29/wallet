"use client";

import { useState } from "react";
import type { MonthlyPoint } from "@/lib/local/dashboard";

const SERIES = [
  { key: "incomeMinor", label: "Ingresos", color: "var(--success)" },
  { key: "expenseMinor", label: "Gastos", color: "var(--destructive)" },
  { key: "savingsMinor", label: "Ahorro", color: "var(--chart-4)" },
] as const;

export function DashboardLineChart({
  points,
  format,
}: {
  points: MonthlyPoint[];
  format: (minor: number) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 520;
  const height = 300;
  const padX = 64;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2 - 28;

  const allValues = points.flatMap((p) => [
    p.incomeMinor,
    p.expenseMinor,
    p.savingsMinor,
  ]);
  const max = Math.max(...allValues, 100);
  const min = Math.min(...allValues, 0);
  const range = max - min || 1;
  const stepX = points.length > 1 ? innerW / (points.length - 1) : 0;
  const xOf = (i: number) => padX + i * stepX;
  const yOf = (v: number) => padY + innerH - ((v - min) / range) * innerH;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            <span className="text-muted-foreground">{s.label}</span>
          </span>
        ))}
      </div>
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Evolución mensual de ingresos, gastos y ahorro"
          onMouseLeave={() => setHover(null)}
        >
          {[0, 0.5, 1].map((t) => {
            const value = min + range * t;
            const y = yOf(value);
            return (
              <g key={t}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  className="stroke-border"
                  strokeDasharray="4 4"
                />
                <text
                  x={padX - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-muted-foreground text-[14px] md:text-[10px]"
                >
                  {Math.round(value / 100)}
                </text>
              </g>
            );
          })}
          {SERIES.map((s) => {
            const d = points
              .map(
                (p, i) => `${i === 0 ? "M" : "L"} ${xOf(i)} ${yOf(p[s.key])}`
              )
              .join(" ");
            return (
              <path
                key={s.key}
                d={d}
                fill="none"
                stroke={s.color}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
          {hover !== null ? (
            <line
              x1={xOf(hover)}
              x2={xOf(hover)}
              y1={padY}
              y2={padY + innerH}
              className="stroke-muted-foreground"
              strokeDasharray="3 3"
            />
          ) : null}
          {SERIES.flatMap((s) =>
            points.map((p, i) => (
              <circle
                key={`${s.key}-${p.month}`}
                cx={xOf(i)}
                cy={yOf(p[s.key])}
                r={hover === i ? 4.5 : 2.5}
                fill={s.color}
              />
            ))
          )}
          {points.map((p, i) => (
            <g key={`hit-${p.month}`}>
              <rect
                x={xOf(i) - stepX / 2}
                y={padY}
                width={Math.max(stepX, 24)}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
              />
              <text
                x={xOf(i)}
                y={height - 8}
                textAnchor="middle"
                className="fill-muted-foreground text-[14px] md:text-[11px]"
              >
                {p.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
      {hover !== null && points[hover] ? (
        <div className="text-muted-foreground flex flex-wrap gap-4 text-xs">
          <span className="text-foreground font-medium">
            {points[hover].label}
          </span>
          {SERIES.map((s) => (
            <span key={s.key}>
              {s.label}:{" "}
              <span className="text-foreground font-medium tabular-nums">
                {format(points[hover][s.key])}
              </span>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
