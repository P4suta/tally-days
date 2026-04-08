/** グリッチ時に紛れ込ませる文字。草案 HTML と同じセット。 */
const GLITCH_CHARS = '0123456789ABCDEFabcdef#$%&@!?><[]{}|/\\~^';

/**
 * 文字列の各文字を確率的にランダムグリッチ文字へ差し替える。純粋関数。
 *
 * @param input 元の文字列
 * @param rate 1 文字あたりの差し替え確率 (0..1)。デフォルト 0.35 は草案準拠。
 */
export function corruptText(input: string, rate = 0.35): string {
  let out = '';
  for (const ch of input) {
    if (Math.random() < rate) {
      const idx = Math.floor(Math.random() * GLITCH_CHARS.length);
      out += GLITCH_CHARS[idx] ?? ch;
    } else {
      out += ch;
    }
  }
  return out;
}

const ERROR_TEMPLATES = [
  'WARN: player.hp cannot be resolved - pointer 0x{H}{H}{H}{H} out of bounds',
  'ERR: save_state.xp corrupted at sector 0x{H}{H}{H}{H}',
  'FATAL: life_expectancy.dat - checksum mismatch [{H}{H}:{H}{H}:{H}{H}]',
  'WARN: heartbeat_counter overflow at {D}{D}{D},{D}{D}{D},{D}{D}{D}',
  'ERR: memory_allocator failed for stat_block[hp] - segfault',
  'WARN: system_clock desync {D}.{D}{D}s - timeline integrity unknown',
  'ERR: player.status.read() returned NaN - retry {D}/{D}',
  'FATAL: cannot stat /dev/life/remaining - permission denied',
  'WARN: experience_table.db locked by pid {D}{D}{D}{D}{D}',
  'ERR: render_hp_bar() - buffer underrun at frame {D}{D}{D}{D}',
  'INFO: garbage collector freed {D}{D} souls (ref_count=0)',
  'WARN: consciousness.dll loaded from untrusted source',
  'ERR: player.future - ENOENT: no such file or directory',
  'FATAL: stack overflow in recursion: meaning_of_life()',
  'WARN: cycle_index out of bounds - using NaN',
  'ERR: respawn_point not set - permadeath enforced',
  'INFO: save_slot[0xFF] mounted (read-only)',
  'FATAL: cannot determine current_cycle - falling back to NaN',
  'ERR: soul_integrity_check returned 0x{H}{H} - retry impossible',
  'WARN: timeline coherence at {D}{D}.{D}% - continuing anyway',
  'ERR: birthdate.hash mismatch (got NaN, expected NaN)',
  'INFO: respawn token consumed (now: 0/0)',
  'WARN: ego_module loaded with --no-verify',
  'FATAL: identity_lookup returned undefined for self',
] as const;

const HEX_CHARS = '0123456789ABCDEF';

/**
 * ランダムなエラーログ風メッセージを生成する。
 * `{H}` は 16 進 1 桁、`{D}` は 10 進 1 桁に置換される。
 */
export function genErrorMessage(): string {
  const tmpl = ERROR_TEMPLATES[Math.floor(Math.random() * ERROR_TEMPLATES.length)] ?? '';
  return tmpl
    .replace(/\{H\}/g, () => HEX_CHARS[Math.floor(Math.random() * 16)] ?? '0')
    .replace(/\{D\}/g, () => String(Math.floor(Math.random() * 10)));
}

/**
 * `.glitch-inject[data-original]` を持つすべての要素を、ランダムなタイミングで
 * 一瞬だけ corruptText() の結果に差し替える。
 *
 * 草案 HTML の `startGlitchCycle()` を移植したもの。草案は cleanup を持たず
 * メモリリークするので、戻り値で停止関数を返すように改修した。Solid 側は
 * `onCleanup(stopGlitchCycle)` で確実に回収する。
 */
export function startGlitchCycle(): () => void {
  const intervalIds = new Set<ReturnType<typeof setInterval>>();
  const timeoutIds = new Set<ReturnType<typeof setTimeout>>();

  const targets = document.querySelectorAll<HTMLElement>('.glitch-inject');
  for (const el of targets) {
    const original = el.dataset.original;
    if (original === undefined) continue;
    const interval = setInterval(
      () => {
        if (Math.random() < 0.12) {
          el.textContent = corruptText(original);
          el.classList.add('is-glitching');
          const t = setTimeout(
            () => {
              el.textContent = original;
              el.classList.remove('is-glitching');
              timeoutIds.delete(t);
            },
            80 + Math.random() * 150,
          );
          timeoutIds.add(t);
        }
      },
      300 + Math.random() * 800,
    );
    intervalIds.add(interval);
  }

  return () => {
    for (const i of intervalIds) clearInterval(i);
    for (const t of timeoutIds) clearTimeout(t);
    intervalIds.clear();
    timeoutIds.clear();
  };
}
