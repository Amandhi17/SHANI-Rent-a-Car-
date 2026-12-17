import { useEffect, useRef, useState } from 'react'

// Smooth line chart with a soft green area underneath (no chart library needed)
export default function LineChart({ data, format = (v) => v, height = 260, color = '#1E6B3A' }) {
  const box = useRef(null)
  const [width, setWidth] = useState(600)
  const [hover, setHover] = useState(null)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(260, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const pad = { l: 44, r: 14, t: 14, b: 30 }
  const w = width - pad.l - pad.r
  const h = height - pad.t - pad.b
  const max = Math.max(...data.map((d) => d.value), 0)
  const step = niceStep(max / 4 || 1)
  const top = Math.max(step * 4, step)
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
  const x = (i) => pad.l + (data.length <= 1 ? w / 2 : (i / (data.length - 1)) * w)
  const y = (v) => pad.t + h - (v / top) * h
  const pts = data.map((d, i) => [x(i), y(d.value)])
  const line = smooth(pts, pad.t + h)
  const area = pts.length ? `${line} L${pts[pts.length - 1][0]},${pad.t + h} L${pts[0][0]},${pad.t + h} Z` : ''
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(w / 62))))
  // show every n-th label, plus the last one (skipping a regular label that would touch it)
  const showLabel = (i) => i === data.length - 1 || (i % every === 0 && data.length - 1 - i >= every * 0.7)
  const id = useRef(`g${Math.random().toString(36).slice(2, 8)}`).current

  return (
    <div className="lc" ref={box}>
      <svg width={width} height={height} role="img" aria-label="Trend chart"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          const i = Math.round(((e.clientX - r.left - pad.l) / w) * (data.length - 1))
          setHover(i >= 0 && i < data.length ? i : null)
        }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity=".28" />
            <stop offset="1" stopColor={color} stopOpacity=".02" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={pad.l + w} y1={y(t)} y2={y(t)} stroke="#E8EAE4" />
            <text x={pad.l - 10} y={y(t) + 4} textAnchor="end" className="lc-tick">{format(t, true)}</text>
          </g>
        ))}
        {data.map((d, i) => showLabel(i) && (
          <text key={d.label + i} x={x(i)} y={height - 8} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} className="lc-tick">{d.label}</text>
        ))}
        <path d={area} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map(([px, py], i) => (showLabel(i) || i === hover) && (
          <circle key={i} cx={px} cy={py} r={i === hover ? 5.5 : 3.5} fill="#fff" stroke={color} strokeWidth="2" />
        ))}
        {hover !== null && pts[hover] && (
          <g pointerEvents="none">
            <line x1={pts[hover][0]} x2={pts[hover][0]} y1={pad.t} y2={pad.t + h} stroke={color} strokeDasharray="3 4" opacity=".5" />
            <foreignObject x={Math.min(Math.max(pts[hover][0] - 70, 0), width - 140)} y={Math.max(pts[hover][1] - 58, 0)} width="140" height="48">
              <div className="lc-tip"><strong>{format(data[hover].value)}</strong><span>{data[hover].label}</span></div>
            </foreignObject>
          </g>
        )}
      </svg>
    </div>
  )
}

function niceStep(raw) {
  const p = 10 ** Math.floor(Math.log10(raw))
  const n = raw / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}

// Catmull-Rom → Bézier for a smooth line that passes through every point
function smooth(p, base) {
  if (!p.length) return ''
  let d = `M${p[0][0]},${p[0][1]}`
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0]},${Math.min(c1[1], base)} ${c2[0]},${Math.min(c2[1], base)} ${p2[0]},${p2[1]}` // never dip below the zero line
  }
  return d
}
