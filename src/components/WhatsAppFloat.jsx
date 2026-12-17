import Icon from './Icon.jsx'
import { openBooking } from '../booking.js'

export default function WhatsAppFloat() {
  return (
    <button type="button" className="wa-float" onClick={() => openBooking()} aria-haspopup="dialog"
      aria-label="Chat with us on WhatsApp">
      <Icon name="whatsapp" size={30} />
      <span className="wa-float-label">Book on WhatsApp</span>
    </button>
  )
}
