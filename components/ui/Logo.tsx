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

// Crop of the 1280x720 source video that contains the WHOLE animation (px):
// the text slides out to x≈1193 and the crystal ring reaches x≈208, so nothing may be clipped.
const CROP = { x: 196, y: 196, w: 1010, h: 326 }
// Where the final, resting logo sits inside the source frame. Used to cancel the extra
// animation space with negative margins so the logo aligns like a normal inline logo.
const REST = { left: 301, right: 1022 }
const VIDEO = { w: 1280, h: 720 }

/**
 * Animated Zynex Labs logo (muted, loops forever while visible; static final frame with reduced motion).
 * The video has a light-gray background, so CSS filters + blend modes make it
 * blend into white (light) or dark (dark) surfaces.
 */
export function Logo({ className = '', size = 'md', variant = 'light', immediate = false }: LogoProps) {
  const height = size === 'lg' ? 76 : 62
  const scale = height / CROP.h
  const width = Math.round(CROP.w * scale)
  const marginLeft = -Math.round((REST.left - CROP.x) * scale)
  const marginRight = -Math.round((CROP.x + CROP.w - REST.right) * scale)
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

    let visible = false
    let ready = immediate
    const sync = () => {
      if (visible && ready) video.play().catch(() => {})
      else video.pause()
    }
    const tryPlay = sync

    const introWillRun = !immediate && sessionStorage.getItem('zynex-loading-seen') !== 'true'
    const onIntroDone = () => { ready = true; sync() }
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
      style={{ height, width, marginLeft, marginRight }}
    >
      {failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={variant === 'dark' ? '/logo-full-light.png' : '/logo-full.png'}
          alt=""
          className="absolute object-contain"
          style={{ left: -marginLeft, width: Math.round((REST.right - REST.left) * scale), top: 0, height: '100%' }}
        />
      ) : (
        <video
          ref={videoRef}
          src={variant === 'dark' ? '/logo-intro.mp4' : '/logo-intro-light.mp4'}
          muted
          loop
          playsInline
          preload={variant === 'dark' ? 'auto' : 'metadata'}
          aria-hidden="true"
          tabIndex={-1}
          onError={() => setFailed(true)}
          className="pointer-events-none absolute left-0 top-0 max-w-none origin-top-left"
          style={
            variant === 'dark'
              ? {
                  // Only used by the 2s loading intro: crop + recolor the full 720p video with CSS.
                  width: `${(VIDEO.w / CROP.w) * 100}%`,
                  transform: `translate(${-(CROP.x / VIDEO.w) * 100}%, ${-(CROP.y / VIDEO.h) * 100}%)`,
                  filter,
                  mixBlendMode: 'screen',
                }
              : {
                  // Light variant is pre-cropped (CROP) and pre-recolored (brightness 1.1 / contrast 1.25
                  // baked in) on a pure-white background, so it needs no filter or blend mode and the
                  // browser can play it without per-frame compositing. Re-encode with ffmpeg if the logo changes.
                  width: '100%',
                  height: '100%',
                }
          }
        />
      )}
    </span>
  )
}
