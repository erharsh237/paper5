import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

export function useLenis() {
  useEffect(() => {
    if (typeof window === 'undefined') return

    // Only bypass on standalone mobile phone/tablet operating systems where touch momentum is native
    const isMobileOS = /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    if (isMobileOS) {
      document.documentElement.style.scrollBehavior = 'smooth'
      return
    }

    // Disable native CSS scroll-behavior: smooth while Lenis drives scroll via rAF
    document.documentElement.style.scrollBehavior = 'auto'

    // Initialize Lenis with buttery momentum for physical mouse wheel scrolling
    const lenis = new Lenis({
      lerp: 0.075,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.2,
      touchMultiplier: 1.0,
      syncTouch: false,
      autoResize: true,
      autoRaf: true,
      respectReducedMotion: false,
    })

    window.__lenis = lenis
    if (import.meta.env.DEV) {
      console.info('[Lenis] Smooth wheel scroll active')
    }

    return () => {
      lenis.destroy()
      window.__lenis = null
      document.documentElement.style.scrollBehavior = ''
    }
  }, [])
}
