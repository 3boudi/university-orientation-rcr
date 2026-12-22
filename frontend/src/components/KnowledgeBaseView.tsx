import { useState } from 'react';
import { Badge, Icon, Segmented } from '../kit';
import {
  ACCESS_CONDITIONS,
  CRITERIA,
  SPECIALTIES,
  SPECIALTY_CODES,
} from '../data/knowledgeBase';
import {
  CLASSICAL_RULES,
  DEFAULT_RULES,
  DOMAIN_CRITERIA,
  FUZZY_INPUTS,
  FUZZY_RULES,
  formatCondition,
} from '../data/reasoningEngine';
import { FuzzyMembershipChart } from './FuzzyMembershipChart';
import type { ClassicalRuleCategory } from '../types/orientation';

type RuleFilter = 'all' | ClassicalRuleCategory;

const RULE_FILTERS: { id: RuleFilter; label: string }[] = [
  { id: 'all', label: `All (${CLASSICAL_RULES.length})` },
  { id: 'access', label: 'Access' },
  { id: 'non_access', label: 'Non-Access' },
  { id: 'dominance', label: 'Beats' },
  { id: 'recommendation', label: 'Recommend' },
];

const CATEGORY_LABEL: Record<ClassicalRuleCategory, string> = {
  access: 'Access',
  non_access: 'Non-Access',
  dominance: 'Dominance',
  recommendation: 'Recommendation',
};

export function KnowledgeBaseView() {
  const [ruleFilter, setRuleFilter] = useState<RuleFilter>('all');

  const filteredClassical = CLASSICAL_RULES.filter((rule) =>
    ruleFilter === 'all' ? true : rule.category === ruleFilter,
  );

  const filterIndex = Math.max(
    0,
    RULE_FILTERS.findIndex((f) => f.id === ruleFilter),
  );

  return (
    <div className="kb-stack">
      {/* 1. Specialties, Access Conditions & Domain Comparison Criteria */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">Specialties, Access Conditions &amp; Domain Criteria</h2>
            <p className="panel__subtitle">
              3 target specialties, admission thresholds (/20), and pairwise <span className="mono">Beats(X, Y)</span> criteria order
            </p>
          </div>
          <Badge tone="neutral">
            <span className="mono">{SPECIALTY_CODES.length}</span> tracks
          </Badge>
        </div>

        <div className="kb-specialties">
          {SPECIALTY_CODES.map((code) => {
            const thresholds = Object.entries(ACCESS_CONDITIONS[code]);
            const [interest, grade, skill] = DOMAIN_CRITERIA[code];
            return (
              <div key={code} className="kb-spec-card" data-specialty={code}>
                <div className="kb-spec-card__head">
                  <span className="kb-spec-card__code">{code}</span>
                  <Badge tone="neutral">Min. thresholds</Badge>
                </div>
                <div className="kb-spec-card__name">{SPECIALTIES[code]}</div>
                <div className="kb-spec-card__chips">
                  {thresholds.map(([criterion, min]) => (
                    <span key={criterion} className="kb-chip">
                      <span>{criterion}</span>
                      <span className="kb-chip__val">≥ {min}</span>
                    </span>
                  ))}
                </div>
                <div className="kb-domain-order">
                  <span className="kb-domain-order__lbl">Beats order:</span>
                  <span className="mono">{interest} → {grade} → {skill}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Orientation Criteria */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">Orientation Criteria</h2>
            <p className="panel__subtitle">
              10 modeled student attributes grouped across 3 dimensions
            </p>
          </div>
          <Badge tone="neutral">
            <span className="mono">0 – 20</span> scale
          </Badge>
        </div>

        <div className="kb-criteria-grid">
          <div className="kb-crit-group">
            <div className="kb-crit-group__head">
              <span className="kb-crit-group__title">Academic Results</span>
              <span className="kb-crit-group__count mono">{CRITERIA.academic_results.length}</span>
            </div>
            <div className="kb-crit-group__pills">
              {CRITERIA.academic_results.map((attr) => (
                <span key={attr} className="kb-attr-pill">{attr}</span>
              ))}
            </div>
          </div>

          <div className="kb-crit-group">
            <div className="kb-crit-group__head">
              <span className="kb-crit-group__title">Skills</span>
              <span className="kb-crit-group__count mono">{CRITERIA.skills.length}</span>
            </div>
            <div className="kb-crit-group__pills">
              {CRITERIA.skills.map((attr) => (
                <span key={attr} className="kb-attr-pill">{attr}</span>
              ))}
            </div>
          </div>

          <div className="kb-crit-group">
            <div className="kb-crit-group__head">
              <span className="kb-crit-group__title">Specialty Interests</span>
              <span className="kb-crit-group__count mono">{CRITERIA.interests.length}</span>
            </div>
            <div className="kb-crit-group__pills">
              {CRITERIA.interests.map((attr) => (
                <span key={attr} className="kb-attr-pill">{attr}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Reiter Default Rules (D1 - D7) */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">Default Reasoning Rules — Reiter (D1–D7)</h2>
            <p className="panel__subtitle">
              Non-monotonic rules <span className="mono">α : M(β) / γ</span> from <span className="mono">DEFAULT_RULES</span> in <span className="mono">rules.py</span>
            </p>
          </div>
          <Badge tone="warning">
            <span className="mono">{DEFAULT_RULES.length}</span> defaults
          </Badge>
        </div>

        <div className="kb-rules-list">
          {DEFAULT_RULES.map((rule) => (
            <div key={rule.id} className="kb-rule-row">
              <div className="kb-rule-row__id">
                <span className="kb-rule-code">{rule.id}</span>
                <Badge tone={rule.category === 'recommendation' ? 'accent' : 'neutral'}>
                  {rule.category === 'recommendation' ? 'Recommend' : 'Access'}
                </Badge>
              </div>

              <div className="kb-rule-row__expr">
                <div className="kb-rule-row__premises">
                  {rule.if.map((cond, idx) => (
                    <span key={formatCondition(cond)} className="kb-rule-cond">
                      {idx > 0 && <span className="kb-rule-op">AND</span>}
                      <span className="kb-cond-pill">{formatCondition(cond)}</span>
                    </span>
                  ))}
                  <span className="kb-rule-op kb-rule-op--unless">UNLESS</span>
                  {rule.unless.map((exc, idx) => (
                    <span key={formatCondition(exc)} className="kb-rule-cond">
                      {idx > 0 && <span className="kb-rule-op">OR</span>}
                      <span className="kb-cond-pill kb-cond-pill--exc">{formatCondition(exc)}</span>
                    </span>
                  ))}
                </div>

                <span className="kb-rule-arrow" aria-hidden="true">
                  <Icon name="arrow" size={14} />
                </span>

                <span className="kb-conclusion-pill" data-kind={rule.category}>
                  {rule.then}
                </span>
              </div>

              <div className="kb-rule-row__target">
                <Badge tone="neutral">
                  <span className="mono">{rule.specialty}</span>
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Classical Logic Rules (R1 - R12 + Beats) */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">Classical Logic Rules (Forward Chaining)</h2>
            <p className="panel__subtitle">
              Monotonic propositional &amp; pairwise dominance rules from <span className="mono">RULES</span> in <span className="mono">rules.py</span>
            </p>
          </div>

          <div style={{ width: 440, maxWidth: '100%' }}>
            <Segmented
              value={filterIndex}
              items={RULE_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="seg-btn"
                  aria-pressed={ruleFilter === item.id}
                  onClick={() => setRuleFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            />
          </div>
        </div>

        <div className="kb-rules-list">
          {filteredClassical.map((rule) => (
            <div key={rule.id} className="kb-rule-row">
              <div className="kb-rule-row__id">
                <span className="kb-rule-code">{rule.id}</span>
                <Badge
                  tone={
                    rule.category === 'recommendation'
                      ? 'accent'
                      : rule.category === 'non_access'
                        ? 'danger'
                        : 'neutral'
                  }
                >
                  {CATEGORY_LABEL[rule.category]}
                </Badge>
              </div>

              <div className="kb-rule-row__expr">
                <div className="kb-rule-row__premises">
                  {rule.if.map((cond, idx) => (
                    <span key={formatCondition(cond)} className="kb-rule-cond">
                      {idx > 0 && <span className="kb-rule-op">AND</span>}
                      <span className="kb-cond-pill">{formatCondition(cond)}</span>
                    </span>
                  ))}
                </div>

                <span className="kb-rule-arrow" aria-hidden="true">
                  <Icon name="arrow" size={14} />
                </span>

                <span className="kb-conclusion-pill" data-kind={rule.category}>
                  {rule.then}
                </span>
              </div>

              <div className="kb-rule-row__target">
                <Badge tone="neutral">
                  <span className="mono">{rule.specialty}</span>
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </section>
      {/* 5. Fuzzy Logic Membership Functions & Rules (Mamdani) */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">Fuzzy Logic — Membership Functions &amp; Rules (Mamdani)</h2>
            <p className="panel__subtitle">
              3 linguistic inputs (<span className="mono">0–20</span>), 1 suitability output (<span className="mono">0–100</span>), and <span className="mono">F1–F19</span> rules (<span className="mono">0</span> dead zones)
            </p>
          </div>
          <Badge tone="accent">
            <span className="mono">{FUZZY_RULES.length}</span> rules
          </Badge>
        </div>

        <div className="kb-fuzzy-charts">
          <FuzzyMembershipChart mode="input" title="Input Membership Functions (Academic · Skills · Interest)" />
          <FuzzyMembershipChart mode="output" title="Output Membership Functions (Suitability 0–100)" />
        </div>

        <div className="kb-fuzzy-inputs">
          {SPECIALTY_CODES.map((code) => {
            const spec = FUZZY_INPUTS[code];
            return (
              <div key={code} className="kb-fuzzy-input-row">
                <span className="kb-spec-card__code">{code}</span>
                <span className="mono">Academic = avg({spec.academic.join(', ')})</span>
                <span className="mono">Skills = avg({spec.skills.join(', ')})</span>
                <span className="mono">Interest = {spec.interest}</span>
              </div>
            );
          })}
        </div>

        <div className="kb-rules-list">
          {FUZZY_RULES.map((rule) => (
            <div key={rule.id} className="kb-rule-row">
              <div className="kb-rule-row__id">
                <span className="kb-rule-code">{rule.id}</span>
                <Badge tone={rule.group === 'core' ? 'accent' : 'neutral'}>
                  {rule.group === 'core' ? 'Core TP' : 'Coverage'}
                </Badge>
              </div>

              <div className="kb-rule-row__expr">
                <div className="kb-rule-row__premises">
                  {rule.if.map(([v, t], idx) => (
                    <span key={`${v}-${t}`} className="kb-rule-cond">
                      {idx > 0 && <span className="kb-rule-op">AND</span>}
                      <span className="kb-cond-pill">{v} is {t}</span>
                    </span>
                  ))}
                </div>
                <span className="kb-rule-arrow" aria-hidden="true">
                  <Icon name="arrow" size={14} />
                </span>
                <span
                  className="kb-conclusion-pill"
                  data-kind={rule.then === 'Élevé' ? 'recommendation' : rule.then === 'Moyen' ? 'dominance' : 'non_access'}
                >
                  Suitability is {rule.then}
                </span>
              </div>

              <div className="kb-rule-row__target">
                <Badge tone="neutral">
                  <span className="mono">Mamdani</span>
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
