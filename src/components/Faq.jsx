import { FAQS } from '../data/faq.js'

export default function Faq() {
  return (
    <section className="sec faq" id="faq" aria-labelledby="faq-title">
      <div className="wrap faq-in">
        <div className="faq-intro">
          <p className="faq-eyebrow">FAQ</p>
          <h2 id="faq-title">Good to know</h2>
          <span className="faq-rule" aria-hidden="true" />
          <p className="faq-lead">Find answers to common questions about our vehicle rentals and services.</p>
        </div>
        <div className="faq-list">
          {FAQS.map((f) => (
            <details key={f.q}>
              <summary>
                <span>{f.q}</span>
                <span className="faq-toggle" aria-hidden="true" />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
