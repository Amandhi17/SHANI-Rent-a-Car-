import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import { BUSINESS } from '../config.js'
import { openBooking } from '../booking.js'

const LINKS = [
  ['Home', '#home'],
  ['Fleet', '#fleet'],
  ['Services', '#services'],
  ['Tours', '#tours'],
  ['How it works', '#how'],
  ['FAQ', '#faq'],
  ['Contact', '#contact'],
]

export default function Header() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('#home')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Highlight the menu item of the section on screen
  useEffect(() => {
    const ids = LINKS.map(([, href]) => href.slice(1))
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean)
    if (!('IntersectionObserver' in window) || !els.length) return
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive('#' + e.target.id) })
    }, { rootMargin: '-45% 0px -50% 0px' })
    els.forEach((el) => spy.observe(el))
    return () => spy.disconnect()
  }, [])

  return (
    <header className={`header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="topbar">
        <div className="wrap topbar-in">
          <span><Icon name="pin" size={15} /> {BUSINESS.address}</span>
          <span className="topbar-right">
            <span><Icon name="phone" size={15} /> {BUSINESS.phoneDisplay}</span>
            <a href={`mailto:${BUSINESS.email}`}><Icon name="mail" size={15} /> {BUSINESS.email}</a>
          </span>
        </div>
      </div>
      <nav className="wrap nav" aria-label="Main">
        <a href="#home" className="brand" aria-label={BUSINESS.name}>
          <img src="/logo-header.webp" alt={`${BUSINESS.name} logo`} width="240" height="124" />
        </a>
        <ul className={`nav-links ${open ? 'open' : ''}`}>
          {LINKS.map(([label, href]) => (
            <li key={href}><a href={href} className={active === href ? 'active' : ''} aria-current={active === href ? 'true' : undefined} onClick={() => setOpen(false)}>{label}</a></li>
          ))}
          <li className="nav-cta-mobile">
            <button type="button" className="btn btn-wa" onClick={() => openBooking()} aria-haspopup="dialog">
              <Icon name="whatsapp" /> Book on WhatsApp
            </button>
          </li>
        </ul>
        <button type="button" className="btn btn-wa nav-cta" onClick={() => openBooking()} aria-haspopup="dialog">
          <Icon name="whatsapp" /> Book Now
        </button>
        <button className="burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} size={26} />
        </button>
      </nav>
    </header>
  )
}
