/** QR code sem biblioteca: até 134 letras, correção L. Devolve a matriz ou null. */
export function qr(txt, mask = 0) {
  const by = [...new TextEncoder().encode(txt)], cap = [0, 19, 34, 55, 80, 108, 136], ecs = [0, 7, 10, 15, 20, 26, 18];
  const v = cap.findIndex((c, i) => i && by.length + 2 <= c); if (v < 1) return null;
  const N = 17 + 4 * v, bits = [], put = (x, n) => { while (n--) bits.push(x >> n & 1); };
  put(4, 4); put(by.length, 8); by.forEach(b => put(b, 8)); put(0, 4);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xEC; cw.length < cap[v]; p ^= 0xFD) cw.push(p);
  const mul = (a, b) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a = a << 1 ^ (a > 127 ? 0x11D : 0); } return r; };
  let gen = [1]; for (let i = 0, x = 1; i < ecs[v]; i++, x = mul(x, 2)) { const g = [...gen, 0]; gen.forEach((c, j) => g[j + 1] ^= mul(c, x)); gen = g; }
  const resto = d => { const r = [...d, ...Array(ecs[v]).fill(0)]; d.forEach((_, i) => { const c = r[i]; gen.forEach((g, j) => r[i + j] ^= mul(g, c)); }); return r.slice(d.length); };
  const nb = v === 6 ? 2 : 1, tam = cap[v] / nb, bl = Array.from({ length: nb }, (_, i) => cw.slice(i * tam, i * tam + tam)), ec = bl.map(resto), out = [];
  for (let i = 0; i < tam; i++) bl.forEach(b => out.push(b[i])); for (let i = 0; i < ecs[v]; i++) ec.forEach(b => out.push(b[i]));
  const M = Array.from({ length: N }, () => Array(N).fill(null)), set = (r, c, x) => { if (r >= 0 && c >= 0 && r < N && c < N) M[r][c] = +x; };
  for (const [y, x] of [[3, 3], [3, N - 4], [N - 4, 3]]) for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const d = Math.max(Math.abs(r), Math.abs(c)); set(y + r, x + c, d !== 2 && d !== 4); }
  if (v > 1) for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(N - 7 + r, N - 7 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  let f = (8 | mask) << 10; for (let i = 14; i > 9; i--) if (f >> i & 1) f ^= 0x537 << (i - 10); f = ((8 | mask) << 10 | f) ^ 0x5412;
  for (let i = 0; i < 15; i++) { const b = f >> i & 1; set(i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, 8, b); set(8, i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i, b); }
  set(N - 8, 8, 1);
  const inv = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => (r * c % 3 + (r + c) % 2) % 2][mask];
  let k = 0; for (let c = N - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const x of [c, c - 1]) if (M[r][x] === null) { M[r][x] = ((out[k >> 3] ?? 0) >> (7 - (k & 7)) & 1) ^ (inv(r, x) ? 0 : 1); k++; } } }
  return M;
}
