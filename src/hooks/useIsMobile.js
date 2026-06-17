import { useEffect, useState } from 'react'

// Lightweight responsive + capability flag. Drives quality scaling
// (particle counts, post-processing, DPR) so we hold 60fps on phones.
export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return isMobile
}
