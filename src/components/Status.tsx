import { type Component, For } from 'solid-js';
import type { ElapsedStats } from '../lib/tally';

export interface StatusProps {
  readonly stats: ElapsedStats;
}

interface StatRow {
  readonly label: string;
  readonly value: string;
}

/**
 * 「DAYS SURVIVED」の大型数字 + 経過年/月/週/時間 4 行を表示する。
 *
 * 各 `<dd>` に `class="glitch-inject"` と `data-original` を付与しており、
 * `SystemLog` の `startGlitchCycle` がそれを拾って一時的にグリッチさせる。
 */
export const Status: Component<StatusProps> = (props) => {
  const rows = (): readonly StatRow[] => [
    { label: '経過年数', value: `${props.stats.years}年` },
    { label: '経過月数', value: `${props.stats.months.toLocaleString()}ヶ月` },
    { label: '経過週数', value: `${props.stats.weeks.toLocaleString()}週` },
    { label: '経過時間', value: `${props.stats.hours.toLocaleString()}時間` },
  ];

  const daysText = (): string => props.stats.days.toLocaleString();

  return (
    <section class="panel status-panel" aria-label="経過ステータス">
      <div class="status-panel__main">
        <div class="status-panel__main-num glitch-inject" data-original={daysText()}>
          {daysText()}
        </div>
        <div class="status-panel__main-label">DAYS SURVIVED</div>
      </div>
      <dl class="status-grid">
        <For each={rows()}>
          {(row) => (
            <>
              <dt class="status-grid__label">{row.label}</dt>
              <dd class="status-grid__value glitch-inject" data-original={row.value}>
                {row.value}
              </dd>
            </>
          )}
        </For>
      </dl>
    </section>
  );
};
