import Icon from './Icon.jsx'
import { BUSINESS } from '../config.js'
import { openBooking } from '../booking.js'

export default function CtaBand() {
  const items = [
    { icon: 'phone', label: 'Call us', value: BUSINESS.phoneDisplay, href: `tel:+${BUSINESS.whatsapp}` },
    { icon: 'mail', label: 'Email us', value: BUSINESS.email, href: `mailto:${BUSINESS.email}` },
    { icon: 'pin', label: 'Location', value: BUSINESS.address },
    BUSINESS.facebook && { icon: 'facebook', label: 'Follow us', value: 'Facebook page', href: BUSINESS.facebook, external: true },
  ].filter(Boolean)

  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      {/* Replace /public/contact-car.webp to change this photo */}
      <div className="contact-photo" aria-hidden="true">
        <img src="/contact-car.webp" alt="White rental SUV on a mountain road in Sri Lanka at sunset" width="597" height="388" loading="lazy" decoding="async" />
      </div>

      <div className="wrap contact-in">
        <div className="contact-intro">
          <p className="kicker-line">Get in touch</p>
          <h2 id="contact-title">
            Ready to hit{' '}
            <em>
              the road?
              <svg className="swoosh" viewBox="0 0 340 30" preserveAspectRatio="none" aria-hidden="true">
                <path d="M6 24 C 90 8, 210 2, 334 9 C 236 9, 128 15, 22 28 Z" />
              </svg>
            </em>
          </h2>
          <p className="contact-lead">
            Have a question, need a quote, or want to book a vehicle?
            We’re here to help you plan your next journey.
          </p>
          <button type="button" className="btn btn-wa btn-lg" onClick={() => openBooking()} aria-haspopup="dialog">
            <Icon name="whatsapp" size={20} /> Chat on WhatsApp <Icon name="arrow" size={18} />
          </button>
        </div>

        <ul className="contact-list">
          {items.map((it) => {
            const body = (
              <>
                <span className="c-icon"><Icon name={it.icon} size={21} /></span>
                <span className="c-text"><strong>{it.label}</strong><span>{it.value}</span></span>
              </>
            )
            return (
              <li key={it.label}>
                {it.href
                  ? <a href={it.href} {...(it.external ? { target: '_blank', rel: 'noreferrer' } : {})}>{body}</a>
                  : <div>{body}</div>}
              </li>
            )
          })}
        </ul>
      </div>

      <svg className="contact-wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40 C 220 -6, 470 34, 760 70 C 1000 98, 1240 70, 1440 52 L1440 90 L0 90 Z" fill="#2E6447" />
        <path d="M0 62 C 260 26, 520 52, 780 78 C 1020 100, 1260 84, 1440 70 L1440 90 L0 90 Z" fill="#13301F" />
      </svg>
    </section>
  )
}
