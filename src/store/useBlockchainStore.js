import { create } from 'zustand'

// ─────────────────────────────────────────────────────────────────────────────
// STORE — the single source of truth for live network state.
// The data layer (useMempoolSocket) writes here; the scene reads from here.
// Mood is *derived* every frame inside the Scene (not stored) to avoid React
// re-renders on the render loop.
// ─────────────────────────────────────────────────────────────────────────────

export const useBlockchainStore = create((set, get) => ({
  // connection
  status: 'connecting', // 'connecting' | 'live' | 'reconnecting' | 'offline'

  // mempool
  mempoolCount: 0,        // unconfirmed tx count
  mempoolVBytes: 0,       // total vbytes in mempool
  backlogBlocks: 0,       // projected blocks of backlog (from mempool-blocks)
  medianFee: 0,           // sat/vB of next block

  // chain
  latestBlock: null,      // most recent block object (with extras.pool)
  blocks: [],             // recent history (newest first), capped
  lastBlockTime: Date.now() / 1000, // unix seconds of last seen block

  // a monotonically increasing id bumped whenever a *new* block arrives,
  // so the scene can fire a brush stroke exactly once per block.
  blockEvent: 0,

  setStatus: (status) => set({ status }),

  setMempool: ({ count, vbytes, backlogBlocks, medianFee }) =>
    set((s) => ({
      mempoolCount: count ?? s.mempoolCount,
      mempoolVBytes: vbytes ?? s.mempoolVBytes,
      backlogBlocks: backlogBlocks ?? s.backlogBlocks,
      medianFee: medianFee ?? s.medianFee,
    })),

  pushBlock: (block) => {
    const { latestBlock, blocks } = get()
    if (latestBlock && block.height === latestBlock.height) return // dedupe
    set({
      latestBlock: block,
      blocks: [block, ...blocks].slice(0, 12),
      lastBlockTime: block.timestamp || Date.now() / 1000,
      blockEvent: get().blockEvent + 1,
    })
  },

  // seed history on connect (init payload), without firing block events
  seedBlocks: (arr = []) => {
    if (!arr.length) return
    const sorted = [...arr].sort((a, b) => b.height - a.height)
    set({
      blocks: sorted.slice(0, 12),
      latestBlock: sorted[0],
      lastBlockTime: sorted[0]?.timestamp || Date.now() / 1000,
    })
  },
}))
