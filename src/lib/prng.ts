/**
 * Knuth 乗算ハッシュ (multiplicative hash) による seed → [0, 1) の疑似乱数。
 *
 * 草案 HTML の `pr(i)` を関数化したもの。決定論的なので、同じ seed では常に
 * 同じ値が返り、tally の角度・色変化が再描画でぶれない。
 */
export function seededRandom(seed: number): number {
  return (Math.imul(seed | 0, 2654435761) >>> 0) / 4294967296;
}
