import mongoose from 'mongoose'

export const STATUSES = ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled']
// A vehicle is taken (not shown as free on the website) while it has one of these bookings
export const ACTIVE = ['Confirmed', 'In Progress']

const bookingSchema = new mongoose.Schema(
  {
    number: { type: Number, required: true, unique: true }, // shown as BK-1001
    customerName: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    vehicleName: { type: String, trim: true, maxlength: 80, default: '' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    amount: { type: Number, min: 0, default: 0 }, // total in LKR
    withDriver: { type: Boolean, default: false },
    status: { type: String, enum: STATUSES, default: 'Pending' },
    returnedAt: { type: Date, default: null }, // set by “Mark returned”
    // Requests sent from the website's booking form
    source: { type: String, enum: ['admin', 'website'], default: 'admin' },
    pickupAt: { type: Date, default: null }, // exact pick-up date & time the customer asked for
    returnAt: { type: Date, default: null },
    pickupPlace: { type: String, trim: true, maxlength: 120, default: '' },
    returnPlace: { type: String, trim: true, maxlength: 120, default: '' },
    notes: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
)

bookingSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString()
    ret.bookingNo = `BK-${ret.number}`
    delete ret._id
    delete ret.__v
    return ret
  },
})

export default mongoose.model('Booking', bookingSchema)
