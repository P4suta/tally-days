import { type Component, createMemo, createSignal, onMount, Show } from 'solid-js';
import { buildElapsedStats, buildTallyStructure, diffDays } from '../lib/tally';
import { BirthdayInput } from './BirthdayInput';
import { CrtOverlay } from './CrtOverlay';
import { Header } from './Header';
import { Status } from './Status';
import { SystemLog } from './SystemLog';
import { TallyCanvas } from './TallyCanvas';

const DEFAULT_BIRTHDAY = '2003-04-09';

/**
 * ルートコンポーネント。状態は誕生日 / loaded / error の 3 つだけ。
 *
 * `createMemo` で `days → structure → stats` を派生させ、子コンポーネントは
 * 純粋な props のみで動く。`onMount` で初回自動ロード (草案 HTML の
 * `DOMContentLoaded → loadSave` を踏襲)。
 *
 * `Show when={loaded && error === null}` の中に Status / TallyCanvas / SystemLog
 * の 3 つを並べる。SystemLog は最後にマウントされるので、その時点では
 * Status の `data-original` が DOM に乗っており、`startGlitchCycle()` が
 * 正しく拾える。
 */
export const App: Component = () => {
  const [birthday, setBirthday] = createSignal(DEFAULT_BIRTHDAY);
  const [loaded, setLoaded] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);

  const days = createMemo(() => (loaded() ? diffDays(birthday()) : 0));
  const structure = createMemo(() => buildTallyStructure(days()));
  const stats = createMemo(() => buildElapsedStats(days()));

  const load = (): void => {
    const d = diffDays(birthday());
    if (d < 0) {
      setError('エラー: 開始日が未来です。タイムリープは未実装です。');
      setLoaded(false);
      return;
    }
    setError(null);
    setLoaded(true);
  };

  onMount(() => {
    load();
  });

  return (
    <>
      <div class="app-shell">
        <div class="app-container">
          <Header />
          <BirthdayInput value={birthday()} onChange={setBirthday} onLoad={load} />
          <Show when={error()}>
            {(msg) => (
              <div class="app-error" role="alert">
                {msg()}
              </div>
            )}
          </Show>
          <Show when={loaded() && error() === null}>
            <Status stats={stats()} />
            <section class="tally-section" aria-label="タリー記録">
              <div class="panel">
                <div class="tally-section__header">
                  <span>TALLY LOG - 全記録</span>
                  <span>
                    {structure().fullGroups.toLocaleString()}組 + {structure().remainder}本 ={' '}
                    {structure().days.toLocaleString()}日
                  </span>
                </div>
                <TallyCanvas structure={structure()} baseHue={140} trailLength={3} />
              </div>
            </section>
            <SystemLog />
          </Show>
        </div>
      </div>
      <CrtOverlay />
    </>
  );
};
