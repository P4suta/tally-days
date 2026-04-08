import { type Component, createMemo, createSignal, onCleanup, Show } from 'solid-js';
import { LOAD_FINAL_DELAY_MS, LOAD_LINE_DELAY_MS, LOAD_SEQUENCE } from '../lib/boot-messages';
import { buildElapsedStats, buildTallyStructure, diffDays } from '../lib/tally';
import { BootScreen } from './BootScreen';
import { CrtOverlay } from './CrtOverlay';
import { Header } from './Header';
import { Status } from './Status';
import { SystemLog } from './SystemLog';
import { TallyCanvas } from './TallyCanvas';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * ルートコンポーネント。Round 2 では:
 *
 * - デフォルト誕生日を削除 (空文字スタート)
 * - `onMount(() => load())` の自動ロードを撤廃 → ユーザーが入力するまで何も
 *   表示しない
 * - `loading` + `loadingLines` シグナルでタイプライター演出
 * - DOS 風の validation エラー
 *
 * 順序: BootScreen を常に表示 → ロード成功で `loaded=true` → Status / Tally /
 * SystemLog が出てくる。BootScreen はロード後も画面に残り、再度日付を変えて
 * 再ロード可能。
 */
export const App: Component = () => {
  const [birthday, setBirthday] = createSignal('');
  const [loaded, setLoaded] = createSignal(false);
  const [loading, setLoading] = createSignal(false);
  const [loadingLines, setLoadingLines] = createSignal<readonly string[]>([]);
  const [error, setError] = createSignal<string | null>(null);

  // load 中のタイマーは onCleanup でクリアする (アンマウント時のリーク防止)。
  let loadInterval: ReturnType<typeof setInterval> | null = null;
  let loadTimeout: ReturnType<typeof setTimeout> | null = null;

  const stopLoadTimers = (): void => {
    if (loadInterval !== null) {
      clearInterval(loadInterval);
      loadInterval = null;
    }
    if (loadTimeout !== null) {
      clearTimeout(loadTimeout);
      loadTimeout = null;
    }
  };

  onCleanup(stopLoadTimers);

  const days = createMemo(() => (loaded() ? diffDays(birthday()) : 0));
  const structure = createMemo(() => buildTallyStructure(days()));
  const stats = createMemo(() => buildElapsedStats(days()));

  const load = (): void => {
    // 1. 形式バリデーション
    const value = birthday().trim();
    if (value.length === 0) {
      setError('ERR: BIRTHDATE_NOT_SET // INSERT VALUE');
      setLoaded(false);
      return;
    }
    if (!DATE_PATTERN.test(value)) {
      setError('ERR: BAD FORMAT (E_INVAL) // EXPECTED YYYY-MM-DD');
      setLoaded(false);
      return;
    }

    // 2. 日付として解釈可能か (うるう年・存在しない日付を弾く)
    const birthDate = new Date(`${value}T00:00:00`);
    if (Number.isNaN(birthDate.getTime())) {
      setError('ERR: PARSE_ERROR // BIRTHDATE.DAT IS CORRUPT');
      setLoaded(false);
      return;
    }
    // re-format チェック (例: 2020-02-30 を Date が 2020-03-01 に丸めるのを検出)
    const yyyy = String(birthDate.getFullYear()).padStart(4, '0');
    const mm = String(birthDate.getMonth() + 1).padStart(2, '0');
    const dd = String(birthDate.getDate()).padStart(2, '0');
    if (`${yyyy}-${mm}-${dd}` !== value) {
      setError('ERR: PARSE_ERROR // BIRTHDATE.DAT IS CORRUPT');
      setLoaded(false);
      return;
    }

    // 3. 未来日チェック
    const d = diffDays(value);
    if (d < 0) {
      setError('ERR: TIMELINE_INVERSION // RESPAWN NOT IMPLEMENTED');
      setLoaded(false);
      return;
    }

    // 4. ロード演出: 既存タイマーをクリア → タイプライターで順次追加
    stopLoadTimers();
    setError(null);
    setLoaded(false);
    setLoading(true);
    setLoadingLines([]);

    let i = 0;
    loadInterval = setInterval(() => {
      if (i >= LOAD_SEQUENCE.length) {
        if (loadInterval !== null) {
          clearInterval(loadInterval);
          loadInterval = null;
        }
        loadTimeout = setTimeout(() => {
          setLoading(false);
          setLoaded(true);
          loadTimeout = null;
        }, LOAD_FINAL_DELAY_MS);
        return;
      }
      const next = LOAD_SEQUENCE[i] ?? '';
      setLoadingLines((prev) => [...prev, next]);
      i++;
    }, LOAD_LINE_DELAY_MS);
  };

  return (
    <>
      <div class="app-shell">
        <div class="app-container">
          <Header />
          <BootScreen
            value={birthday()}
            onChange={setBirthday}
            onLoad={load}
            loading={loading()}
            loadingLines={loadingLines()}
            error={error()}
          />
          <Show when={loaded()}>
            <Status stats={stats()} />
            <section class="tally-section" aria-label="タリー記録">
              <div class="panel">
                <div class="tally-section__header">
                  <span>{'TALLY LOG // sector 0xFF'}</span>
                  <span class="tally-section__header-meta">
                    {structure().fullGroups.toLocaleString()}組 + {structure().remainder}本 ={' '}
                    {structure().days.toLocaleString()}日 {'// 1day = 1stick'}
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
