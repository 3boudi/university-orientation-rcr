import { Avatar, Badge, Icon, Row, Segmented } from '../kit';
import { evaluateStudent } from '../data/reasoningEngine';
import type { SpecialtyCode, StudentFacts } from '../types/orientation';

export type SpecialtyFilter = 'ALL' | SpecialtyCode | 'DIFF';

interface StudentListProps {
  students: Record<string, StudentFacts>;
  selectedName: string;
  onSelect: (name: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  filter: SpecialtyFilter;
  onFilterChange: (value: SpecialtyFilter) => void;
}

const FILTERS: { id: SpecialtyFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'AI', label: 'AI' },
  { id: 'SE', label: 'SE' },
  { id: 'CS', label: 'CS' },
  { id: 'DIFF', label: 'Diff' },
];

export function StudentList({
  students,
  selectedName,
  onSelect,
  search,
  onSearchChange,
  filter,
  onFilterChange,
}: StudentListProps) {
  const evaluatedEntries = Object.entries(students).map(([name, facts]) => ({
    name,
    facts,
    evaluation: evaluateStudent(facts),
  }));

  const entries = evaluatedEntries.filter(({ name, evaluation }) => {
    const matchesSearch = name.toLowerCase().includes(search.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'ALL') return true;
    if (filter === 'DIFF') return evaluation.hasDifference;
    return evaluation.classical.outcomes.some(
      (item) => item.code === filter && (item.letter === 'A' || item.letter === 'R'),
    );
  });

  const filterIndex = Math.max(
    0,
    FILTERS.findIndex((f) => f.id === filter),
  );

  return (
    <section className="panel" aria-label="Student register">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">Student Profiles</h2>
          <p className="panel__subtitle">
            {entries.length} of {Object.keys(students).length} shown
          </p>
        </div>
      </div>

      <div className="panel__controls">
        <div className="search-box">
          <span className="search-box__icon">
            <Icon name="search" size={14} />
          </span>
          <input
            type="search"
            className="search-box__input"
            placeholder="Filter by name..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Filter students by name"
          />
        </div>

        <Segmented
          value={filterIndex}
          items={FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="seg-btn"
              aria-pressed={filter === item.id}
              onClick={() => onFilterChange(item.id)}
            >
              {item.label}
            </button>
          ))}
        />
      </div>

      <div className="student-list" role="list">
        {entries.length === 0 ? (
          <div className="empty-state">No students match this filter.</div>
        ) : (
          entries.map(({ name, evaluation }) => {
            const { classical, defaultLogic, hasDifference } = evaluation;
            return (
              <button
                key={name}
                type="button"
                className="student-row-btn"
                onClick={() => onSelect(name)}
                aria-current={selectedName === name ? 'true' : undefined}
              >
                <Row
                  pad={10}
                  selected={selectedName === name}
                  lead={<Avatar name={name} size={28} />}
                  title={name}
                  subtitle={
                    <span className="mono student-row-combos">
                      C: {classical.combo} · D: {defaultLogic.combo}
                    </span>
                  }
                  meta={
                    hasDifference ? (
                      <Badge tone="warning">Diff</Badge>
                    ) : (
                      <Badge tone={classical.combo.includes('R') ? 'accent' : 'neutral'}>
                        <span className="mono">{classical.combo.replace(/ /g, '')}</span>
                      </Badge>
                    )
                  }
                />
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
