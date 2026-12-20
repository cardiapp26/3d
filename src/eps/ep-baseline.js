// Interpolate hashed noise in absolute time so a frozen strip can be replayed.
function texture(t, seed) {
  const i = Math.floor(t);
  const sample = n => {
    const mixed = Math.imul(n ^ (seed * 7919), 0x45d9f3b);
    return Math.imul(mixed ^ (mixed >>> 16), 0x45d9f3b) / 2147483648;
  };
  return sample(i) * (1 - (t - i)) + sample(i + 1) * (t - i);
}

export function baseline(t, seed, rf, surface) {
  let n = 0.012 * Math.sin(t * 0.169 + seed * 1.7)
    + 0.007 * Math.sin(t * 0.531 + seed * 0.9)
    + 0.01 * Math.sin(t * 0.0123 + seed);
  if (!surface) {
    n = 0.3 * n + 0.021 * texture(t, seed) + 0.013 * texture(t / 4, seed);
  }
  if (rf) n += 0.03 * Math.sin(t * 2.03 + seed) * Math.sin(t * 0.047);
  return n;
}
