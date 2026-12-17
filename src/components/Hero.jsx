import Icon from './Icon.jsx'
import { waLink } from '../whatsapp.js'
import { BUSINESS } from '../config.js'

const FEATURES = [
  { icon: 'car', label: 'Self drive or with driver' },
  { icon: 'plane', label: 'Airport pickup & drop' },
  { icon: 'mountain', label: 'Hill-country tours' },
  { icon: 'palm', label: 'Island-wide tours' },
]

export default function Hero() {
  return (
    <section className="hero" id="home">
      {/* Replace /public/hero.webp to change the hero photo */}
      <div className="hero-media">
        <img className="hero-photo" src="/hero.webp" alt="White Shani rental SUV on a hill-country road with Sigiriya rock at sunrise, Sri Lanka" width="822" height="785" fetchpriority="high" decoding="async" />
      </div>

      <div className="wrap hero-in">
        <div className="hero-text">
          <p className="hero-kicker">
            <span><Icon name="car" size={18} /> Rent a car &amp; island tours in Sri Lanka</span>
          </p>

          <h1>
            Explore Sri Lanka
            <em>
              Your Way.
              <svg className="swoosh" viewBox="0 0 340 30" preserveAspectRatio="none" aria-hidden="true">
                <path d="M6 24 C 90 8, 210 2, 334 9 C 236 9, 128 15, 22 28 Z" />
              </svg>
            </em>
          </h1>

          <p className="hero-lead">
            Clean, comfortable vehicles with or without a driver — from airport pickups
            to hill-country road trips. Pick your car, send us a WhatsApp, and we’ll have it ready.
          </p>

          <div className="hero-actions">
            <a className="btn btn-primary btn-lg" href="#book">Check availability <Icon name="arrow" size={18} /></a>
            <a className="btn btn-ghost btn-lg" href={waLink(`Hello ${BUSINESS.name}! I have a question about renting a vehicle.`)} target="_blank" rel="noreferrer">
              <Icon name="whatsapp" size={19} /> Chat with us
            </a>
          </div>

          <ul className="hero-feats">
            {FEATURES.map((f) => (
              <li key={f.label}>
                <Icon name={f.icon} size={28} />
                <span>{f.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
