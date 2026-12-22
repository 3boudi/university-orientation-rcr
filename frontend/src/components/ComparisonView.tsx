import { useMemo, useState } from 'react';
import { Avatar, Badge, Icon, Segmented } from '../kit';
import { FUZZY_RULES, evaluateStudent } from '../data/reasoningEngine';
import type { SpecialtyStatusLetter, StudentFacts } from '../types/orientation';

interface ComparisonViewProps {
  students: Record<string, StudentFacts>;
  onOpenStudent: (name: string) => void;
}

type DiffFilter = 'all' | 'diff' | 'same' | 'unknown' | 'fuzzy_na';

const DIFF_FILTERS: { id: DiffFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'diff', label: 'Diff (C≠D)' },
  { id: 'same', label: 'Same' },
  { id: 'unknown', label: 'Has ?' },
  { id: 'fuzzy_na', label: 'Fuzzy N/A' },
];

const PARADIGM_AXES = [
  {
    axis: '1. Rule Form & Knowledge',
    classical: { tag: 'IF P THEN Q', text: 'Crisp rules (R1–R12 + pairwise Beats). Every premise must be strictly proven.' },
    defaultLogic: { tag: 'α : M(β) / γ', text: '7 Reiter defaults (D1–D7: if / unless / then) drawing provisional conclusions.' },
    fuzzy: { tag: 'IF x is Term THEN y is Term', text: `${FUZZY_RULES.length} Mamdani rules (F1–F6 core + F7–F19 coverage) using overlapping fuzzy sets.` },
  },
  {
    axis: '2. Inference Mechanism',
    classical: { tag: 'Monotonic', text: 'Deterministic forward chaining (while new_fact). Conclusions are never retracted.' },
    defaultLogic: { tag: 'Non-monotonic', text: 'Checks unless against hard facts W. Exceptions actively retract defaults (REVISED).' },
    fuzzy: { tag: 'MIN / MAX + Centroid', text: 'Fuzzification (μ ∈ [0,1]) → MIN/MAX inference → Centroid score z* ∈ [0,100].' },
  },
  {
    axis: '3. Missing Data (null)',
    classical: { tag: 'Unknown (?)', text: 'Any comparison with null returns False. Neither Accessible nor Not accessible is derived.' },
    defaultLogic: { tag: 'Provisional', text: 'Missing data never proves unless, so the default conclusion stays kept until contradicted.' },
    fuzzy: { tag: 'Partial / N/A', text: 'Averages known inputs inside a group; returns N/A if an entire variable (e.g. Interest) is null.' },
  },
  {
    axis: '4. Exceptions & Imprecision',
    classical: { tag: 'Sharp cutoffs', text: 'Explicit rejection rules (R4–R9). No imprecision: 9.9 fails while 10.0 passes.' },
    defaultLogic: { tag: 'unless rules', text: 'Natural exceptions (Alg < 10, Not accessible, rival >=). Still relies on sharp thresholds.' },
    fuzzy: { tag: 'Smooth transitions', text: 'No formal admission exceptions. Handles imprecision smoothly (9.9 ≈ 10.0).' },
  },
  {
    axis: '5. Output · Strengths & Limits',
    classical: { tag: 'R / A / N / ?', text: '+ Rigorous, auditable proof. − Rigid on missing or borderline scores.' },
    defaultLogic: { tag: 'R / A / N + trace', text: '+ Handles missing info & belief revision. − Provisional; binary at thresholds.' },
    fuzzy: { tag: '0–100% + Rank', text: '+ Nuanced fit ranking, 0 dead zones. − Not an official admission gate.' },
  },
];

const FEATURED_CASES: { name: string; tag: string; tone: 'neutral' | 'warning' | 'accent'; note: string }[] = [
  { name: 'Ahmed', tag: 'All 3 Agree', tone: 'neutral', note: 'Clear AI profile — all three engines select Artificial Intelligence.' },
  { name: 'Karim', tag: 'Missing null', tone: 'warning', note: 'NetworkSkill is null — Classical stays silent (?), Default & Fuzzy pick CS.' },
  { name: 'Nour', tag: 'Revision + Fit', tone: 'accent', note: 'Algorithms = 9 — Default revises D1/D5–D7; Fuzzy ranks SE highest yet officially denied.' },
];

function StatusPill({ letter }: { letter: SpecialtyStatusLetter }) {
  return (
    <span className="status-letter" data-letter={letter}>
      {letter}
    </span>
  );
}

export function ComparisonView({ students, onOpenStudent }: ComparisonViewProps) {
  const [filter, setFilter] = useState<DiffFilter>('all');
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    return Object.entries(students).map(([name, facts]) => ({
      name,
      evaluation: evaluateStudent(facts),
    }));
  }, [students]);

  const rowMap = useMemo(() => {
    return new Map(rows.map((r) => [r.name, r.evaluation]));
  }, [rows]);

  const stats = useMemo(() => {
    const completeCombos = new Set<string>();
    let unknownCount = 0;
    let revisedCount = 0;
    let diffCount = 0;
    let multiRCount = 0;
    let fuzzyNaCount = 0;

    for (const { evaluation } of rows) {
      const cRaw = evaluation.classical.combo.replace(/ /g, '');
      const dRaw = evaluation.defaultLogic.combo.replace(/ /g, '');
      if (cRaw.includes('?')) unknownCount += 1;
      else completeCombos.add(cRaw);
      if (evaluation.defaultLogic.revisionIds.length > 0) revisedCount += 1;
      if (evaluation.hasDifference) diffCount += 1;
      if ((dRaw.match(/R/g) ?? []).length > 1) multiRCount += 1;
      if (evaluation.fuzzy.ranked.some((r) => r.score === null)) fuzzyNaCount += 1;
    }

    return {
      total: rows.length,
      completeCombos: completeCombos.size,
      unknownCount,
      revisedCount,
      diffCount,
      multiRCount,
      fuzzyNaCount,
    };
  }, [rows]);

  const filtered = rows.filter(({ name, evaluation }) => {
    if (!name.toLowerCase().includes(search.trim().toLowerCase())) return false;
    if (filter === 'diff') return evaluation.hasDifference;
    if (filter === 'same') return !evaluation.hasDifference;
    if (filter === 'unknown') return evaluation.classical.combo.includes('?');
    if (filter === 'fuzzy_na') return evaluation.fuzzy.ranked.some((r) => r.score === null);
    return true;
  });

  const filterIndex = Math.max(0, DIFF_FILTERS.findIndex((f) => f.id === filter));

  return (
    <div className="kb-stack">
      {/* KPI Summary Strip */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">Classical vs. Default vs. Fuzzy — Comparative Analysis</h2>
            <p className="panel__subtitle">
              Side-by-side KRR / RCR comparison (TP-RCR Étape 5) across all 3 engines in <span className="mono">rules.py</span> &amp; <span className="mono">main.py</span>
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Badge tone="neutral">
              <span className="mono">{stats.multiRCount}</span> multi-R
            </Badge>
            <Badge tone="accent">
              <span className="mono">0</span> fuzzy dead zones
            </Badge>
          </div>
        </div>

        <div className="cmp-kpis cmp-kpis--6">
          <div className="cmp-kpi">
            <span className="cmp-kpi__val mono">{stats.total}</span>
            <span className="cmp-kpi__lbl">Total Students</span>
          </div>
          <div className="cmp-kpi">
            <span className="cmp-kpi__val mono">{stats.completeCombos} / 17</span>
            <span className="cmp-kpi__lbl">Classical Combos</span>
          </div>
          <div className="cmp-kpi">
            <span className="cmp-kpi__val mono">{stats.revisedCount}</span>
            <span className="cmp-kpi__lbl">Default Revisions</span>
          </div>
          <div className="cmp-kpi" data-highlight="true">
            <span className="cmp-kpi__val mono">{stats.diffCount}</span>
            <span className="cmp-kpi__lbl">Differences (C ≠ D)</span>
          </div>
          <div className="cmp-kpi">
            <span className="cmp-kpi__val mono">{stats.unknownCount}</span>
            <span className="cmp-kpi__lbl">Unknown (?) Classical</span>
          </div>
          <div className="cmp-kpi">
            <span className="cmp-kpi__val mono">{FUZZY_RULES.length}</span>
            <span className="cmp-kpi__lbl">Fuzzy Rules ({stats.fuzzyNaCount} w/ N/A)</span>
          </div>
        </div>
      </section>

      {/* 5-Axis 3-Paradigm Matrix */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">1. Structural &amp; Behavioral Comparison (5 Axes)</h2>
            <p className="panel__subtitle">
              Comparing <span className="mono">forward_chaining</span> vs. <span className="mono">default_reasoning</span> vs. <span className="mono">fuzzy_reasoning</span>
            </p>
          </div>
        </div>

        <div className="cmp-table-wrap">
          <table className="matrix-table">
            <thead>
              <tr>
                <th>Comparison Axis</th>
                <th className="matrix-th--cls">Classical Logic (Monotonic)</th>
                <th className="matrix-th--def">Default Logic (Reiter)</th>
                <th className="matrix-th--fuz">Fuzzy Logic (Mamdani)</th>
              </tr>
            </thead>
            <tbody>
              {PARADIGM_AXES.map((row) => (
                <tr key={row.axis}>
                  <td className="matrix-axis">{row.axis}</td>
                  <td>
                    <span className="matrix-tag matrix-tag--cls">{row.classical.tag}</span>
                    <div className="matrix-text">{row.classical.text}</div>
                  </td>
                  <td>
                    <span className="matrix-tag matrix-tag--def">{row.defaultLogic.tag}</span>
                    <div className="matrix-text">{row.defaultLogic.text}</div>
                  </td>
                  <td>
                    <span className="matrix-tag matrix-tag--fuz">{row.fuzzy.tag}</span>
                    <div className="matrix-text">{row.fuzzy.text}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3 Worked Examples (Live from state) */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">2. Worked Examples (Live from Student Profiles)</h2>
            <p className="panel__subtitle">Click any card to open its full interactive reasoning &amp; membership trace</p>
          </div>
        </div>

        <div className="case-grid">
          {FEATURED_CASES.map((c) => {
            const ev = rowMap.get(c.name);
            if (!ev) return null;
            return (
              <button
                key={c.name}
                type="button"
                className="case-card"
                data-tone={c.tone}
                onClick={() => onOpenStudent(c.name)}
              >
                <div className="case-card__top">
                  <div className="cmp-student">
                    <Avatar name={c.name} size={26} />
                    <span className="case-card__name">{c.name}</span>
                  </div>
                  <Badge tone={c.tone}>{c.tag}</Badge>
                </div>

                <div className="case-card__rows">
                  <div className="case-row" data-kind="cls">
                    <span>Classical</span>
                    <div className="status-pills">
                      {ev.classical.outcomes.map((o) => (
                        <StatusPill key={o.code} letter={o.letter} />
                      ))}
                    </div>
                  </div>
                  <div className="case-row" data-kind="def">
                    <span>Default</span>
                    <div className="status-pills">
                      {ev.defaultLogic.outcomes.map((o) => (
                        <StatusPill key={o.code} letter={o.letter} />
                      ))}
                    </div>
                  </div>
                  <div className="case-row" data-kind="fuz">
                    <span>Fuzzy</span>
                    <span className="mono case-fuzzy">{ev.fuzzy.topLabel}</span>
                  </div>
                </div>

                <p className="case-card__note">{c.note}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Batch Comparison Table */}
      <section className="panel">
        <div className="panel__head">
          <div className="search-box" style={{ width: 240, maxWidth: '100%' }}>
            <span className="search-box__icon">
              <Icon name="search" size={14} />
            </span>
            <input
              type="search"
              className="search-box__input"
              placeholder="Search student..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ width: 430, maxWidth: '100%' }}>
            <Segmented
              value={filterIndex}
              items={DIFF_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="seg-btn"
                  aria-pressed={filter === item.id}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            />
          </div>
        </div>

        <div className="cmp-table-wrap">
          <table className="cmp-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Classical (AI · SE · CS)</th>
                <th>Default (AI · SE · CS)</th>
                <th>Difference</th>
                <th>Fuzzy (AI · SE · CS)</th>
                <th>Fuzzy Top</th>
                <th>Triggered Revisions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ name, evaluation }) => (
                <tr
                  key={name}
                  className="cmp-table__row"
                  data-diff={evaluation.hasDifference ? 'true' : undefined}
                  onClick={() => onOpenStudent(name)}
                >
                  <td>
                    <div className="cmp-student">
                      <Avatar name={name} size={24} />
                      <span>{name}</span>
                    </div>
                  </td>
                  <td>
                    <div className="status-pills">
                      {evaluation.classical.outcomes.map((o) => (
                        <StatusPill key={o.code} letter={o.letter} />
                      ))}
                    </div>
                  </td>
                  <td>
                    <div className="status-pills">
                      {evaluation.defaultLogic.outcomes.map((o) => (
                        <StatusPill key={o.code} letter={o.letter} />
                      ))}
                    </div>
                  </td>
                  <td>
                    <Badge tone={evaluation.hasDifference ? 'warning' : 'neutral'}>
                      {evaluation.hasDifference ? 'YES' : 'NO'}
                    </Badge>
                  </td>
                  <td>
                    <div className="fuzzy-mini-scores">
                      {(['AI', 'SE', 'CS'] as const).map((code) => {
                        const r = evaluation.fuzzy.bySpecialty[code];
                        return (
                          <span
                            key={code}
                            className="fuzzy-mini-chip mono"
                            data-top={r.rank === 1 ? 'true' : undefined}
                            data-na={r.score === null ? 'true' : undefined}
                          >
                            {r.score === null ? 'N/A' : r.score.toFixed(0)}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td>
                    <span className="mono cmp-fuzzy-top">{evaluation.fuzzy.topLabel}</span>
                  </td>
                  <td>
                    <span className="mono cmp-revs">
                      {evaluation.defaultLogic.revisionIds.length > 0
                        ? evaluation.defaultLogic.revisionIds.join(', ')
                        : '—'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
