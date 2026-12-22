import { useMemo, useState } from 'react';
import { Avatar, Badge, Icon, Segmented } from '../kit';
import { evaluateStudent } from '../data/reasoningEngine';
import type { SpecialtyStatusLetter, StudentFacts } from '../types/orientation';

interface ComparisonViewProps {
  students: Record<string, StudentFacts>;
  onOpenStudent: (name: string) => void;
}

type DiffFilter = 'all' | 'diff' | 'same' | 'unknown';

const DIFF_FILTERS: { id: DiffFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'diff', label: 'Diff (YES)' },
  { id: 'same', label: 'Same (NO)' },
  { id: 'unknown', label: 'Has ?' },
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

  const stats = useMemo(() => {
    const completeCombos = new Set<string>();
    let unknownCount = 0;
    let revisedCount = 0;
    let diffCount = 0;
    let multiRCount = 0;

    for (const { evaluation } of rows) {
      const cRaw = evaluation.classical.combo.replace(/ /g, '');
      const dRaw = evaluation.defaultLogic.combo.replace(/ /g, '');
      if (cRaw.includes('?')) unknownCount += 1;
      else completeCombos.add(cRaw);
      if (evaluation.defaultLogic.revisionIds.length > 0) revisedCount += 1;
      if (evaluation.hasDifference) diffCount += 1;
      if ((dRaw.match(/R/g) ?? []).length > 1) multiRCount += 1;
    }

    return {
      total: rows.length,
      completeCombos: completeCombos.size,
      unknownCount,
      revisedCount,
      diffCount,
      multiRCount,
    };
  }, [rows]);

  const filtered = rows.filter(({ name, evaluation }) => {
    if (!name.toLowerCase().includes(search.trim().toLowerCase())) return false;
    if (filter === 'diff') return evaluation.hasDifference;
    if (filter === 'same') return !evaluation.hasDifference;
    if (filter === 'unknown') return evaluation.classical.combo.includes('?');
    return true;
  });

  const filterIndex = Math.max(0, DIFF_FILTERS.findIndex((f) => f.id === filter));

  return (
    <div className="kb-stack">
      {/* KPI Summary Strip */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">Classical vs. Default Reasoning — Batch Comparison</h2>
            <p className="panel__subtitle">
              Mirrors <span className="mono">TESTS &amp; COMPARAISON</span> in <span className="mono">main.py</span> across all student profiles
            </p>
          </div>
          <Badge tone="accent">
            <span className="mono">{stats.multiRCount}</span> multi-R
          </Badge>
        </div>

        <div className="cmp-kpis">
          <div className="cmp-kpi">
            <span className="cmp-kpi__val mono">{stats.total}</span>
            <span className="cmp-kpi__lbl">Total Students</span>
          </div>
          <div className="cmp-kpi">
            <span className="cmp-kpi__val mono">{stats.completeCombos} / 17</span>
            <span className="cmp-kpi__lbl">Classical Complete Combos</span>
          </div>
          <div className="cmp-kpi">
            <span className="cmp-kpi__val mono">{stats.revisedCount}</span>
            <span className="cmp-kpi__lbl">Profiles with Revisions</span>
          </div>
          <div className="cmp-kpi" data-highlight="true">
            <span className="cmp-kpi__val mono">{stats.diffCount}</span>
            <span className="cmp-kpi__lbl">Differences (C ≠ D)</span>
          </div>
          <div className="cmp-kpi">
            <span className="cmp-kpi__val mono">{stats.unknownCount}</span>
            <span className="cmp-kpi__lbl">Unknown (?) in Classical</span>
          </div>
        </div>
      </section>

      {/* Comparison Table */}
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

          <div style={{ width: 340, maxWidth: '100%' }}>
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
