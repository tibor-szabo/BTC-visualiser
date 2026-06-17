// ─────────────────────────────────────────────────────────────────────────────
// MINING POOL SIGNATURES
// Each known pool gets a two-color gradient used for its "brush stroke" when it
// mines a block. Unknown pools get a unique gradient derived from the block hash,
// so every block still feels like its own event.
// ─────────────────────────────────────────────────────────────────────────────

// Keyed by a normalized pool slug. Values: [fromHex, toHex].
const POOL_PALETTES = {
  'foundryusa': ['#F7931A', '#FFD27A'],
  'antpool': ['#E63946', '#FF8FA3'],
  'viabtc': ['#2A9D8F', '#76E4D4'],
  'f2pool': ['#457B9D', '#A8DADC'],
  'binancepool': ['#F0B90B', '#FCE38A'],
  'marapool': ['#7B2CBF', '#C77DFF'],
  'luxor': ['#06D6A0', '#7CF0CE'],
  'spiderpool': ['#8338EC', '#B388FF'],
  'secpool': ['#3A86FF', '#9CC7FF'],
  'braiinspool': ['#FF5400', '#FF9E5E'],
  'slushpool': ['#FF5400', '#FF9E5E'],
  'ultimuspool': ['#EF476F', '#FFA8BF'],
  'sbicrypto': ['#118AB2', '#73C2D9'],
  'poolin': ['#06AED5', '#7FE0F0'],
  'whitepool': ['#E0E0E0', '#FFFFFF'],
  'oceanxyz': ['#00B4D8', '#90E0EF'],
}

function normalizeSlug(name = '') {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '')
}

// Cheap deterministic hue from a hex string (block hash) → pleasant gradient.
function hashToGradient(hash = '') {
  let h = 0
  for (let i = 0; i < hash.length; i++) h = (h * 31 + hash.charCodeAt(i)) >>> 0
  const hue = (h % 360) / 360
  const from = hslHex(hue, 0.62, 0.55)
  const to = hslHex((hue + 0.08) % 1, 0.7, 0.72)
  return [from, to]
}

function hslHex(h, s, l) {
  const a = s * Math.min(l, 1 - l)
  const f = (n) => {
    const k = (n + h * 12) % 12
    const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(255 * v)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

// Resolve a block to its [fromHex, toHex] brush palette.
export function poolPalette(block) {
  const name = block?.extras?.pool?.slug || block?.extras?.pool?.name || ''
  const slug = normalizeSlug(name)
  if (POOL_PALETTES[slug]) return POOL_PALETTES[slug]
  return hashToGradient(block?.id || block?.previousblockhash || String(block?.height || ''))
}

export function poolName(block) {
  return block?.extras?.pool?.name || 'Unknown'
}
