import { type Component, For, Show } from 'solid-js';
import { HARDWARE_CHECK } from '../lib/boot-messages';

export interface BootScreenProps {
  /** 入力中の誕生日 (`YYYY-MM-DD` または部分入力)。 */
  readonly value: string;
  /** 入力欄が変わったとき。 */
  readonly onChange: (next: string) => void;
  /** EXEC LOAD ボタン押下 / Enter キー押下時。 */
  readonly onLoad: () => void;
  /** ロード演出中フラグ (タイプライターアニメーション中)。 */
  readonly loading: boolean;
  /** ロード演出中に順次追加されるログ行。 */
  readonly loadingLines: readonly string[];
  /** バリデーションエラーメッセージ (DOS 風)。 */
  readonly error: string | null;
}

const TITLE_ART = `+==============================+
|      LIFE BIOS  v0xFF        |
|      (C) NaN  -  undef       |
+==============================+`;

const DIVIDER = '================================================================';

/**
 * BIOS POST 画面風の panel。
 *
 * 草案/Round 1 の `BirthdayInput.tsx` を完全に置き換え、CRT/RPG 感を強める
 * ために BIOS の起動画面を擬似的に再現する。ハードウェアチェックリストは
 * `lib/boot-messages.ts` から読み込み、`[OK]/[WARN]/[???]/[LOADING]/[OVERFLOW]`
 * のステータス badge を `level` フィールドに基づき色分けする。
 *
 * 入力欄は `type="text"` + `maxlength=10` + `placeholder="YYYY-MM-DD"` の
 * DOS スタイル。`caret-color: transparent` で OS の caret は隠し、右隣に
 * `█` の block cursor を常駐させて点滅させる。Enter キー押下 (form submit)
 * でも EXEC LOAD ボタンと同じ動作になる。
 */
export const BootScreen: Component<BootScreenProps> = (props) => {
  const handleSubmit = (e: SubmitEvent): void => {
    e.preventDefault();
    props.onLoad();
  };

  return (
    <section class="panel boot-screen" aria-label="BIOS 起動画面">
      <pre class="boot-screen__title-art" aria-hidden="true">
        {TITLE_ART}
      </pre>

      <div class="boot-screen__section">POST: power-on self test</div>
      <div class="boot-screen__divider" aria-hidden="true">
        {DIVIDER}
      </div>

      <div class="boot-screen__detect">Detecting consciousness........................</div>

      <ul class="boot-screen__hw-check">
        <For each={HARDWARE_CHECK}>
          {(line) => (
            <li class="boot-screen__hw-line">
              <span class="boot-screen__hw-name">{line.name}:</span>
              <span class="boot-screen__hw-value">{line.value}</span>
              <span class={`boot-screen__hw-status status--${line.level}`}>[{line.status}]</span>
            </li>
          )}
        </For>
      </ul>

      <div class="boot-screen__divider" aria-hidden="true">
        {DIVIDER}
      </div>

      <div class="boot-screen__prompt">
        <div class="boot-screen__prompt-line">&gt; SAVE DATA NOT FOUND.</div>
        <div class="boot-screen__prompt-line">&gt; INSERT BIRTHDATE TO RESUME CYCLE [NaN]</div>
        <div class="boot-screen__prompt-line">&gt; FORMAT: YYYY-MM-DD</div>
      </div>

      <form class="boot-screen__form" onSubmit={handleSubmit}>
        <label for="birth-input" class="sr-only">
          誕生日 (YYYY-MM-DD)
        </label>
        <div class="boot-screen__cmd">
          <span class="boot-screen__cmd-prefix">C:\LIFE\BIRTH&gt;&nbsp;</span>
          <input
            id="birth-input"
            class="boot-screen__input"
            type="text"
            value={props.value}
            onInput={(e) => props.onChange(e.currentTarget.value)}
            maxlength="10"
            placeholder="YYYY-MM-DD"
            autocapitalize="off"
            autocomplete="off"
            spellcheck={false}
            inputmode="text"
            lang="en"
            disabled={props.loading}
          />
          <span class="boot-screen__cursor blink" aria-hidden="true">
            █
          </span>
        </div>

        <div class="boot-screen__hint">[ENTER] EXEC LOAD &nbsp;&nbsp;&nbsp; [ESC] ABORT</div>

        <div class="boot-screen__buttons">
          <button type="submit" class="boot-screen__btn" disabled={props.loading}>
            [ EXEC LOAD ]
          </button>
        </div>
      </form>

      <Show when={props.error}>
        {(msg) => (
          <div class="boot-screen__error" role="alert">
            {msg()}
          </div>
        )}
      </Show>

      <Show when={props.loadingLines.length > 0}>
        <div class="boot-screen__loading-log" aria-live="polite">
          <For each={props.loadingLines}>
            {(line) => <div class="boot-screen__loading-line">{line}</div>}
          </For>
        </div>
      </Show>
    </section>
  );
};
