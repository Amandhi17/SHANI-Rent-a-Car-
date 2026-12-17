import { useCallback, useEffect, useState } from 'react'
import { useVehicles } from './useVehicles.js'
import Header from './components/Header.jsx'
import Hero from './components/Hero.jsx'
import BookingForm, { BookingModal } from './components/BookingForm.jsx'
import { OPEN_BOOKING } from './booking.js'
import Highlights from './components/Highlights.jsx'
import Fleet from './components/Fleet.jsx'
import Services from './components/Services.jsx'
import Tours from './components/Tours.jsx'
import Steps from './components/Steps.jsx'
import Faq from './components/Faq.jsx'
import CtaBand from './components/CtaBand.jsx'
import Footer from './components/Footer.jsx'
import WhatsAppFloat from './components/WhatsAppFloat.jsx'

export default function App() {
  const { vehicles, loading, failed, retry } = useVehicles()
  // Every "Book" button opens the booking form as a pop-up (with the vehicle chosen when there is one)
  const [modal, setModal] = useState(null)
  useEffect(() => {
    const onOpen = (e) => setModal({ vehicle: e.detail?.vehicle || '' })
    window.addEventListener(OPEN_BOOKING, onOpen)
    return () => window.removeEventListener(OPEN_BOOKING, onOpen)
  }, [])
  const closeModal = useCallback(() => setModal(null), [])

  return (
    <>
      <Header />
      <main>
        <Hero />
        <BookingForm vehicles={vehicles} />
        <Highlights />
        <Fleet vehicles={vehicles} loading={loading} failed={failed} onRetry={retry} />
        <Services />
        <Tours />
        <Steps />
        <Faq />
        <CtaBand />
      </main>
      <Footer />
      <WhatsAppFloat />
      {modal && <BookingModal vehicles={vehicles} vehicle={modal.vehicle} onClose={closeModal} />}
    </>
  )
}
