import React, { useRef, useEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import './AetherFlowHero.css'

export default function AetherFlowHero({
  onGetStarted = () => {},
  onExplore = () => {}
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const ctx = canvas.getContext('2d')
    let animationFrameId = null
    let idleHandle = null
    let timeoutHandle = null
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
      const maxCount = isMobile ? 28 : 110
      const divisor = isMobile ? 14000 : 10000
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

      for (let a = 0; a < particles.length; a++) {
        for (let b = a; b < particles.length; b++) {
          const dx = particles[a].x - particles[b].x
          const dy = particles[a].y - particles[b].y
          const distance = dx * dx + dy * dy

          if (distance < maxDist) {
            const opacityValue = 1 - distance / 22000

            const dx_mouse = mouse.x ? particles[a].x - mouse.x : 9999
            const dy_mouse = mouse.y ? particles[a].y - mouse.y : 9999
            const mouseDist = Math.sqrt(dx_mouse * dx_mouse + dy_mouse * dy_mouse)

            if (mouse.x && mouseDist < mouse.radius) {
              ctx.strokeStyle = dark
                ? `rgba(255, 255, 255, ${opacityValue * 0.95})`
                : `rgba(79, 70, 229, ${opacityValue * 0.85})`
            } else {
              ctx.strokeStyle = dark
                ? `rgba(192, 132, 252, ${opacityValue * 0.35})`
                : `rgba(99, 102, 241, ${opacityValue * 0.28})`
            }

            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(particles[a].x, particles[a].y)
            ctx.lineTo(particles[b].x, particles[b].y)
            ctx.stroke()
          }
        }
      }
    }

    const drawFrame = (shouldUpdate = true) => {
      const dark = isDarkMode()

      // Fill canvas background with Paper5 theme color
      ctx.fillStyle = dark ? '#09090b' : '#f4f1ed'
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
      if (prefersReducedMotion) {
        drawFrame(false)
        return
      }
      if (!animationFrameId && isVisible && !document.hidden) {
        animationFrameId = requestAnimationFrame(animate)
      }
    }

    const handleVisibilityChange = () => {
      if (!document.hidden && isVisible && !prefersReducedMotion && !animationFrameId) {
        animationFrameId = requestAnimationFrame(animate)
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true
              if (isVisible && !prefersReducedMotion && !animationFrameId) {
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

    // Defer particle loop start until after initial hero paint/hydration
    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(startAnimation, { timeout: 250 })
    } else {
      timeoutHandle = window.setTimeout(startAnimation, 80)
    }

    return () => {
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseout', handleMouseOut)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (observer) observer.disconnect()
      if (idleHandle && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleHandle)
      }
      if (timeoutHandle) window.clearTimeout(timeoutHandle)
      if (animationFrameId) cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return (
    <section id="hero" className="aether-hero-container hero-section">
      {/* Interactive Canvas Background */}
      <canvas ref={canvasRef} className="aether-canvas" />

      {/* Foreground Content — immediately visible for instant LCP */}
      <div className="aether-content">
        <h1
          className="aether-headline"
          aria-label="Zero-input sprint workspace. Built for dev agencies."
        >
          <span className="aether-headline-row1">
            <span className="aether-word">Zero-input</span>{' '}
            <span className="aether-word">sprint</span>{' '}
            <span className="aether-word">workspace.</span>
          </span>
          <span className="aether-headline-row2">
            <span className="aether-word">Built</span>{' '}
            <span className="aether-word">for</span>{' '}
            <span className="aether-word">dev</span>{' '}
            <span className="aether-word">agencies.</span>
          </span>
        </h1>

        <p className="aether-subtext">
          Built for software dev agencies and studios (5–30 people). Auto-sync GitHub PRs, lock weekly client sprints, and send Friday Shipped Digests without status meetings.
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
