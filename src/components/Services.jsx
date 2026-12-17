import Icon from './Icon.jsx'
import { serviceMessage, waLink } from '../whatsapp.js'

export const SERVICES = [
  { icon: 'key', title: 'Self-drive rentals', text: 'Daily, weekly or monthly rentals for drivers with a valid licence.' },
  { icon: 'wheel', title: 'Car with driver', text: 'Sit back while an experienced local driver takes the wheel.' },
  { icon: 'plane', title: 'Airport transfers', text: 'Pickups and drop-offs at Bandaranaike International Airport (Katunayake).' },
  { icon: 'heart', title: 'Wedding & event cars', text: 'Decorated cars and luxury vehicles for your special day.' },
  { icon: 'clock', title: 'Long-term rentals', text: 'Special arrangements for business and long stays.' },
  { icon: 'map', title: 'Tour packages', text: 'Custom round tours across Sri Lanka planned around you.' },
]

export default function Services() {
  return (
    <section className="sec services" id="services" aria-labelledby="svc-title">
      <div className="wrap">
        <div className="sec-head center">
          <p className="eyebrow">What we do</p>
          <h2 id="svc-title">More than just a rental</h2>
        </div>
        <div className="svc-grid">
          {SERVICES.map((s) => (
            <a key={s.title} className="svc" href={waLink(serviceMessage(s.title))} target="_blank" rel="noreferrer">
              <span className="svc-icon"><Icon name={s.icon} size={26} /></span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <span className="svc-more">Ask on WhatsApp <Icon name="arrow" size={16} /></span>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
