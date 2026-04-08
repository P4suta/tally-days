import { seededRandom } from './prng';
import type { TallyStructure } from './tally';

/** Canvas 描画オプション。色や寸法、フォスファー残光の長さを制御する。 */
export interface TallyRenderOptions {
  /** Canvas の CSS 幅 (px)。 */
  readonly width: number;
  /** Canvas の CSS 高さ (px)。layoutTally の戻り値を渡す。 */
  readonly height: number;
  /** 描画ループ内では使わないが、呼び出し側が ctx.setTransform 用に保持する想定。 */
  readonly dpr: number;
  /** 1 グループ (5 本) の幅 (px)。 */
  readonly groupWidth: number;
  /** 1 グループの高さ (px)。 */
  readonly groupHeight: number;
  /** グループ間の横スペース (px)。 */
  readonly gapX: number;
  /** グループ間の縦スペース (px)。 */
  readonly gapY: number;
  /** 左右パディング (px)。 */
  readonly padX: number;
  /** 上下パディング (px)。 */
  readonly padY: number;
  /**
   * フォスファー基底色相 (HSL hue)。緑=140, 琥珀=40 相当。
   */
  readonly baseHue: number;
  /**
   * 直近 N 組をフォスファー残光 (shadow blur) で強調する。0 で無効。
   * 「最近書いたばかりの線がまだ光っている」という CRT らしい演出。
   */
  readonly trailLength: number;
  /**
   * 描画開始グループインデックス (0-indexed, 含む)。デフォルト 0。
   * Round 3 で TallyBook がページごとの部分描画に使う。
   */
  readonly groupStart?: number;
  /**
   * 描画終了グループインデックス (0-indexed, 含まない)。
   * デフォルトは structure.totalGroups。
   */
  readonly groupEnd?: number;
}

/** layoutTally が返すレイアウト計算結果。 */
export interface TallyLayout {
  readonly cols: number;
  readonly rows: number;
  /** 計算された Canvas の必要 CSS 高さ (px)。 */
  readonly canvasHeight: number;
}

/**
 * Canvas の cols/rows と必要な高さを計算する純粋関数。
 *
 * `width` と padding/gap/groupWidth から 1 行に何個並ぶかを決め、
 * それをもとに行数と総高さを返す。`visibleCount === 0` のときは
 * 最低 1 行分の高さを返す (空状態でも空の Canvas が見えるように)。
 *
 * Round 3 で第 1 引数を `TallyStructure` から `visibleCount: number`
 * に変更した。これにより TallyBook が「ページサイズ固定 (= 73 グループ
 * 分の枠)」のレイアウトを取れる。最終ページが部分的でも枠は同じ。
 */
export function layoutTally(
  visibleCount: number,
  opts: Pick<
    TallyRenderOptions,
    'width' | 'groupWidth' | 'groupHeight' | 'gapX' | 'gapY' | 'padX' | 'padY'
  >,
): TallyLayout {
  const usable = opts.width - opts.padX * 2 + opts.gapX;
  const cols = Math.max(1, Math.floor(usable / (opts.groupWidth + opts.gapX)));
  const rows = Math.max(1, Math.ceil(Math.max(1, visibleCount) / cols));
  const canvasHeight = opts.padY * 2 + rows * opts.groupHeight + (rows - 1) * opts.gapY;
  return { cols, rows, canvasHeight };
}

/**
 * Canvas に tally を描く純粋関数。
 *
 * `ctx` は呼び出し側で `setTransform(dpr, 0, 0, dpr, 0, 0)` 済みであること。
 * structure と options が同じなら毎回まったく同じ絵が描かれる
 * (seededRandom が決定論的なため)。
 *
 * Round 3 から `groupStart` / `groupEnd` で部分描画に対応し、TallyBook が
 * 73 グループ単位 (= 1歳 = 1ページ) でめくれるようになった。色 seed には
 * **グローバル** インデックス (グループの絶対位置) を使うので、ページが
 * 変わっても色が変わらない (=「同じ日の刻みは同じ色のまま」)。
 *
 * Canvas のクリア範囲は `opts.height` を使う。layout を呼び出し側で計算
 * してから渡す前提。
 */
export function renderTally(
  ctx: CanvasRenderingContext2D,
  structure: TallyStructure,
  opts: TallyRenderOptions,
): void {
  ctx.clearRect(0, 0, opts.width, opts.height);

  if (structure.totalGroups === 0) {
    return;
  }

  const startG = Math.max(0, opts.groupStart ?? 0);
  const endG = Math.min(opts.groupEnd ?? structure.totalGroups, structure.totalGroups);
  const visibleCount = Math.max(0, endG - startG);
  if (visibleCount === 0) return;

  // ローカル (ページ内) のレイアウト。ページ枠の中で描画する。
  const layout = layoutTally(endG - startG, opts);

  ctx.lineCap = 'round';

  // 「直近の組」判定はグローバルで行う (現在のページに最終組が含まれる時のみ
  // フォスファー残光が乗る。過去ページには乗らない)。
  const freshFromIndex = Math.max(0, structure.totalGroups - opts.trailLength);

  for (let i = 0; i < visibleCount; i++) {
    const g = i + startG; // グローバル: 色 seed・isPartial 判定に使う
    const col = i % layout.cols;
    const row = Math.floor(i / layout.cols);
    const x = opts.padX + col * (opts.groupWidth + opts.gapX);
    const y = opts.padY + row * (opts.groupHeight + opts.gapY);

    const isPartial = g === structure.totalGroups - 1 && structure.remainder > 0;
    const stickCount = isPartial ? structure.remainder : 4;
    const hasSlash = !isPartial;

    // seed には g+1 を使う (g=0 だと imul 結果が 0 になり色が偏る)。
    const r = seededRandom(g + 1);
    const hue = opts.baseHue + r * 30;
    const light = 55 + r * 15;
    const baseAlpha = 0.45 + r * 0.35;
    const isFresh = g >= freshFromIndex;
    const alpha = isFresh ? Math.min(1, baseAlpha + 0.2) : baseAlpha;

    ctx.strokeStyle = `hsla(${hue}, 35%, ${light}%, ${alpha})`;
    ctx.lineWidth = 1.9 + r * 0.7;

    if (isFresh && opts.trailLength > 0) {
      ctx.shadowColor = `hsla(${hue}, 65%, ${light + 12}%, 0.7)`;
      ctx.shadowBlur = 8;
    } else {
      ctx.shadowBlur = 0;
    }

    const stickSpacing = 7.2;
    const stickStartX = x + 3;

    for (let s = 0; s < stickCount; s++) {
      const sx = stickStartX + s * stickSpacing;
      const r2 = seededRandom(g * 10 + s + 1);
      const hVar = (r2 - 0.5) * 3;
      const angle = (r2 - 0.5) * 0.06;

      ctx.save();
      ctx.translate(sx, y + opts.groupHeight / 2);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, -(opts.groupHeight / 2 - 2 + hVar));
      ctx.lineTo(0, opts.groupHeight / 2 - 2 + (r2 - 0.5) * 3);
      ctx.stroke();
      ctx.restore();
    }

    if (hasSlash) {
      const r3 = seededRandom(g * 100 + 7);
      ctx.save();
      ctx.lineWidth = 1.7 + r3 * 0.6;
      ctx.strokeStyle = `hsla(${hue + 10}, 40%, ${light + 5}%, ${alpha * 0.9})`;
      ctx.beginPath();
      ctx.moveTo(x - 1, y + opts.groupHeight * 0.78 - r3 * 3);
      ctx.lineTo(x + opts.groupWidth - 2, y + opts.groupHeight * 0.22 + r3 * 4);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.shadowBlur = 0;
}
