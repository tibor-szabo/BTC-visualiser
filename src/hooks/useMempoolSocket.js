import { useEffect, useRef } from 'react'
import { useBlockchainStore } from '../store/useBlockchainStore'

// ─────────────────────────────────────────────────────────────────────────────
// DATA LAYER — live feed from mempool.space over WebSocket.
// Docs: https://mempool.space/docs/api/websocket
// We subscribe to blocks, mempool-blocks and stats, parse defensively (the
// payload shape varies by message), and push normalized data into the store.
// ─────────────────────────────────────────────────────────────────────────────

const WS_URL = 'wss://mempool.space/api/v1/ws'
const VBYTES_PER_BLOCK = 1_000_000 // ~1 MvB per block, for backlog estimation

export function useMempoolSocket() {
  const wsRef = useRef(null)
  const retryRef = useRef(0)
  const closedByUs = useRef(false)

  const { setStatus, setMempool, pushBlock, seedBlocks } = useBlockchainStore.getState()

  useEffect(() => {
    closedByUs.current = false

    function connect() {
      setStatus(retryRef.current ? 'reconnecting' : 'connecting')
      const ws = new WebSocket(WS_URL)
      wsRef.current = ws

      ws.onopen = () => {
        retryRef.current = 0
        setStatus('live')
        ws.send(JSON.stringify({ action: 'init' }))
        ws.send(JSON.stringify({ action: 'want', data: ['blocks', 'mempool-blocks', 'stats'] }))
      }

      ws.onmessage = (evt) => {
        let msg
        try {
          msg = JSON.parse(evt.data)
        } catch {
          return
        }
        handleMessage(msg, { setMempool, pushBlock, seedBlocks })
      }

      ws.onclose = () => {
        if (closedByUs.current) return
        scheduleReconnect()
      }
      ws.onerror = () => {
        try { ws.close() } catch {}
      }
    }

    function scheduleReconnect() {
      setStatus('reconnecting')
      retryRef.current = Math.min(retryRef.current + 1, 6)
      const delay = Math.min(1000 * 2 ** retryRef.current, 15000)
      setTimeout(() => {
        if (!closedByUs.current) connect()
      }, delay)
    }

    connect()

    return () => {
      closedByUs.current = true
      try { wsRef.current?.close() } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

function handleMessage(msg, { setMempool, pushBlock, seedBlocks }) {
  // initial history of blocks
  if (Array.isArray(msg.blocks)) seedBlocks(msg.blocks)

  // single new block
  if (msg.block) pushBlock(normalizeBlock(msg.block))

  // mempool info — overall size / vbytes
  if (msg.mempoolInfo) {
    setMempool({
      count: msg.mempoolInfo.size,
      vbytes: msg.mempoolInfo.bytes, // note: 'bytes' here is weight-derived vbytes on the API
    })
  }

  // projected blocks of backlog — strongest congestion signal
  const projected = msg['mempool-blocks']
  if (Array.isArray(projected)) {
    const totalVBytes = projected.reduce((acc, b) => acc + (b.blockVSize || 0), 0)
    setMempool({
      backlogBlocks: totalVBytes / VBYTES_PER_BLOCK,
      medianFee: projected[0]?.medianFee ?? undefined,
    })
  }
}

// Normalize the mempool.space block shape to what the scene expects.
function normalizeBlock(b) {
  return {
    id: b.id,
    height: b.height,
    timestamp: b.timestamp,
    previousblockhash: b.previousblockhash,
    extras: {
      pool: b.extras?.pool || null,
      medianFee: b.extras?.medianFee,
      totalFees: b.extras?.totalFees,
      txCount: b.tx_count ?? b.extras?.txCount,
    },
  }
}
