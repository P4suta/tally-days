import { type Component, createSignal, For, onCleanup, onMount } from 'solid-js';
import { genErrorMessage, startGlitchCycle } from '../lib/glitch';

const LINE_COUNT = 3;

const initialLines = (): readonly string[] =>
  Array.from({ length: LINE_COUNT }, () => `> ${genErrorMessage()}`);

/**
 * 「SYSTEM LOG」風の 3 行ログを表示し、3 秒ごとに 1 行を新しいエラーで差し替える。
 *
 * マウント時に `startGlitchCycle()` を呼び、`.glitch-inject` を持つ
 * Status コンポーネントの数値を一時的に文字化けさせる。`onCleanup` で
 * 確実に setInterval/setTimeout を全て止める (草案 HTML の cleanup 漏れを修正)。
 *
 * `aria-live` は意図的に付けない (うるさいため)。装飾的な演出。
 */
export const SystemLog: Component = () => {
  const [lines, setLines] = createSignal<readonly string[]>(initialLines());

  onMount(() => {
    const interval = setInterval(() => {
      setLines((prev) => {
        const next = [...prev];
        const idx = Math.floor(Math.random() * LINE_COUNT);
        next[idx] = `> ${genErrorMessage()}`;
        return next;
      });
    }, 3000);

    // Status の data-original が DOM に乗ってから glitch を仕掛ける必要がある。
    // App.tsx で SystemLog を Status の後にマウントすればこの順序が保証される。
    const stopGlitch = startGlitchCycle();

    onCleanup(() => {
      clearInterval(interval);
      stopGlitch();
    });
  });

  return (
    <section class="panel system-log" aria-label="システムログ">
      <div class="system-log__label">SYSTEM LOG</div>
      <For each={lines()}>{(line) => <div class="system-log__line">{line}</div>}</For>
    </section>
  );
};
