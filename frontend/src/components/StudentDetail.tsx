import { useState } from 'react';
import { Avatar, Badge, Button, Chart, Check, Divider, Meter, Segmented } from '../kit';
import {
  CRITERIA,
  computeAcademicAverage,
  evaluateAccessConditions,
} from '../data/knowledgeBase';
import { evaluateStudent } from '../data/reasoningEngine';
import { FuzzyMembershipChart } from './FuzzyMembershipChart';
import type { FactKey, SpecialtyCode, SpecialtyStatusLetter, StudentFacts } from '../types/orientation';

interface StudentDetailProps {
  name: string;
  facts: StudentFacts;
  isModified: boolean;
  onUpdateFact: (key: FactKey, value: number | null) => void;
  onReset: () => void;
}

type TraceTab = 'both' | 'fuzzy' | 'classical' | 'default';

const TRACE_TABS: { id: TraceTab; label: string }[] = [
  { id: 'both', label: 'C vs D' },
  { id: 'fuzzy', label: 'Fuzzy' },
  { id: 'classical', label: 'Classical' },
  { id: 'default', label: 'Default' },
];

const GROUP_META: { key: keyof typeof CRITERIA; title: string }[] = [
  { key: 'academic_results', title: 'Academic Results' },
  { key: 'skills', title: 'Skills' },
  { key: 'interests', title: 'Specialty Interests' },
];

function badgeToneForLetter(letter: SpecialtyStatusLetter): 'accent' | 'success' | 'danger' | 'warning' {
  if (letter === 'R') return 'accent';
  if (letter === 'A') return 'success';
  if (letter === 'N') return 'danger';
  return 'warning';
}

export function StudentDetail({
  name,
  facts,
  isModified,
  onUpdateFact,
  onReset,
}: StudentDetailProps) {
  const [traceTab, setTraceTab] = useState<TraceTab>('both');
  const [fuzzySpec, setFuzzySpec] = useState<SpecialtyCode>('AI');

  const accessResults = evaluateAccessConditions(facts);
  const { classical, defaultLogic, fuzzy, hasDifference } = evaluateStudent(facts);
  const avg = computeAcademicAverage(facts);
  const activeFuzzy = fuzzy.bySpecialty[fuzzySpec];

  const profileSeries = [
    facts.Algorithms,
    facts.Programming,
    facts.Mathematics,
    facts.AlgorithmicSkill,
    facts.ProgrammingSkill,
    facts.NetworkSkill,
    facts.AnalyticalSkill,
    facts.InterestAI,
    facts.InterestSE,
    facts.InterestCS,
  ];

  const handleNumberChange = (key: FactKey, raw: string) => {
    if (raw === '') {
      onUpdateFact(key, null);
      return;
    }
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    onUpdateFact(key, Math.max(0, Math.min(20, parsed)));
  };

  const stepFact = (key: FactKey, delta: number) => {
    const next = Math.max(0, Math.min(20, Number(((facts[key] ?? 0) + delta).toFixed(1))));
    onUpdateFact(key, next);
  };

  const hasMissingValues = profileSeries.some((value) => value === null);
  const traceTabIndex = Math.max(0, TRACE_TABS.findIndex((t) => t.id === traceTab));
  const fuzzySpecIndex = Math.max(0, ['AI', 'SE', 'CS'].indexOf(fuzzySpec));

  return (
    <section className="panel" aria-label={`${name} dossier`}>
      <div className="panel__head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Avatar name={name} size={34} />
          <div>
            <h1 className="panel__title">{name}</h1>
            <p className="panel__subtitle">
              Classical <span className="mono">{classical.combo}</span>
              {' · '}
              Default <span className="mono">{defaultLogic.combo}</span>
              {' · '}
              Fuzzy Top <span className="mono">{fuzzy.topLabel}</span>
              {isModified ? ' · live edited' : ''}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {hasDifference && <Badge tone="warning">C ≠ D</Badge>}
          <Button
            variant={isModified ? 'primary' : 'secondary'}
            size="medium"
            onClick={isModified ? onReset : undefined}
            style={!isModified ? { opacity: 0.5, pointerEvents: 'none' } : undefined}
          >
            Reset
          </Button>
        </div>
      </div>

      <div className="detail-body">
        <div className="studio-hero">
          <div className="studio-hero__stats">
            <div className="studio-hero__figure">
              <span className="studio-hero__big">{avg === null ? '—' : avg.toFixed(1)}</span>
              <Badge tone={avg === null ? 'neutral' : avg >= 14 ? 'success' : avg >= 10 ? 'accent' : 'neutral'}>
                <span className="mono">{avg === null ? 'Incomplete' : '/ 20'}</span>
              </Badge>
            </div>
            <span className="studio-hero__caption">
              {avg === null
                ? 'Missing grades present — Classical stays unknown (?) while Default applies Reiter rules'
                : 'Academic average (Algorithms, Programming, Mathematics)'}
            </span>
          </div>

          <div className="studio-hero__chart" aria-label="10-criteria profile curve">
            {hasMissingValues ? (
              <span className="studio-hero__chart-missing">
                Profile curve unavailable while values are missing (null)
              </span>
            ) : (
              <>
                <Chart
                  data={profileSeries.filter((value): value is number => value !== null)}
                  width={270}
                  height={64}
                  max={20}
                  area
                  dot
                />
                <div className="studio-hero__chart-labels">
                  <span>Grades</span>
                  <span>Skills</span>
                  <span>Interests</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Specialty Outcomes: Classical vs Default vs Fuzzy Suitability */}
        <div className="criteria-section">
          <h3 className="criteria-section__title">Specialty Conclusions (Classical · Default · Fuzzy Suitability)</h3>
          <div className="access-grid">
            {accessResults.map((item, idx) => {
              const clsOutcome = classical.outcomes[idx];
              const defOutcome = defaultLogic.outcomes[idx];
              const fuzOutcome = fuzzy.bySpecialty[item.code];
              const differs = clsOutcome.letter !== defOutcome.letter;
              return (
                <div
                  key={item.code}
                  className="access-item"
                  data-accessible={clsOutcome.letter === 'R' || clsOutcome.letter === 'A' ? 'true' : clsOutcome.letter === '?' ? 'unknown' : 'false'}
                  data-specialty={item.code}
                >
                  <div className="access-item__top">
                    <span className="access-item__left">
                      <Check on={clsOutcome.letter === 'R' || defOutcome.letter === 'R'} size={16} />
                      <span className="access-item__code">{item.code}</span>
                    </span>
                    {differs && <Badge tone="warning">C ≠ D</Badge>}
                  </div>
                  <span className="access-item__name">{item.name}</span>

                  <div className="outcome-pair">
                    <div className="outcome-row">
                      <span className="outcome-row__engine">Classical</span>
                      <Badge tone={badgeToneForLetter(clsOutcome.letter)}>
                        <span className="mono">{clsOutcome.letter}</span> · {clsOutcome.label}
                      </Badge>
                    </div>
                    <div className="outcome-row">
                      <span className="outcome-row__engine">Default</span>
                      <Badge tone={badgeToneForLetter(defOutcome.letter)}>
                        <span className="mono">{defOutcome.letter}</span> · {defOutcome.label}
                      </Badge>
                    </div>
                    <div className="outcome-row">
                      <span className="outcome-row__engine">Fuzzy</span>
                      <Badge tone={fuzOutcome.score === null ? 'neutral' : fuzOutcome.rank === 1 ? 'accent' : 'neutral'}>
                        {fuzOutcome.score === null ? 'N/A' : (
                          <>
                            <span className="mono">{fuzOutcome.score.toFixed(1)}%</span>
                            {' '}· #{fuzOutcome.rank}
                          </>
                        )}
                      </Badge>
                    </div>
                  </div>

                  <div className="access-checks">
                    {item.checks.map((check) => (
                      <div
                        key={check.criterion}
                        className="access-check"
                        data-met={check.met === null ? 'unknown' : String(check.met)}
                      >
                        <span>{check.criterion}</span>
                        <span className="access-check__val">
                          {check.actual === null ? 'null' : check.actual} / ≥{check.required}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <Divider />

        {/* Live Proof Traces */}
        <div className="criteria-section">
          <div className="trace-head">
            <h3 className="criteria-section__title">Live Deduction, Revision &amp; Fuzzy Trace</h3>
            <div style={{ width: 340, maxWidth: '100%' }}>
              <Segmented
                value={traceTabIndex}
                items={TRACE_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="seg-btn"
                    aria-pressed={traceTab === t.id}
                    onClick={() => setTraceTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              />
            </div>
          </div>

          {traceTab === 'fuzzy' ? (
            <div className="fuzzy-panel">
              <div className="fuzzy-panel__head">
                <div style={{ width: 360, maxWidth: '100%' }}>
                  <Segmented
                    value={fuzzySpecIndex}
                    items={(['AI', 'SE', 'CS'] as SpecialtyCode[]).map((code) => {
                      const r = fuzzy.bySpecialty[code];
                      return (
                        <button
                          key={code}
                          type="button"
                          className="seg-btn"
                          aria-pressed={fuzzySpec === code}
                          onClick={() => setFuzzySpec(code)}
                        >
                          {code} · {r.score === null ? 'N/A' : `${r.score.toFixed(1)}%`}
                        </button>
                      );
                    })}
                  />
                </div>
                <span className="fuzzy-note">
                  Suitability is separate from official Classical / Default access status.
                </span>
              </div>

              {activeFuzzy.score === null ? (
                <div className="trace-card">
                  <p className="trace-empty">
                    Cannot compute Fuzzy Suitability for {fuzzySpec} while a required input is missing (null).
                  </p>
                </div>
              ) : (
                <>
                  <div className="mf-grid-3">
                    <FuzzyMembershipChart
                      mode="input"
                      title="Academic Level"
                      value={activeFuzzy.inputs.Academic}
                      mu={activeFuzzy.mu?.Academic}
                      compact
                    />
                    <FuzzyMembershipChart
                      mode="input"
                      title="Skills Level"
                      value={activeFuzzy.inputs.Skills}
                      mu={activeFuzzy.mu?.Skills}
                      compact
                    />
                    <FuzzyMembershipChart
                      mode="input"
                      title="Interest Level"
                      value={activeFuzzy.inputs.Interest}
                      mu={activeFuzzy.mu?.Interest}
                      compact
                    />
                  </div>

                  <div className="fuzzy-bottom-grid">
                    <div className="trace-card" data-engine="fuzzy">
                      <div className="trace-card__head">
                        <span className="trace-card__title">Activated Mamdani Rules (MIN → MAX)</span>
                        <Badge tone="accent">
                          <span className="mono">{activeFuzzy.fired.length}</span> fired
                        </Badge>
                      </div>
                      <div className="fuzzy-rule-list">
                        {activeFuzzy.fired.map((r) => (
                          <div key={r.id} className="fuzzy-rule-row">
                            <span className="fuzzy-rule-id mono">{r.id}</span>
                            <span className="fuzzy-rule-conds mono">
                              {r.conditions.map(([v, t]) => `${v}:${t}`).join(' ∧ ')}
                            </span>
                            <div className="fuzzy-alpha-bar">
                              <Meter value={r.alpha} tone={r.then === 'Élevé' ? 'accent' : r.then === 'Moyen' ? 'warning' : 'danger'} />
                              <span className="mono fuzzy-alpha-val">α={r.alpha.toFixed(2)}</span>
                            </div>
                            <Badge tone={r.then === 'Élevé' ? 'accent' : r.then === 'Moyen' ? 'warning' : 'neutral'}>
                              {r.then}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>

                    <FuzzyMembershipChart
                      mode="output"
                      title={`Output Suitability — ${fuzzySpec} (Centroid)`}
                      aggregatedCurve={activeFuzzy.aggregatedCurve}
                      centroid={activeFuzzy.score}
                    />
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="trace-grid" data-cols={traceTab === 'both' ? '2' : '1'}>
              {(traceTab === 'both' || traceTab === 'classical') && (
                <div className="trace-card">
                  <div className="trace-card__head">
                    <span className="trace-card__title">Classical Logic (Forward Chaining)</span>
                    <Badge tone="neutral">
                      <span className="mono">{classical.fired.length}</span> rules fired
                    </Badge>
                  </div>

                  {classical.fired.length === 0 ? (
                    <p className="trace-empty">No classical rules fired.</p>
                  ) : (
                    <div className="trace-list">
                      {classical.fired.map((step) => (
                        <div key={step.rule.id} className="trace-step">
                          <span className="trace-step__id">{step.rule.id}</span>
                          <span className="trace-step__body">
                            <span className="trace-step__prem">{step.explainedPremises.join(' AND ')}</span>
                            <span className="trace-step__arrow">⇒</span>
                            <span
                              className="trace-step__concl"
                              data-kind={step.rule.category}
                            >
                              {step.rule.then}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {classical.justifications.length > 0 && (
                    <div className="trace-justif">
                      <div className="trace-justif__title">Not recommended (why)</div>
                      {classical.justifications.map((j) => (
                        <div key={j.code} className="trace-justif__row">
                          <span className="mono trace-justif__code">{j.code} ({j.ruleId})</span>
                          <span className="trace-justif__detail">{j.failedPremises.join(' ; ')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {(traceTab === 'both' || traceTab === 'default') && (
                <div className="trace-card" data-engine="default">
                  <div className="trace-card__head">
                    <span className="trace-card__title">Default Logic (Reiter W + D)</span>
                    <Badge tone={defaultLogic.revisionIds.length > 0 ? 'warning' : 'success'}>
                      <span className="mono">{defaultLogic.revisionIds.length}</span> revised
                    </Badge>
                  </div>

                  {defaultLogic.trace.length === 0 ? (
                    <p className="trace-empty">No default rules applicable.</p>
                  ) : (
                    <div className="trace-list">
                      {defaultLogic.trace.map((step) => (
                        <div
                          key={step.rule.id}
                          className="trace-step"
                          data-revised={step.revised ? 'true' : 'false'}
                        >
                          <span className="trace-step__id">{step.rule.id}</span>
                          <span className="trace-step__body">
                            <span className="trace-step__prem">{step.explainedPremises.join(' AND ')}</span>
                            <span className="trace-step__arrow">⇒</span>
                            <span className="trace-step__concl" data-kind={step.revised ? 'non_access' : 'recommendation'}>
                              {step.rule.then}
                            </span>
                            <Badge tone={step.revised ? 'danger' : 'success'}>
                              {step.revised ? 'REVISED' : 'Kept'}
                            </Badge>
                            {step.revised && (
                              <span className="trace-step__exc">
                                Exception: {step.contrary.join(' ; ')}
                              </span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <Divider />

        {/* Live Editable Facts */}
        {GROUP_META.map((group) => {
          const keys = CRITERIA[group.key] as FactKey[];
          return (
            <div key={group.key} className="criteria-section">
              <h3 className="criteria-section__title">{group.title}</h3>
              <div className="fact-rows">
                {keys.map((factKey) => {
                  const value = facts[factKey];
                  const tone = value === null ? 'ink' : value >= 14 ? 'success' : value >= 10 ? 'accent' : 'ink';
                  return (
                    <div key={factKey} className="fact-row">
                      <span className="fact-row__label">{factKey}</span>
                      <span className="fact-row__meter">
                        {value === null ? (
                          <span className="fact-row__missing">Unknown (null)</span>
                        ) : (
                          <Meter value={value / 20} tone={tone} />
                        )}
                      </span>
                      <div className="stepper">
                        <button
                          type="button"
                          className="stepper__btn"
                          onClick={() => stepFact(factKey, -0.5)}
                          aria-label={`Decrease ${factKey}`}
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={20}
                          step={0.5}
                          placeholder="—"
                          className="stepper__input"
                          value={value ?? ''}
                          onChange={(e) => handleNumberChange(factKey, e.target.value)}
                          aria-label={`${factKey} for ${name}`}
                        />
                        <button
                          type="button"
                          className="stepper__btn"
                          onClick={() => stepFact(factKey, 0.5)}
                          aria-label={`Increase ${factKey}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
