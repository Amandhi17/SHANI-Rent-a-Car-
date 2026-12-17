import Icon from './Icon.jsx'
import { BUSINESS } from '../config.js'

const EXPLORE = [
  ['Our fleet', '#fleet'],
  ['Services', '#services'],
  ['Tours', '#tours'],
  ['How it works', '#how'],
  ['FAQ', '#faq'],
  ['Contact', '#contact'],
]

// Quiet hills and palms drawn behind the footer
function Scenery() {
  const fronds = [-150, -115, -80, -45, -10, 25]
  const palm = (x, y, s, lean) => (
    <g transform={`translate(${x} ${y}) scale(${s})`} key={x}>
      <path d={`M-2 0 Q${lean} -26 ${lean / 2} -52 L${lean / 2 + 3} -52 Q${lean + 4} -26 3 0 Z`} />
      {fronds.map((r) => (
        <path key={r} transform={`translate(${lean / 2 + 1} -52) rotate(${r})`} d="M0 0 Q14 -7 30 -2 Q16 1 0 0 Z" />
      ))}
    </g>
  )
  return (
    <svg className="foot-scenery" viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M0 170 C 90 120, 160 140, 230 110 C 300 84, 360 140, 430 168 C 480 190, 520 225, 580 260 L0 260 Z" fill="#1C4430" opacity=".55" />
      <path d="M900 260 C 980 228, 1060 196, 1130 160 C 1180 132, 1210 100, 1250 92 C 1300 84, 1350 118, 1440 110 L1440 260 Z" fill="#1C4430" opacity=".6" />
      <g fill="#1F4A34" opacity=".9">{[palm(1290, 150, 1.6, 6), palm(1336, 160, 1.15, -4)]}</g>
    </svg>
  )
}

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="footer">
      <Scenery />

      <div className="wrap foot-grid">
        <div className="foot-brand">
          <img className="foot-logo" src="/logo-footer.webp" alt={`${BUSINESS.name} logo`} width="300" height="151" loading="lazy" decoding="async" />
          <p>Car rentals, airport transfers and island tours across Sri Lanka — clean, safe and reliable vehicles for every journey.</p>
        </div>

        <nav className="foot-col" aria-label="Explore">
          <h3>Explore</h3>
          <ul className="foot-links">
            {EXPLORE.map(([label, href]) => (
              <li key={href}><a href={href}><Icon name="right" size={16} /> {label}</a></li>
            ))}
          </ul>
        </nav>

        <div className="foot-col">
          <h3>Contact us</h3>
          <ul className="foot-contact">
            <li><Icon name="phone" size={18} /> <a href={`tel:+${BUSINESS.whatsapp}`}>{BUSINESS.phoneDisplay}</a></li>
            <li><Icon name="mail" size={18} /> <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a></li>
            <li><Icon name="pin" size={18} /> <span>{BUSINESS.address}</span></li>
          </ul>
          {BUSINESS.facebook && (
            <a className="fb-pill" href={BUSINESS.facebook} target="_blank" rel="noreferrer">
              <Icon name="facebook" size={18} /> Facebook page
            </a>
          )}
        </div>

        <div className="foot-col">
          <h3>Opening hours</h3>
          <div className="foot-hours">
            <span className="foot-open"><span className="foot-open-dot" /> Open 24/7</span>
            <ul className="foot-contact">
              <li><Icon name="calendar" size={18} /> <span>{BUSINESS.hours.days}</span></li>
              <li><Icon name="clock" size={18} /> <span>{BUSINESS.hours.time}</span></li>
            </ul>
            <p>Airport pickups and bookings — any time, day or night.</p>
          </div>
        </div>
      </div>

      <div className="wrap foot-bottom">
        <p>© {year} {BUSINESS.name}. All rights reserved.</p>
        <a href="#home" className="to-top">Back to top <Icon name="chevron" size={16} className="up" /></a>
      </div>
    </footer>
  )
}
