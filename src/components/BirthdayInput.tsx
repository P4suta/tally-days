import type { Component } from 'solid-js';

export interface BirthdayInputProps {
  /** ISO 形式の日付 (`YYYY-MM-DD`)。 */
  readonly value: string;
  /** 入力欄が変更されたときに呼ばれる。 */
  readonly onChange: (iso: string) => void;
  /** 「ロード」ボタンが押されたときに呼ばれる。 */
  readonly onLoad: () => void;
}

/**
 * 「SAVE SLOT 01」風の誕生日入力フォーム。
 * date 入力 + ロードボタン + 点滅カーソル。
 */
export const BirthdayInput: Component<BirthdayInputProps> = (props) => {
  return (
    <section class="panel save-slot" aria-label="セーブスロット">
      <div class="save-slot__header">
        <span class="save-slot__label">SAVE SLOT 01</span>
        <span class="blink" aria-hidden="true">
          _
        </span>
      </div>
      <div class="save-slot__row">
        <label for="birthday-input" class="save-slot__field-label">
          開始日:
        </label>
        <input
          id="birthday-input"
          type="date"
          value={props.value}
          onInput={(e) => props.onChange(e.currentTarget.value)}
        />
        <button type="button" onClick={() => props.onLoad()} aria-label="セーブデータをロード">
          ロード
        </button>
      </div>
    </section>
  );
};
