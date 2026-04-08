/**
 * 誕生日 (ISO 日付文字列 `YYYY-MM-DD`) からの経過日数を整数で返す。
 *
 * 草案 HTML の `loadSave()` 関数の日付差計算ロジックを純粋関数化したもの。
 * 開始日も今日も `00:00:00` 基準にして比較するため、タイムゾーン依存の小さな
 * 揺れは生まれない。未来日が指定された場合は負の値を返す (呼び出し側で
 * バリデートする想定)。
 */
export function diffDays(birthdayIso: string, now: Date = new Date()): number {
  const birth = new Date(`${birthdayIso}T00:00:00`);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.floor((today.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24));
}

/** Tally mark を 5 本ごとにグループ分けした構造データ。 */
export interface TallyStructure {
  /** 経過日数 (常に 0 以上に丸められている)。 */
  readonly days: number;
  /** 完全な 5 本組 (4 縦線 + 1 斜め線) の数。 */
  readonly fullGroups: number;
  /** 最後に残った 0..4 本の縦線。 */
  readonly remainder: number;
  /** fullGroups + (remainder > 0 ? 1 : 0)。描画ループの上限値。 */
  readonly totalGroups: number;
}

/** 経過日数から tally 構造を作る純粋関数。 */
export function buildTallyStructure(days: number): TallyStructure {
  const safe = Math.max(0, Math.floor(days));
  const fullGroups = Math.floor(safe / 5);
  const remainder = safe % 5;
  return {
    days: safe,
    fullGroups,
    remainder,
    totalGroups: fullGroups + (remainder > 0 ? 1 : 0),
  };
}

/** 経過日数の表示用ステータス (年/月/週/時間)。 */
export interface ElapsedStats {
  readonly days: number;
  readonly years: number;
  readonly months: number;
  readonly weeks: number;
  readonly hours: number;
}

/**
 * 経過日数から各種ステータスを派生する純粋関数。
 *
 * 草案の計算式 (年: 365.25 で割る、月: 30.44 で割る) を踏襲。閏年の影響を
 * ざっくり吸収する近似値で、ふざけたサイトの目的には十分。
 */
export function buildElapsedStats(days: number): ElapsedStats {
  return {
    days,
    years: Math.floor(days / 365.25),
    months: Math.floor(days / 30.44),
    weeks: Math.floor(days / 7),
    hours: days * 24,
  };
}
