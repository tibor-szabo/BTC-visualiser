# Architecture & Scene Composition

## The frame

A fixed, slightly low camera looks up at a central peak, giving it reverence and
monumentality (the Journey / Gris instinct: make the human feel small before
something quiet and large). The peak sits near a third of the frame, leaving
generous sky as negative space so calm states can breathe. Three depth planes
carry parallax; colour, not detail, does the emotional work.

## Layers (back → front)

1. **Atmosphere** — a sky dome with a horizon→mid→zenith gradient and slow
   drifting painterly noise. The single biggest mood signal: its three colours
   are driven live by the blended palette.
2. **Mountain range** — flat parallax ridges for depth, swaying with the pointer.
3. **The Mountain** — the chain. A faceted low-poly peak with a base→summit
   gradient, a lit/shadow face split, and grain. Heavy and dark at the base,
   glowing where it meets the beacon.
4. **The Beacon** — a vertical additive light shaft at the summit marking the
   chain tip. Breathes slowly, flickers when a block is overdue, flares on a new
   block.
5. **Mempool** — glowing motes gathering at the base. Count tracks mempool
   fullness, agitation tracks tension, colour tracks fee pressure. Empty mempool
   ≈ near-empty base; congestion ≈ a dense, restless crowd.
6. **Block strokes** — on each new block, a painterly stroke in the mining pool's
   palette sweeps the frame, momentarily recolouring the atmosphere.
7. **Post** — bloom (swells with the beacon), vignette, fine grain.

## The mood system (data → feeling)

Network state collapses into a handful of damped 0..1 channels (`hooks/useMood`):

| channel      | source                                   | drives                         |
|--------------|------------------------------------------|--------------------------------|
| `congestion` | projected backlog blocks                 | palette storm blend            |
| `overdue`    | seconds since last block vs ~600s target | beacon flicker                 |
| `tension`    | weighted congestion + overdue            | master calm↔storm palette, bloom |
| `activity`   | mempool fullness                         | particle count                 |
| `feeHeat`    | median next-block fee                    | particle colour, bloom         |

Targets are recomputed each frame and damped with frame-rate-independent
exponential smoothing so transitions feel like weather, not switches.

## Data flow

```
mempool.space WS ─▶ useMempoolSocket ─▶ useBlockchainStore (zustand)
                                              │
                              Scene.useFrame ─┤  update mood, blend palette
                                              ▼
        Atmosphere · Mountain · Beacon · Mempool · BlockStrokes  (read refs)
```

The render loop never calls `setState`; the HUD is the only React subscriber and
it updates at human pace.

## Roadmap (next steps)

This scaffold runs end to end with first-pass visuals. Planned refinements:

- **Mempool → chain transfer**: on a block, lift a burst of base particles up the
  mountain and absorb them into the summit (the confirmation metaphor).
- **Richer mountain**: silhouette built from real noise, snow line, layered
  painterly texture; optional reflected water plane in the foreground.
- **Stroke craft**: per-pool stroke shapes and easing; multiple bristled passes;
  a faint after-glow that lingers and tints the next few seconds.
- **Block strata**: each mined block leaves a faint horizontal stratum in the
  mountain so its recent history is visible in the rock.
- **Audio (optional)**: ambient pad via `tone`, tuned to mood; a soft chime on
  blocks.
- **Perf pass**: `useDetectGPU` tiers, frustum-aware particle budget, optional
  half-res bloom on low-end devices.
- **Accessibility**: reduced-motion variant that calms camera + particle motion.
```
