# The Living Chain

A real-time, artistic visualization of the Bitcoin blockchain — a living digital
painting rather than a dashboard. Built with **React + Three.js (React Three Fiber)**.

A stylized mountain *is* the chain. A beacon at its summit marks the tip. Glowing
motes gather at the base as the mempool fills; when a block is mined, a painterly
brush stroke in the mining pool's colours sweeps the frame. The whole scene's
light and palette shift between calm and storm with network conditions.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL. Data streams live from the public
[mempool.space WebSocket API](https://mempool.space/docs/api/websocket) — no key needed.

> Stack note: pinned to a known-good combo (React 18 · @react-three/fiber 8 ·
> drei 9 · postprocessing 2 · three 0.168). You can move to R3F 9 / React 19
> later; check current versions before upgrading.

## How it's wired

```
data (WebSocket)  →  store (zustand)  →  mood (per-frame)  →  palette  →  scene
```

- `hooks/useMempoolSocket.js` — live feed, reconnect, defensive parsing
- `store/useBlockchainStore.js` — single source of truth
- `hooks/useMood.js` — turns network state into 0..1 feeling channels, frame-damped
- `config/palettes.js` — the two emotional poles (calm ↔ storm)
- `config/pools.js` — per-pool brush palettes (+ hash-derived fallback)
- `scene/*` — Atmosphere, MountainRange, Mountain, Beacon, Mempool, BlockStrokes, Effects

See `ARCHITECTURE.md` for the full scene composition and the roadmap of next steps.

## Quality scaling

Particle counts, DPR, multisampling and grain scale down on mobile
(`hooks/useIsMobile.js`) to hold 60fps. Mood updates and uniform writes happen in
`useFrame` via refs, so the render loop never triggers React re-renders.
