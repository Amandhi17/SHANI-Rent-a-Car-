import multer from 'multer'

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp']

// Keeps photos in memory (max 5 MB each, up to 10) so they can be streamed straight to Cloudinary.
// Accepts "images" (gallery) and the older single "image" field.
export const uploadPhotos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) cb(null, true)
    else cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Only JPG, PNG or WEBP photos are allowed.'))
  },
}).fields([{ name: 'images', maxCount: 10 }, { name: 'image', maxCount: 1 }])

/** All uploaded files, in the order they were sent */
export const uploadedFiles = (req) => [...(req.files?.images || []), ...(req.files?.image || [])]
