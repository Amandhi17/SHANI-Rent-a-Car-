# Shani Rent A Car And Tours — Website (React + Vite) with Admin panel

## Run it

```bash
npm install
npm run dev      # open the link it prints (usually http://localhost:5173)
npm run build    # production files go to /dist (upload these to hosting)
```

## Things to change before going live

| What | Where |
|---|---|
| WhatsApp number, phone, email, address, social links | `src/config.js` |
| Vehicles, prices and photos | the **Admin panel** at `/admin` (see below). `src/data/vehicles.js` is only used when the admin backend is not connected |
| Tour destinations | `src/data/tours.js` |
| FAQ answers (deposit, documents, etc.) | `src/components/Faq.jsx` |
| Logo | `public/logo.webp` |
| Hero photo | `public/hero.webp` (keep the same name, or change it in `src/components/Hero.jsx`) |
| Brand colours | top of `src/index.css` |

**WhatsApp number format:** digits only, with the country code and without the first 0.
Example: `077 123 4567` → `94771234567`.

## How WhatsApp booking works

- The booking form builds a message with the customer's details and opens
  `https://wa.me/<number>?text=...`, so the customer only has to press Send.
- Every vehicle card, service card and tour card has its own pre-written message.
- The green floating button (bottom right) is always visible.

## Structure

```
src/
  config.js            business details
  whatsapp.js          WhatsApp link + message builders
  data/vehicles.js     fleet list
  data/tours.js        destinations
  components/          Header, Hero, BookingForm, Fleet, Services, Tours, Steps, Faq, CtaBand, Footer…
  index.css            all styles
public/
  logo.webp, favicon.png, vehicles/*.svg
```

---

## Admin panel setup (MongoDB + Cloudinary)

The admin panel lets the owner add, edit and delete vehicles, upload photos, change prices
and mark vehicles as booked. It needs the backend in the `server` folder.

```
shani-rent-a-car-website/
├─ src/            website + admin panel (React)
├─ server/         backend API (Express + MongoDB + Cloudinary)
```

### 1. Create a MongoDB Atlas database (free tier)
1. Sign up at https://www.mongodb.com/cloud/atlas and create a free cluster.
2. **Database Access** → add a database user (username + password).
3. **Network Access** → add your IP address (for online hosting you may need `0.0.0.0/0`).
4. **Connect → Drivers** → copy the connection string. Put `shani-rent-a-car` as the database name, e.g.
   `mongodb+srv://user:pass@cluster0.xxxx.mongodb.net/shani-rent-a-car?retryWrites=true&w=majority`

### 2. Create a Cloudinary account (for vehicle photos)
1. Sign up at https://cloudinary.com
2. Dashboard → copy **Cloud name**, **API key** and **API secret**.

### 3. Start the backend
```bash
cd server
npm install
copy .env.example .env        # Windows (use "cp" on Mac/Linux)
```
Open `server/.env` and fill in `MONGODB_URI`, the three `CLOUDINARY_...` values and `JWT_SECRET`.
Create a JWT secret with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Then:
```bash
npm run create-admin -- your@email.com "YourStrongPassword"   # creates the admin login (run again to change the password)
npm run seed                                                  # optional: adds the 7 starter vehicles
npm run dev                                                   # API runs on http://localhost:5000
```

### 4. Connect the website
In the **main** folder (not server), create a `.env` file:
```
VITE_API_URL=http://localhost:5000
```
Restart `npm run dev`, then open **http://localhost:5173/admin** and log in.

Keep both terminals running: one for `server` (`npm run dev`) and one for the website (`npm run dev`).

### Using the admin panel
- **Dashboard** – vehicles, active bookings, customers and revenue at a glance, a trend chart and recent bookings.
- **Vehicles** – add/edit vehicles, photos and prices; switch a vehicle to *Booked* while it is out.
- **Bookings** – add a booking after the customer confirms on WhatsApp; change status Confirmed → In Progress → Completed.
- **Customers** – created automatically from bookings, with WhatsApp / Call buttons.
- **Reports** – revenue over time, most booked vehicles, bookings by status.
- **Settings** – change the admin password and a short how-to guide.

### 5. Going live
- **Backend** → host the `server` folder on Render / Railway. Add the same variables from `server/.env`
  in the host's settings, and set `CLIENT_URL` to your website address (e.g. `https://shanirentacar.lk`).
- **Website** → host on Vercel / Netlify with the environment variable `VITE_API_URL` = your backend address.
  `vercel.json` and `public/_redirects` are included so `/admin` works after hosting.

### Security notes
- Never share or upload the `.env` files (they are in `.gitignore`).
- Use a strong admin password. Login attempts are limited to 10 per 15 minutes.
- Photos must be JPG, PNG or WEBP and under 5 MB.

### API overview
| Method | Path | Who |
|---|---|---|
| GET | `/api/vehicles` | public |
| POST | `/api/auth/login` | admin login |
| POST | `/api/vehicles` | admin (form-data, optional `image`) |
| PUT | `/api/vehicles/:id` | admin (form-data, optional `image`, `removeImage=true`) |
| DELETE | `/api/vehicles/:id` | admin |
| GET / POST | `/api/bookings` | admin |
| PUT / DELETE | `/api/bookings/:id` | admin |
| GET | `/api/admin/stats?days=30` | admin (dashboard + reports) |
| GET | `/api/admin/customers` | admin |
| PUT | `/api/auth/password` | admin |

## Adding a vehicle from a photo folder (optional)

Usually you add vehicles in the admin panel (Vehicles → Add vehicle). When a customer sends many
photos at once you can also put them in a folder under `server/vehicle-photos/` with a `vehicle.json`
file (see `server/vehicle-photos/KX-6842/` for an example) and run, inside `server`:

```bash
npm run add-vehicle -- vehicle-photos/KX-6842
```

Photos are added in file-name order (`01-…` is the cover). The number plate (`regNo`) is only shown in
the admin panel. If a vehicle with that number plate already exists, nothing is changed.
