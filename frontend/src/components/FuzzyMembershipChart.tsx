import { FUZZY_INPUT_SETS, FUZZY_OUTPUT_SETS, FUZZY_TERMS, membership } from '../data/reasoningEngine';
import type { FuzzyTerm } from '../types/orientation';

interface FuzzyMembershipChartProps {
  mode: 'input' | 'output';
  title: string;
  value?: number | null;
  mu?: Record<FuzzyTerm, number> | null;
  aggregatedCurve?: number[];
  centroid?: number | null;
  compact?: boolean;
}

const TERM_COLORS: Record<FuzzyTerm, string> = {
  Faible: 'var(--ss-warning)',
  Moyen: 'var(--ss-accent)',
  Élevé: '#c026d3',
};

export function FuzzyMembershipChart({
  mode,
  title,
  value = null,
  mu = null,
  aggregatedCurve,
  centroid = null,
  compact = false,
}: FuzzyMembershipChartProps) {
  const maxX = mode === 'input' ? 20 : 100;
  const sets = mode === 'input' ? FUZZY_INPUT_SETS : FUZZY_OUTPUT_SETS;

  const width = compact ? 260 : 380;
  const height = compact ? 132 : 168;
  const padL = 28;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const sx = (x: number) => padL + (x / maxX) * plotW;
  const sy = (y: number) => padT + (1 - y) * plotH;

  const buildPath = (fn: (x: number) => number, steps = 80) => {
    const pts: string[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = (i / steps) * maxX;
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx(x).toFixed(1)} ${sy(fn(x)).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const ticks = mode === 'input' ? [0, 6, 11, 16, 20] : [0, 20, 45, 50, 75, 85, 100];

  let aggArea = '';
  let aggLine = '';
  if (mode === 'output' && aggregatedCurve && aggregatedCurve.length === 101) {
    const linePts = aggregatedCurve.map((m, z) => `${z === 0 ? 'M' : 'L'} ${sx(z).toFixed(1)} ${sy(m).toFixed(1)}`);
    aggLine = linePts.join(' ');
    aggArea = `${aggLine} L ${sx(100).toFixed(1)} ${sy(0).toFixed(1)} L ${sx(0).toFixed(1)} ${sy(0).toFixed(1)} Z`;
  }

  const markerX = mode === 'input' ? value : centroid;

  return (
    <div className="mf-card">
      <div className="mf-card__head">
        <span className="mf-card__title">{title}</span>
        {markerX !== null && markerX !== undefined && (
          <span className="mf-card__val mono">
            {mode === 'input' ? `${markerX.toFixed(1)} / 20` : `z* = ${markerX.toFixed(1)}%`}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mf-svg"
        role="img"
        aria-label={`${title} membership function chart`}
      >
        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((g) => (
          <g key={g}>
            <line
              x1={padL}
              x2={width - padR}
              y1={sy(g)}
              y2={sy(g)}
              stroke="var(--ss-line)"
              strokeDasharray={g === 0 ? undefined : '3,3'}
              strokeWidth={1}
            />
            <text
              x={padL - 5}
              y={sy(g) + 3.5}
              textAnchor="end"
              fontSize={9.5}
              fill="var(--ss-text-faint)"
              fontFamily="var(--ss-mono)"
            >
              {g === 0.5 ? '0.5' : g}
            </text>
          </g>
        ))}

        {/* X axis ticks */}
        {ticks.map((t) => (
          <text
            key={t}
            x={sx(t)}
            y={height - 6}
            textAnchor="middle"
            fontSize={9.5}
            fill="var(--ss-text-faint)"
            fontFamily="var(--ss-mono)"
          >
            {t}
          </text>
        ))}

        {/* Membership curves */}
        {FUZZY_TERMS.map((term) => (
          <path
            key={term}
            d={buildPath((x) => membership(x, sets[term]))}
            fill="none"
            stroke={TERM_COLORS[term]}
            strokeWidth={mode === 'output' && aggLine ? 1.4 : 2.1}
            strokeOpacity={mode === 'output' && aggLine ? 0.5 : 0.95}
            strokeDasharray={mode === 'output' && aggLine ? '4,3' : undefined}
          />
        ))}

        {/* Output aggregated shaded area */}
        {aggArea && (
          <>
            <path d={aggArea} fill="#c026d3" fillOpacity={0.22} />
            <path d={aggLine} fill="none" stroke="var(--ss-text-strong)" strokeWidth={2} />
          </>
        )}

        {/* Input crisp marker + intersection dots */}
        {mode === 'input' && value !== null && value !== undefined && (
          <g>
            <line
              x1={sx(value)}
              x2={sx(value)}
              y1={padT}
              y2={sy(0)}
              stroke="var(--ss-text-strong)"
              strokeWidth={1.3}
              strokeDasharray="3,3"
            />
            {mu && FUZZY_TERMS.map((term) => {
              const yVal = mu[term];
              if (yVal <= 0) return null;
              return (
                <g key={term}>
                  <line
                    x1={padL}
                    x2={sx(value)}
                    y1={sy(yVal)}
                    y2={sy(yVal)}
                    stroke={TERM_COLORS[term]}
                    strokeWidth={1}
                    strokeDasharray="2,2"
                    strokeOpacity={0.65}
                  />
                  <circle
                    cx={sx(value)}
                    cy={sy(yVal)}
                    r={4}
                    fill={TERM_COLORS[term]}
                    stroke="var(--ss-surface)"
                    strokeWidth={1.4}
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Output centroid marker */}
        {mode === 'output' && centroid !== null && centroid !== undefined && (
          <g>
            <line
              x1={sx(centroid)}
              x2={sx(centroid)}
              y1={padT}
              y2={sy(0)}
              stroke="#c026d3"
              strokeWidth={2.2}
            />
            <circle
              cx={sx(centroid)}
              cy={sy(0)}
              r={4.2}
              fill="#c026d3"
              stroke="var(--ss-surface)"
              strokeWidth={1.4}
            />
          </g>
        )}
      </svg>

      {mode === 'input' && mu ? (
        <div className="mf-pills">
          {FUZZY_TERMS.map((term) => (
            <span key={term} className="mf-pill" style={{ borderColor: mu[term] > 0 ? TERM_COLORS[term] : undefined }}>
              <span className="mf-dot" style={{ background: TERM_COLORS[term] }} />
              <span>{term}</span>
              <span className="mono mf-pill__num">{mu[term].toFixed(2)}</span>
            </span>
          ))}
        </div>
      ) : (
        <div className="mf-pills mf-pills--legend">
          {FUZZY_TERMS.map((term) => (
            <span key={term} className="mf-pill">
              <span className="mf-dot" style={{ background: TERM_COLORS[term] }} />
              <span>{term}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
