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
  /** 1 グループ (5 本) の幅 (px)。草案デフォルト 28。 */
  readonly groupWidth: number;
  /** 1 グループの高さ (px)。草案デフォルト 34。 */
  readonly groupHeight: number;
  /** グループ間の横スペース (px)。草案デフォルト 7。 */
  readonly gapX: number;
  /** グループ間の縦スペース (px)。草案デフォルト 5。 */
  readonly gapY: number;
  /** 左右パディング (px)。草案デフォルト 10。 */
  readonly padX: number;
  /** 上下パディング (px)。草案デフォルト 10。 */
  readonly padY: number;
  /**
   * フォスファー基底色相 (HSL hue)。緑=140, 琥珀=40 相当。
   * 草案は緑系 140 を採用。
   */
  readonly baseHue: number;
  /**
   * 直近 N 組をフォスファー残光 (shadow blur) で強調する。0 で無効。
   * 「最近書いたばかりの線がまだ光っている」という CRT らしい演出。
   */
  readonly trailLength: number;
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
 * それをもとに行数と総高さを返す。`structure.totalGroups === 0` の
 * ときは最低 1 行分の高さを返す (空状態でも空の Canvas が見えるように)。
 */
export function layoutTally(
  structure: TallyStructure,
  opts: Pick<
    TallyRenderOptions,
    'width' | 'groupWidth' | 'groupHeight' | 'gapX' | 'gapY' | 'padX' | 'padY'
  >,
): TallyLayout {
  const usable = opts.width - opts.padX * 2 + opts.gapX;
  const cols = Math.max(1, Math.floor(usable / (opts.groupWidth + opts.gapX)));
  const rows = Math.max(1, Math.ceil(Math.max(1, structure.totalGroups) / cols));
  const canvasHeight = opts.padY * 2 + rows * opts.groupHeight + (rows - 1) * opts.gapY;
  return { cols, rows, canvasHeight };
}

/**
 * 1 フレーム分の tally を Canvas に描く純粋関数。
 *
 * `ctx` は呼び出し側で `setTransform(dpr, 0, 0, dpr, 0, 0)` 済みであること。
 * structure と options が同じなら毎回まったく同じ絵が描かれる
 * (seededRandom が決定論的なため)。
 */
export function renderTally(
  ctx: CanvasRenderingContext2D,
  structure: TallyStructure,
  opts: TallyRenderOptions,
): void {
  const layout = layoutTally(structure, opts);
  ctx.clearRect(0, 0, opts.width, layout.canvasHeight);

  if (structure.totalGroups === 0) {
    return;
  }

  ctx.lineCap = 'round';

  // 直近 trailLength 組の最初のインデックス。fresh なら shadowBlur を乗せる。
  const freshFromIndex = Math.max(0, structure.totalGroups - opts.trailLength);

  for (let g = 0; g < structure.totalGroups; g++) {
    const col = g % layout.cols;
    const row = Math.floor(g / layout.cols);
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
    ctx.lineWidth = 1.6 + r * 0.6;

    if (isFresh && opts.trailLength > 0) {
      ctx.shadowColor = `hsla(${hue}, 60%, ${light + 10}%, 0.6)`;
      ctx.shadowBlur = 6;
    } else {
      ctx.shadowBlur = 0;
    }

    const stickSpacing = 6.2;
    const stickStartX = x + 2;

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
      ctx.lineWidth = 1.4 + r3 * 0.5;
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
