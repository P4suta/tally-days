/**
 * Canvas を device pixel ratio (DPR) に合わせてリサイズし、CSS 上の表示サイズを
 * 維持しつつ物理ピクセル数を上げる。戻り値は実際に適用された DPR で、呼び出し
 * 側はこれを `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` に渡して座標系を CSS px
 * 基準に保つ。
 */
export function resizeCanvasToDpr(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
): number {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  return dpr;
}
