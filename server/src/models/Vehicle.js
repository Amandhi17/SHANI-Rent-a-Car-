import mongoose from 'mongoose'

export const CATEGORIES = ['Economy', 'Sedan', 'SUV', 'Van', 'Luxury']
export const GEARS = ['Auto', 'Manual']
export const FUELS = ['Petrol', 'Diesel', 'Hybrid', 'Electric']
export const MAX_IMAGES = 10

const vehicleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    // No longer shown anywhere; kept optional so older vehicles still load
    category: { type: String, enum: [...CATEGORIES, ''], default: '' },
    seats: { type: Number, required: true, min: 1, max: 60 },
    gear: { type: String, enum: GEARS, default: 'Auto' },
    fuel: { type: String, enum: FUELS, default: 'Petrol' },
    ac: { type: Boolean, default: true },
    // Free text so the owner can write "Rs. 9,500" or "From Rs. 8,000"
    price: { type: String, trim: true, maxlength: 40, default: '' },
    note: { type: String, trim: true, maxlength: 140, default: '' },
    available: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    // Number plate, e.g. KX-6842. Only shown in the admin panel, never on the public website.
    regNo: { type: String, trim: true, maxlength: 20, default: '' },
    // Gallery (max 10). The first photo is the cover shown on the website card.
    images: {
      type: [{ _id: false, url: { type: String, required: true }, publicId: { type: String, default: '' } }],
      default: [],
    },
    // Kept in step with images[0] so older code and saved data keep working
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
  },
  { timestamps: true }
)

vehicleSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString()
    // Vehicles saved before galleries existed only have `image`
    if (!ret.images?.length && ret.image?.url) ret.images = [ret.image]
    ret.image = ret.images?.[0] || { url: '', publicId: '' }
    delete ret._id
    delete ret.__v
    return ret
  },
})

export default mongoose.model('Vehicle', vehicleSchema)
