/**
 * BIOS BootScreen で表示するハードウェアチェック行と、
 * ロード演出 (タイプライター) で順次出すログ行のハードコード集。
 *
 * BootScreen と App.tsx の `load()` 関数から参照される。
 */

/** ハードウェアチェックの 1 行分。BootScreen の grid に流し込まれる。 */
export interface HardwareLine {
  readonly name: string;
  readonly value: string;
  readonly status: string;
  /** CSS で色分けする際のキー (.status--ok, .status--warn, .status--unknown 等)。 */
  readonly level: 'ok' | 'warn' | 'unknown' | 'loading' | 'corrupt';
}

/** BIOS POST に出す 8 行のハードウェア検査リスト。 */
export const HARDWARE_CHECK: readonly HardwareLine[] = [
  { name: 'CPU', value: 'Carbon-based bio-processor', status: 'OK', level: 'ok' },
  { name: 'RAM', value: '86,400 J/s @ 37.0\u00b0C', status: 'OK', level: 'ok' },
  { name: 'DISK0', value: 'Long-term memory', status: 'WARN: fragmented', level: 'warn' },
  { name: 'DISK1', value: 'Short-term memory', status: 'WARN: corrupted', level: 'warn' },
  { name: 'HEART', value: '72 BPM', status: 'OK', level: 'ok' },
  { name: 'SOUL', value: 'NaN', status: '???', level: 'unknown' },
  { name: 'ETHOS', value: 'undefined', status: 'LOADING', level: 'loading' },
  { name: 'KARMA', value: '-\u221e', status: 'OVERFLOW', level: 'corrupt' },
];

/**
 * 「EXEC LOAD」を押した後にタイプライター調で流れるログ行。
 * App.tsx の `load()` で 200ms 間隔で 1 行ずつ追加される。
 */
export const LOAD_SEQUENCE: readonly string[] = [
  '> decoding timeline......................[OK]',
  '> reading birth.dat.......................[OK]',
  '> allocating memory blocks................[OK]',
  '> building tally archive..................[WARN: LARGE]',
  '> computing days survived.................[OK]',
  '> verifying soul integrity................[???]',
  '> READY.',
];

/** 1 行あたりのタイプライター遅延 (ms)。 */
export const LOAD_LINE_DELAY_MS = 200;

/** 全行表示後、Status/Tally を出すまでの追加待ち時間 (ms)。 */
export const LOAD_FINAL_DELAY_MS = 350;
