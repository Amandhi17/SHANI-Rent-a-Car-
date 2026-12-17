import { useRef } from 'react'
import Icon from './Icon.jsx'
import { TOURS } from '../data/tours.js'
import { tourMessage, waLink } from '../whatsapp.js'

// One small landmark drawn on each destination card
function Motif({ type }) {
  switch (type) {
    case 'rock':
      return <path d="M120 150 Q122 96 150 88 L214 86 Q236 92 238 150 Z" fill="#66624F" />
    case 'temple':
      return (<g><ellipse cx="180" cy="150" rx="110" ry="10" fill="#8FA39A" opacity=".8" /><rect x="152" y="106" width="56" height="34" fill="#F3EFE6" /><path d="M140 108 L180 82 L220 108 Z" fill="#1D4531" /><rect x="172" y="118" width="16" height="22" fill="#1D4531" /></g>)
    case 'bridge':
      return (<g fill="#8A7F6A"><path d="M40 112 H320 V150 H40 Z" /><g fill="#24543B">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${56 + i * 44} 150 V132 a16 16 0 0 1 32 0 V150 Z`} />)}</g></g>)
    case 'lighthouse':
      return (<g><path d="M262 150 L270 74 L290 74 L298 150 Z" fill="#fff" /><rect x="266" y="64" width="28" height="12" fill="#1D4531" /><path d="M268 64 L280 52 L292 64 Z" fill="#1D4531" /><path d="M0 132 Q90 124 180 134 T360 128 V160 H0 Z" fill="#7F9C95" /></g>)
    case 'safari':
      return (<g fill="#2F3A2A"><path d="M244 150 V112 h6 V150 Z" /><ellipse cx="247" cy="106" rx="42" ry="9" /><path d="M86 140 q6-14 22-14 h22 q10 0 12 10 v10 h-6 v-8 h-30 v8 h-6 v-8 q-6 2-8 8 h-6 Z" /></g>)
    case 'tea':
      return (<g fill="none" stroke="#1D4531" strokeWidth="7" strokeLinecap="round">{[0, 1, 2, 3].map((i) => <path key={i} d={`M-10 ${120 + i * 12} Q180 ${100 + i * 12} 370 ${122 + i * 12}`} />)}</g>)
    default:
      return null
  }
}

function Scene({ t }) {
  return (
    <svg viewBox="0 0 360 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={`g-${t.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.sky[0]} /><stop offset="1" stopColor={t.sky[1]} />
        </linearGradient>
      </defs>
      <rect width="360" height="160" fill={`url(#g-${t.id})`} />
      <circle cx="70" cy="58" r="20" fill="#fff" opacity=".7" />
      <path d="M0 120 Q90 70 180 108 T360 96 V160 H0 Z" fill={t.land} opacity=".55" />
      <Motif type={t.motif} />
      <path d="M0 146 Q180 132 360 148 V160 H0 Z" fill={t.land} />
    </svg>
  )
}

export default function Tours() {
  const track = useRef(null)
  const go = (dir) => {
    const el = track.current
    if (!el) return
    const card = el.querySelector('.tour')
    el.scrollBy({ left: dir * ((card?.offsetWidth || 300) + 20), behavior: 'smooth' })
  }

  return (
    <section className="sec tours" id="tours" aria-labelledby="tours-title">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <p className="eyebrow light">Tours</p>
            <h2 id="tours-title">Where will the road take you?</h2>
            <p className="sec-lead">Tell us where you want to go — we’ll plan the route, the vehicle and the driver.</p>
          </div>
          <div className="arrows">
            <button aria-label="Previous destinations" onClick={() => go(-1)}><Icon name="left" size={22} /></button>
            <button aria-label="Next destinations" onClick={() => go(1)}><Icon name="right" size={22} /></button>
          </div>
        </div>
        <div className="tour-track" ref={track} tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }}>
          {TOURS.map((t) => (
            <article className="tour" key={t.id}>
              <div className="tour-art"><Scene t={t} /></div>
              <div className="tour-body">
                <p className="tour-region"><Icon name="pin" size={15} /> {t.region}</p>
                <h3>{t.name}</h3>
                <p>{t.text}</p>
                <a className="tour-link" href={waLink(tourMessage(t))} target="_blank" rel="noreferrer">
                  Plan this trip <Icon name="arrow" size={16} />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
