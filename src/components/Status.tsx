import { type Component, For } from 'solid-js';
import type { ElapsedStats } from '../lib/tally';

export interface StatusProps {
  readonly stats: ElapsedStats;
}

interface StatRow {
  readonly label: string;
  readonly value: string;
  readonly meta: string;
}

/**
 * 「DAYS SURVIVED」の大型数字 + 経過年/月/週/時間 4 行を表示する。
 *
 * 各 `<dd>` に `class="glitch-inject"` と `data-original` を付与しており、
 * `SystemLog` の `startGlitchCycle` がそれを拾って一時的にグリッチさせる。
 *
 * Round 2 で各行に小さい謎メタ情報 (`// CYCLE undefined` 等) を追加し、
 * main label の `STAGE NaN` 部分も glitch 対象にした。
 */
export const Status: Component<StatusProps> = (props) => {
  const rows = (): readonly StatRow[] => [
    { label: '経過年数', value: `${props.stats.years}年`, meta: '// CYCLE undefined' },
    { label: '経過月数', value: `${props.stats.months.toLocaleString()}ヶ月`, meta: '// 0x????' },
    {
      label: '経過週数',
      value: `${props.stats.weeks.toLocaleString()}週`,
      meta: '// \u221e overflow',
    },
    {
      label: '経過時間',
      value: `${props.stats.hours.toLocaleString()}時間`,
      meta: '// (estimated)',
    },
  ];

  const daysText = (): string => props.stats.days.toLocaleString();

  return (
    <section class="panel status-panel" aria-label="経過ステータス">
      <div class="status-panel__main">
        <div class="status-panel__main-num glitch-inject" data-original={daysText()}>
          {daysText()}
        </div>
        <div class="status-panel__main-label">
          DAYS SURVIVED
          <span class="status-panel__main-label-meta glitch-inject" data-original="// STAGE NaN">
            {'// STAGE NaN'}
          </span>
        </div>
      </div>
      <dl class="status-grid">
        <For each={rows()}>
          {(row) => (
            <>
              <dt class="status-grid__label">{row.label}</dt>
              <dd class="status-grid__value">
                <span class="status-grid__num glitch-inject" data-original={row.value}>
                  {row.value}
                </span>
                <span class="status-grid__meta">{row.meta}</span>
              </dd>
            </>
          )}
        </For>
      </dl>
    </section>
  );
};
