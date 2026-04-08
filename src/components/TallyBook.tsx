import {
  type Component,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  onMount,
} from 'solid-js';
import { resizeCanvasToDpr } from '../lib/dpr';
import type { TallyStructure } from '../lib/tally';
import { layoutTally, renderTally, type TallyRenderOptions } from '../lib/tally-renderer';

export interface TallyBookProps {
  readonly structure: TallyStructure;
  readonly baseHue?: number;
  readonly trailLength?: number;
}

/**
 * 1 ページに収める tally グループ数。365 日 = 73 組 (5 本/組) なので、
 * 1 ページがちょうど 1 歳分になる。8401 日 (≒23 歳) なら 24 ページ前後。
 */
const GROUPS_PER_PAGE = 73;
const DAYS_PER_PAGE = 365;
const PAGE_FLIP_DURATION_MS = 220;

const DEFAULTS = {
  groupWidth: 32,
  groupHeight: 38,
  gapX: 9,
  gapY: 6,
  padX: 14,
  padY: 14,
} as const;

const pad3 = (n: number): string => String(n).padStart(3, '0');
const pad4 = (n: number): string => String(n).padStart(4, '0');
const hex4 = (n: number): string => n.toString(16).toUpperCase().padStart(4, '0');

/**
 * ノートをめくるように tally を表示するページャー。
 *
 * Round 3 で TallyCanvas を置き換えた。Return of the Obra Dinn の
 * Memento Mortem を意識して、365 日 (= 1 歳 = 1 サイクル) を 1 ページに
 * 切り出し、複数ページにわたって左右にめくれる構造にした。
 *
 * 設計判断:
 * - 1 ページ = `GROUPS_PER_PAGE` グループ固定。最終ページが部分的でも
 *   Canvas の枠 (= 行数) は同じサイズで描画する → ページ高さがブレない
 * - `tally-renderer.renderTally` の `groupStart` / `groupEnd` 引数で
 *   現ページに該当する範囲だけを描画する。色 seed には **グローバル**
 *   インデックスを使うので、ページが変わっても線の色は変わらない
 * - 初期表示は最終ページ (= 「現在」) — Obra Dinn が章ごとに進む形だが、
 *   ここはまず生存日数をぶつけてから、過去ページを遡れる形にした
 * - キーボード ← → Home End でめくれる
 * - ページめくり時は CRT フラッシュ風の短いアニメ (`is-flipping` クラス)
 */
export const TallyBook: Component<TallyBookProps> = (props) => {
  const [pageIndex, setPageIndex] = createSignal(0);
  const [isFlipping, setIsFlipping] = createSignal(false);

  let canvasRef: HTMLCanvasElement | undefined;
  let wrapRef: HTMLDivElement | undefined;
  let resizeObserver: ResizeObserver | undefined;
  let flipTimer: ReturnType<typeof setTimeout> | null = null;
  // 初回 effect では flip アニメを発火させない
  let prevPage = -1;

  const totalPages = createMemo(() =>
    Math.max(1, Math.ceil(props.structure.totalGroups / GROUPS_PER_PAGE)),
  );

  // structure が変わったら最終ページに自動ジャンプ (= 「現在」を見せる)。
  createEffect(() => {
    const total = totalPages();
    setPageIndex(total - 1);
  });

  const triggerFlip = (): void => {
    if (flipTimer !== null) {
      clearTimeout(flipTimer);
    }
    setIsFlipping(true);
    flipTimer = setTimeout(() => {
      setIsFlipping(false);
      flipTimer = null;
    }, PAGE_FLIP_DURATION_MS);
  };

  // ページ番号変化を検出して flip アニメを発火 (初回はスキップ)。
  createEffect(() => {
    const cur = pageIndex();
    if (prevPage !== -1 && prevPage !== cur) {
      triggerFlip();
    }
    prevPage = cur;
  });

  const draw = (): void => {
    if (canvasRef === undefined || wrapRef === undefined) return;
    const rect = wrapRef.getBoundingClientRect();
    if (rect.width === 0) return;

    // ページ高さは GROUPS_PER_PAGE 基準で固定 (最終ページが空でも同じ枠)。
    const layout = layoutTally(GROUPS_PER_PAGE, { width: rect.width, ...DEFAULTS });
    const dpr = resizeCanvasToDpr(canvasRef, rect.width, layout.canvasHeight);
    const ctx = canvasRef.getContext('2d');
    if (ctx === null) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const startG = pageIndex() * GROUPS_PER_PAGE;
    const endG = Math.min(startG + GROUPS_PER_PAGE, props.structure.totalGroups);

    const options: TallyRenderOptions = {
      width: rect.width,
      height: layout.canvasHeight,
      dpr,
      baseHue: props.baseHue ?? 140,
      trailLength: props.trailLength ?? 3,
      groupStart: startG,
      groupEnd: endG,
      ...DEFAULTS,
    };
    renderTally(ctx, props.structure, options);
  };

  // 描画トリガ: structure / pageIndex / props.baseHue / trailLength の変化で再描画。
  createEffect(() => {
    void props.structure;
    void pageIndex();
    void props.baseHue;
    void props.trailLength;
    draw();
  });

  // ページ操作
  const goPrev = (): void => {
    setPageIndex((p) => Math.max(0, p - 1));
  };
  const goNext = (): void => {
    setPageIndex((p) => Math.min(totalPages() - 1, p + 1));
  };
  const goFirst = (): void => {
    setPageIndex(0);
  };
  const goLast = (): void => {
    setPageIndex(totalPages() - 1);
  };

  onMount(() => {
    if (wrapRef !== undefined && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => draw());
      resizeObserver.observe(wrapRef);
    }
    draw();

    // キーボードショートカット (入力欄フォーカス時は無視)
    const handler = (e: KeyboardEvent): void => {
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        return;
      }
      switch (e.key) {
        case 'ArrowLeft':
          goPrev();
          break;
        case 'ArrowRight':
          goNext();
          break;
        case 'Home':
          goFirst();
          break;
        case 'End':
          goLast();
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', handler);
    onCleanup(() => window.removeEventListener('keydown', handler));
  });

  onCleanup(() => {
    resizeObserver?.disconnect();
    if (flipTimer !== null) {
      clearTimeout(flipTimer);
      flipTimer = null;
    }
  });

  // ─── 表示用 derived 値 ───
  const cycleHex = (): string => hex4(pageIndex() + 1);

  const dayRangeText = (): string => {
    const startDay = pageIndex() * DAYS_PER_PAGE + 1;
    const endDayRaw = (pageIndex() + 1) * DAYS_PER_PAGE;
    const endDay = Math.min(endDayRaw, props.structure.days);
    return `[DAYS ${pad4(startDay)} - ${pad4(endDay)}]`;
  };

  const isLastPage = (): boolean => pageIndex() === totalPages() - 1;
  const isFirstPage = (): boolean => pageIndex() === 0;

  const isIncomplete = (): boolean => {
    const startG = pageIndex() * GROUPS_PER_PAGE;
    const endG = Math.min(startG + GROUPS_PER_PAGE, props.structure.totalGroups);
    return endG - startG < GROUPS_PER_PAGE;
  };

  return (
    <section class="tally-book" aria-label="タリー記録 (ページ送り可能)">
      <div class="tally-book__page-header">
        <span class="tally-book__cycle glitch-inject" data-original={`CYCLE 0x${cycleHex()}`}>
          CYCLE 0x{cycleHex()}
        </span>
        <span class="tally-book__day-range">{dayRangeText()}</span>
      </div>

      <div ref={wrapRef} class="tally-book__page" classList={{ 'is-flipping': isFlipping() }}>
        <canvas
          ref={canvasRef}
          class="tally-book__canvas"
          role="img"
          aria-label={`サイクル ${pageIndex() + 1} の刻み (${dayRangeText()})`}
        />
        {isIncomplete() && (
          <div class="tally-book__incomplete" aria-hidden="true">
            {'// INCOMPLETE'}
          </div>
        )}
      </div>

      <nav class="tally-book__nav" aria-label="ページ送り">
        <button
          type="button"
          class="tally-book__btn"
          onClick={goFirst}
          disabled={isFirstPage()}
          aria-label="最初のページへ"
        >
          [ |◀ ]
        </button>
        <button
          type="button"
          class="tally-book__btn"
          onClick={goPrev}
          disabled={isFirstPage()}
          aria-label="前のページへ"
        >
          [ ◀ ]
        </button>
        <span class="tally-book__page-num" aria-live="polite">
          PAGE {pad3(pageIndex() + 1)} / {pad3(totalPages())}
        </span>
        <button
          type="button"
          class="tally-book__btn"
          onClick={goNext}
          disabled={isLastPage()}
          aria-label="次のページへ"
        >
          [ ▶ ]
        </button>
        <button
          type="button"
          class="tally-book__btn"
          onClick={goLast}
          disabled={isLastPage()}
          aria-label="最終ページへ"
        >
          [ ▶| ]
        </button>
      </nav>
    </section>
  );
};
