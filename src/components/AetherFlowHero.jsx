import React, { useRef, useEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import Paper5Logo from './Paper5Logo'
import './AetherFlowHero.css'

export default function AetherFlowHero({
  onGetStarted = () => {},
  onExplore = () => {}
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    let animationFrameId = null
    let isVisible = true
    let particles = []
    const mouse = { x: null, y: null, radius: 200 }

    const isDarkMode = () => {
      return document.documentElement.getAttribute('data-theme') === 'dark'
    }

    class Particle {
      constructor(x, y, directionX, directionY, size, color) {
        this.x = x
        this.y = y
        this.directionX = directionX
        this.directionY = directionY
        this.size = size
        this.color = color
      }

      draw() {
        ctx.beginPath()
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2, false)
        ctx.fillStyle = this.color
        ctx.fill()
      }

      update() {
        if (this.x > canvas.width || this.x < 0) {
          this.directionX = -this.directionX
        }
        if (this.y > canvas.height || this.y < 0) {
          this.directionY = -this.directionY
        }

        // Mouse collision & repulsion
        if (mouse.x !== null && mouse.y !== null) {
          const dx = mouse.x - this.x
          const dy = mouse.y - this.y
          const distance = Math.sqrt(dx * dx + dy * dy)
          if (distance < mouse.radius + this.size) {
            const forceDirectionX = dx / distance
            const forceDirectionY = dy / distance
            const force = (mouse.radius - distance) / mouse.radius
            this.x -= forceDirectionX * force * 4.5
            this.y -= forceDirectionY * force * 4.5
          }
        }

        this.x += this.directionX
        this.y += this.directionY
        this.draw()
      }
    }

    function init() {
      particles = []
      const dark = isDarkMode()
      const isMobile = canvas.width < 768
      const maxCount = isMobile ? 28 : 75
      const divisor = isMobile ? 14000 : 12000
      const numberOfParticles = Math.min(maxCount, Math.max(20, Math.floor((canvas.height * canvas.width) / divisor)))

      for (let i = 0; i < numberOfParticles; i++) {
        const size = Math.random() * 2.2 + 1
        const x = Math.random() * (canvas.width - size * 4) + size * 2
        const y = Math.random() * (canvas.height - size * 4) + size * 2
        const directionX = Math.random() * 0.45 - 0.225
        const directionY = Math.random() * 0.45 - 0.225

        const color = dark
          ? 'rgba(192, 132, 252, 0.85)'
          : 'rgba(99, 102, 241, 0.75)'

        particles.push(new Particle(x, y, directionX, directionY, size, color))
      }
    }

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement ? canvas.parentElement.clientWidth : window.innerWidth
      canvas.height = canvas.parentElement ? canvas.parentElement.clientHeight : window.innerHeight
      init()
    }
    window.addEventListener('resize', resizeCanvas)
    resizeCanvas()

    const connect = () => {
      const dark = isDarkMode()
      const maxDist = (canvas.width / 7.5) * (canvas.height / 7.5)
      const hasMouse = mouse.x !== null && mouse.y !== null
      const mouseRadiusSq = mouse.radius * mouse.radius

      ctx.lineWidth = 1
      ctx.strokeStyle = dark ? 'rgba(192, 132, 252, 0.24)' : 'rgba(99, 102, 241, 0.20)'
      ctx.beginPath()

      for (let a = 0; a < particles.length; a++) {
        const pa = particles[a]
        for (let b = a + 1; b < particles.length; b++) {
          const pb = particles[b]
          const dx = pa.x - pb.x
          const dy = pa.y - pb.y
          const distance = dx * dx + dy * dy

          if (distance < maxDist) {
            if (hasMouse) {
              const dxm = pa.x - mouse.x
              const dym = pa.y - mouse.y
              if (dxm * dxm + dym * dym < mouseRadiusSq) {
                const opacityValue = Math.max(0.1, 1 - distance / 22000)
                ctx.stroke()
                ctx.beginPath()
                ctx.strokeStyle = dark
                  ? `rgba(255, 255, 255, ${opacityValue * 0.95})`
                  : `rgba(79, 70, 229, ${opacityValue * 0.85})`
                ctx.moveTo(pa.x, pa.y)
                ctx.lineTo(pb.x, pb.y)
                ctx.stroke()
                ctx.strokeStyle = dark ? 'rgba(192, 132, 252, 0.24)' : 'rgba(99, 102, 241, 0.20)'
                ctx.beginPath()
                continue
              }
            }
            ctx.moveTo(pa.x, pa.y)
            ctx.lineTo(pb.x, pb.y)
          }
        }
      }
      ctx.stroke()
    }

    const drawFrame = (shouldUpdate = true) => {
      const dark = isDarkMode()

      // Fill canvas background with Paper5 theme color
      ctx.fillStyle = dark ? '#09090b' : '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      for (let i = 0; i < particles.length; i++) {
        if (shouldUpdate) {
          particles[i].update()
        } else {
          particles[i].draw()
        }
      }
      connect()
    }

    let lastFrameTime = 0
    const isMobileViewport = canvas.width < 768
    const frameInterval = isMobileViewport ? 32 : 0

    const animate = (timestamp = 0) => {
      if (!isVisible || document.hidden) {
        animationFrameId = null
        return
      }
      animationFrameId = requestAnimationFrame(animate)
      if (frameInterval > 0 && timestamp - lastFrameTime < frameInterval) return
      lastFrameTime = timestamp
      drawFrame(true)
    }

    const startAnimation = () => {
      if (!animationFrameId && isVisible && !document.hidden) {
        animationFrameId = requestAnimationFrame(animate)
      }
    }

    const handleVisibilityChange = () => {
      if (!document.hidden && isVisible && !animationFrameId) {
        animationFrameId = requestAnimationFrame(animate)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true
              if (isVisible && !animationFrameId) {
                animationFrameId = requestAnimationFrame(animate)
              }
            },
            { threshold: 0.05 }
          )
        : null
    if (observer) observer.observe(canvas)

    const handleMouseMove = (event) => {
      mouse.x = event.clientX
      mouse.y = event.clientY
    }

    const handleMouseOut = () => {
      mouse.x = null
      mouse.y = null
    }

    const handleTouchMove = (event) => {
      if (event.touches.length > 0) {
        mouse.x = event.touches[0].clientX
        mouse.y = event.touches[0].clientY
      }
    }

    const handleTouchEnd = () => {
      mouse.x = null
      mouse.y = null
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseout', handleMouseOut)
    window.addEventListener('touchmove', handleTouchMove, { passive: true })
    window.addEventListener('touchend', handleTouchEnd)

    startAnimation()

    return () => {
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseout', handleMouseOut)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (observer) observer.disconnect()
      if (animationFrameId) cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return (
    <section id="hero" className="aether-hero-container hero-section">
      {/* Interactive Canvas Background */}
      <canvas ref={canvasRef} className="aether-canvas" />

      {/* Organic Stepped Ink Backdrop */}
      <div className="aether-ink-backdrop" aria-hidden="true">
        <svg viewBox="0 0 800 720" className="aether-ink-svg" preserveAspectRatio="xMidYMid meet">
          <defs>
            <filter id="aether-ink-edge-outer" x="-15%" y="-15%" width="130%" height="130%">
              <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="4" seed="11" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="48" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <filter id="aether-ink-edge-mid" x="-15%" y="-15%" width="130%" height="130%">
              <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="4" seed="23" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="38" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <filter id="aether-ink-edge-core" x="-15%" y="-15%" width="130%" height="130%">
              <feTurbulence type="fractalNoise" baseFrequency="0.032" numOctaves="3" seed="37" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="28" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
          {/* Outer stepped gray contour halos */}
          <ellipse cx="400" cy="360" rx="285" ry="265" fill="#e4e4e7" opacity="0.65" filter="url(#aether-ink-edge-outer)" />
          <ellipse cx="404" cy="356" rx="262" ry="244" fill="#a1a1aa" opacity="0.55" filter="url(#aether-ink-edge-outer)" />
          <ellipse cx="396" cy="362" rx="240" ry="222" fill="#52525b" opacity="0.72" filter="url(#aether-ink-edge-mid)" />
          <ellipse cx="400" cy="358" rx="218" ry="202" fill="#27272a" opacity="0.92" filter="url(#aether-ink-edge-mid)" />
          {/* Deep charcoal-black core */}
          <ellipse cx="400" cy="360" rx="196" ry="182" fill="#111114" filter="url(#aether-ink-edge-core)" />
        </svg>
      </div>

      {/* Foreground Content — immediately visible for instant LCP */}
      <div className="aether-content">
        <div className="aether-hero-logo">
          <Paper5Logo size={68} alt="Paper5" />
        </div>

        <h1
          className="aether-headline"
          aria-label="Client sprint workspace for dev agencies."
        >
          <span className="aether-headline-row1">
            <span className="aether-word">Client</span>{' '}
            <span className="aether-word">sprint</span>{' '}
            <span className="aether-word">workspace</span>
          </span>
          <span className="aether-headline-row2">
            <span className="aether-word">for</span>{' '}
            <span className="aether-word">dev</span>{' '}
            <span className="aether-word">agencies.</span>
          </span>
        </h1>

        <p className="aether-subtext">
          Auto-sync GitHub PRs, lock sprint scope, and send weekly client digests.
        </p>

        <div className="aether-cta-row">
          <button
            className="aether-btn-primary"
            onClick={onGetStarted}
          >
            <span>Get Started</span>
            <ArrowRight size={16} />
          </button>
          <a
            href="#problem"
            onClick={onExplore}
            className="aether-btn-ghost"
          >
            <span>Explore Platform</span>
          </a>
        </div>

        <div className="aether-hero-trust-badges">
          <span>Free during launch</span>
          <span className="dot-sep" aria-hidden="true">•</span>
          <span>No credit card required</span>
        </div>
      </div>
    </section>
  )
}
