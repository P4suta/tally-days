import type { Component } from 'solid-js';

/**
 * ページタイトルとバージョン行を表示する。
 *
 * 草案の「人生1周目の記録」は本人の主観的事実に依拠した表現だが、
 * Round 2 で「現在のサイクル番号は本当に 1 か?」という疑念を仕込む方向に
 * 振り直した。タイトル中の `NaN` 部分だけを `glitch-inject` 対象にして、
 * SystemLog の `startGlitchCycle` に拾わせ、時々文字化けさせる。
 */
export const Header: Component = () => {
  return (
    <header class="header">
      <h1 class="header__title">
        人生{' '}
        <span class="glitch-inject" data-original="NaN">
          NaN
        </span>{' '}
        周目の記録
      </h1>
      <div class="header__version">LIFE v0xFF — SAVE NOT FOUND — PERMADEATH</div>
    </header>
  );
};
