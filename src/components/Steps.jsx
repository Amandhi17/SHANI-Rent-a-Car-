import Icon from './Icon.jsx'

const STEPS = [
  { icon: 'users', title: 'Choose your vehicle', text: 'Browse the fleet and pick a car, SUV or van — with or without a driver.' },
  { icon: 'whatsapp', title: 'Send it on WhatsApp', text: 'Our form fills in the details for you. We reply with availability and the rate.' },
  { icon: 'key', title: 'Pick up & drive', text: 'Collect your vehicle or get it delivered, and start exploring.' },
]

export default function Steps() {
  return (
    <section className="sec steps" id="how" aria-labelledby="how-title">
      <div className="wrap">
        <div className="sec-head center">
          <p className="eyebrow">How it works</p>
          <h2 id="how-title">Booked in three easy steps</h2>
        </div>
        <ol className="step-row">
          {STEPS.map((s, i) => (
            <li className="step" key={s.title}>
              <span className="step-num">{i + 1}</span>
              <span className="step-icon"><Icon name={s.icon} size={28} /></span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
