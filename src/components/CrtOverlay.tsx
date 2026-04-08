import type { Component } from 'solid-js';

/**
 * CRT モニター風の 4 層 overlay を画面全体に重ねる。
 * JS は何もしない — すべての効果は `styles/crt.css` に書かれている。
 *
 * 走査線・フリッカー・凸面ガラス・角落ちの順に重ねる。`pointer-events: none`
 * なので下のコンテンツのクリックを邪魔しない。`aria-hidden` でスクリーンリーダ
 * からも完全に隠す。
 */
export const CrtOverlay: Component = () => {
  return (
    <div class="crt-overlay" aria-hidden="true">
      <div class="crt-overlay__noise" />
      <div class="crt-overlay__scanlines" />
      <div class="crt-overlay__flicker" />
      <div class="crt-overlay__curvature" />
      <div class="crt-overlay__vignette" />
    </div>
  );
};
