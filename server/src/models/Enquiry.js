import mongoose from 'mongoose'

export const ENQUIRY_STATUSES = ['New', 'Contacted', 'Booked', 'Closed']
// Where on the website the WhatsApp button was tapped
export const ENQUIRY_SOURCES = ['vehicle-card', 'vehicle-details', 'booking-form', 'header', 'floating', 'contact', 'hero', 'tour', 'service']

/** Saved every time a visitor taps a WhatsApp button on the website */
const enquirySchema = new mongoose.Schema(
  {
    source: { type: String, enum: ENQUIRY_SOURCES, required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    vehicleName: { type: String, trim: true, maxlength: 120, default: '' },
    topic: { type: String, trim: true, maxlength: 120, default: '' }, // tour or service name
    // Filled in only when the visitor used the booking form
    customerName: { type: String, trim: true, maxlength: 80, default: '' },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    pickupPlace: { type: String, trim: true, maxlength: 120, default: '' },
    returnPlace: { type: String, trim: true, maxlength: 120, default: '' },
    pickupAt: { type: Date, default: null },
    returnAt: { type: Date, default: null },
    withDriver: { type: Boolean, default: null },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    message: { type: String, maxlength: 2000, default: '' }, // the ready-made WhatsApp message
    // Admin side
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'New' },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  },
  { timestamps: true }
)

enquirySchema.index({ createdAt: -1 })
enquirySchema.index({ status: 1, createdAt: -1 })

enquirySchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString()
    delete ret._id
    return ret
  },
})

export default mongoose.model('Enquiry', enquirySchema)
