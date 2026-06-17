import { useEffect, useState } from 'react'
import { useBlockchainStore } from '../store/useBlockchainStore'
import { poolName } from '../config/pools'

// A deliberately quiet HUD. The scene is the hero; this is just a whisper of
// data in the corners — chain tip, who mined it, how the mempool feels.
export default function Overlay() {
  const status = useBlockchainStore((s) => s.status)
  const latest = useBlockchainStore((s) => s.latestBlock)
  const mempoolCount = useBlockchainStore((s) => s.mempoolCount)
  const medianFee = useBlockchainStore((s) => s.medianFee)
  const lastBlockTime = useBlockchainStore((s) => s.lastBlockTime)

  const since = useElapsed(lastBlockTime)

  return (
    <div className="hud" aria-hidden="false">
      <header className="hud-top">
        <div className="hud-title">The Living Chain</div>
        <div className={`hud-status hud-status--${status}`}>
          <span className="dot" /> {status}
        </div>
      </header>

      <footer className="hud-bottom">
        <Stat label="block" value={latest ? `#${latest.height.toLocaleString()}` : '—'} />
        <Stat label="mined by" value={latest ? poolName(latest) : '—'} />
        <Stat label="since block" value={fmtDuration(since)} />
        <Stat label="mempool" value={mempoolCount ? mempoolCount.toLocaleString() : '—'} />
        <Stat label="median fee" value={medianFee ? `${Math.round(medianFee)} sat/vB` : '—'} />
      </footer>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  )
}

function useElapsed(sinceUnix) {
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [])
  return Math.max(0, Math.floor(Date.now() / 1000 - sinceUnix))
}

function fmtDuration(s) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}m ${String(sec).padStart(2, '0')}s`
}
