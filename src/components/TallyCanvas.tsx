import { type Component, createEffect, onCleanup, onMount } from 'solid-js';
import { resizeCanvasToDpr } from '../lib/dpr';
import type { TallyStructure } from '../lib/tally';
import { layoutTally, renderTally, type TallyRenderOptions } from '../lib/tally-renderer';

export interface TallyCanvasProps {
  readonly structure: TallyStructure;
  readonly baseHue?: number;
  readonly trailLength?: number;
}

const DEFAULTS = {
  groupWidth: 32,
  groupHeight: 38,
  gapX: 9,
  gapY: 6,
  padX: 12,
  padY: 12,
} as const;

/**
 * Canvas のマウント・DPR 調整・ResizeObserver 接続を担う Solid コンポーネント。
 *
 * 描画ロジック自体は `lib/tally-renderer.ts` の純粋関数に委ね、ここでは
 * - 親要素幅の取得と再描画トリガ
 * - DPR 適用と座標変換
 * - structure 変更時の再描画
 * のみを行う。
 */
export const TallyCanvas: Component<TallyCanvasProps> = (props) => {
  let canvasRef: HTMLCanvasElement | undefined;
  let wrapRef: HTMLDivElement | undefined;
  let resizeObserver: ResizeObserver | undefined;

  const draw = (): void => {
    if (canvasRef === undefined || wrapRef === undefined) return;
    const rect = wrapRef.getBoundingClientRect();
    if (rect.width === 0) return;

    const layout = layoutTally(props.structure, { width: rect.width, ...DEFAULTS });
    const dpr = resizeCanvasToDpr(canvasRef, rect.width, layout.canvasHeight);
    const ctx = canvasRef.getContext('2d');
    if (ctx === null) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const options: TallyRenderOptions = {
      width: rect.width,
      height: layout.canvasHeight,
      dpr,
      baseHue: props.baseHue ?? 140,
      trailLength: props.trailLength ?? 3,
      ...DEFAULTS,
    };
    renderTally(ctx, props.structure, options);
  };

  // structure や baseHue が変わったら再描画。
  createEffect(() => {
    void props.structure;
    void props.baseHue;
    void props.trailLength;
    draw();
  });

  onMount(() => {
    if (wrapRef !== undefined && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => draw());
      resizeObserver.observe(wrapRef);
    }
    draw();
  });

  onCleanup(() => {
    resizeObserver?.disconnect();
  });

  return (
    <div ref={wrapRef} class="tally-wrap">
      <canvas
        ref={canvasRef}
        class="tally-canvas"
        role="img"
        aria-label={`これまでの日数 ${props.structure.days} 日を 5 本組の正の字で記録した図`}
      />
    </div>
  );
};
