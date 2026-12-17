import Icon from './Icon.jsx'

const ITEMS = [
  { icon: 'plane', title: 'Airport pickup', text: 'Met on arrival and on your way in minutes.' },
  { icon: 'wheel', title: 'Friendly drivers', text: 'Local drivers who know every road and stop.' },
  { icon: 'shield', title: 'Well-kept vehicles', text: 'Clean, serviced and checked before every trip.' },
  { icon: 'whatsapp', title: 'Book on WhatsApp', text: 'No sign-ups. Just message us and confirm.' },
]

export default function Highlights() {
  return (
    <section className="highlights" aria-label="Why travel with us">
      <div className="wrap hl-grid">
        {ITEMS.map((it) => (
          <div className="hl" key={it.title}>
            <span className="hl-icon"><Icon name={it.icon} size={24} /></span>
            <div>
              <h3>{it.title}</h3>
              <p>{it.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
