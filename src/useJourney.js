import { useEffect, useRef, useState } from 'react'

const smooth = (x) => x * x * (3 - 2 * x)

/**
 * Turns scroll position into a journey value: 0 is the opening view, 1..n the
 * projects, n + 1 the closing overview. The value holds still while a stop's
 * text is pinned and moves only between stops.
 */
export function useJourney() {
  const journey = useRef(0)
  const [stop, setStop] = useState(0)
  const [covered, setCovered] = useState(false)

  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      const stops = [...document.querySelectorAll('[data-stop]')]
      const vh = window.innerHeight
      const tops = stops.map((el) => el.getBoundingClientRect().top)
      let i = 0
      while (i < tops.length - 1 && tops[i + 1] <= 0) i++
      let f = 0
      if (i < tops.length - 1) {
        // Travel starts when this stop's text unpins, ends as the next one pins.
        const travel = Math.min(vh, tops[i + 1] - tops[i])
        f = Math.min(1, Math.max(0, 1 - tops[i + 1] / travel))
      }
      journey.current = i + smooth(f)
      setStop(Math.round(journey.current))
      const solid = document.getElementById('solid').getBoundingClientRect()
      setCovered(solid.top <= 0 && solid.bottom >= vh)
    }
    const queue = () => { frame ||= requestAnimationFrame(read) }
    read()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [])

  return { journey, stop, covered }
}

export function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query)
    const on = () => setReduced(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return reduced
}
