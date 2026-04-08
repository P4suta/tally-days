import type { Component } from 'solid-js';

/**
 * ページタイトル「人生1周目の記録」とバージョン行を表示する。
 * 草案 HTML の `.header` セクションを Solid コンポーネント化したもの。
 */
export const Header: Component = () => {
  return (
    <header class="header">
      <h1 class="header__title">人生1周目の記録</h1>
      <div class="header__version">LIFE v1.0 - NO RESPEC - NO SAVE SCUM</div>
    </header>
  );
};
