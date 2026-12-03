'use client'

import { useEffect, useRef, useState } from 'react'

interface LogoProps {
  className?: string
  size?: 'md' | 'lg'
  /** 'dark' = for dark backgrounds (colors inverted). */
  variant?: 'light' | 'dark'
  /** Start playing right away instead of waiting for the loading intro to finish. */
  immediate?: boolean
}

// Crop of the 1280x720 source video around the logo (px).
const CROP = { x: 288, y: 205, w: 734, h: 315 }
const VIDEO = { w: 1280, h: 720 }

/**
 * Animated Zynex Labs logo (plays once, muted, and rests on the final frame).
 * The video has a light-gray background, so CSS filters + blend modes make it
 * blend into white (light) or dark (dark) surfaces.
 */
export function Logo({ className = '', size = 'md', variant = 'light', immediate = false }: LogoProps) {
  const height = size === 'lg' ? 68 : 54
  const width = Math.round((height * CROP.w) / CROP.h)
  const wrapRef = useRef<HTMLSpanElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    const wrap = wrapRef.current
    if (!video || !wrap) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      const toEnd = () => { video.currentTime = Math.max(0, video.duration - 0.05) }
      if (video.readyState >= 1) toEnd()
      else video.addEventListener('loadedmetadata', toEnd, { once: true })
      return
    }

    let started = false
    let visible = false
    let ready = immediate
    const tryPlay = () => {
      if (started || !visible || !ready) return
      started = true
      video.play().catch(() => { started = false })
    }

    const introWillRun = !immediate && sessionStorage.getItem('zynex-loading-seen') !== 'true'
    const onIntroDone = () => { ready = true; tryPlay() }
    let fallback = 0
    if (introWillRun) {
      window.addEventListener('zynex:intro-done', onIntroDone, { once: true })
      fallback = window.setTimeout(onIntroDone, 4000)
    } else {
      ready = true
    }

    const io = new IntersectionObserver(entries => {
      visible = entries.some(e => e.isIntersecting)
      tryPlay()
    }, { threshold: 0.4 })
    io.observe(wrap)

    return () => {
      io.disconnect()
      window.removeEventListener('zynex:intro-done', onIntroDone)
      window.clearTimeout(fallback)
    }
  }, [immediate])

  const filter =
    variant === 'dark'
      ? 'grayscale(1) brightness(1.1) contrast(1.25) invert(1) contrast(0.93)'
      : 'brightness(1.1) contrast(1.25)'

  return (
    <span
      ref={wrapRef}
      role="img"
      aria-label="Zynex Labs"
      className={`relative inline-block shrink-0 overflow-hidden ${className}`}
      style={{ height, width }}
    >
      {failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={variant === 'dark' ? '/logo-full-light.png' : '/logo-full.png'}
          alt=""
          className="h-full w-full object-contain"
        />
      ) : (
        <video
          ref={videoRef}
          src="/logo-intro.mp4"
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onError={() => setFailed(true)}
          className="pointer-events-none absolute left-0 top-0 max-w-none origin-top-left"
          style={{
            width: `${(VIDEO.w / CROP.w) * 100}%`,
            transform: `translate(${-(CROP.x / VIDEO.w) * 100}%, ${-(CROP.y / VIDEO.h) * 100}%)`,
            filter,
            mixBlendMode: variant === 'dark' ? 'screen' : 'multiply',
          }}
        />
      )}
    </span>
  )
}
