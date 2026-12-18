// PDF reports for the admin panel (Bookings, Vehicles, Customers, Reports).
// This file is only downloaded when the admin clicks "Download PDF", so it doesn't slow the panel down.
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { BUSINESS } from '../config.js'

// ── Brand colours (same greens as the admin panel) ──────────────────────────
const C = {
  green: [21, 92, 48],
  green2: [21, 122, 62],
  dark: [16, 48, 30],
  ink: [27, 38, 32],
  muted: [104, 112, 104],
  line: [228, 223, 212],
  soft: [248, 246, 241],
  mint: [233, 244, 236],
  white: [255, 255, 255],
}
const PILL = {
  Pending: { bg: [254, 243, 214], fg: [150, 96, 8] },
  Confirmed: { bg: [224, 242, 230], fg: [21, 110, 55] },
  'In Progress': { bg: [222, 235, 252], fg: [30, 88, 170] },
  Completed: { bg: [236, 237, 240], fg: [78, 84, 94] },
  Cancelled: { bg: [253, 228, 226], fg: [180, 35, 24] },
  Available: { bg: [224, 242, 230], fg: [21, 110, 55] },
  'On rent': { bg: [222, 235, 252], fg: [30, 88, 170] },
  Overdue: { bg: [253, 228, 226], fg: [180, 35, 24] },
  Hidden: { bg: [236, 237, 240], fg: [78, 84, 94] },
}
const M = 14 // page margin (mm)

// ── Small helpers ───────────────────────────────────────────────────────────
// The built-in PDF font only knows Western characters, so tidy fancy punctuation
const clean = (v) => String(v ?? '')
  .replace(/[‘’‚′]/g, "'").replace(/[“”„″]/g, '"').replace(/…/g, '...').replace(/[\u200B-\u200D\uFEFF]/g, '')
  .replace(/[^\n\x20-\x7E\u00A0-\u00FF–—•€]/g, '')
const money = (n) => `LKR ${Math.round(n || 0).toLocaleString('en-US')}`
const shortMoney = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(Math.round(n)))
const day = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—')
const dayShort = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' })
const time = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' })
const nights = (a, b) => Math.max(1, Math.round((new Date(b) - new Date(a)) / 86400000))
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const now = () => new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Colombo' })
const fileDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date())

let logoData = null
async function loadLogo() {
  if (logoData) return logoData
  try {
    const blob = await (await fetch('/pdf-logo.jpg')).blob()
    logoData = await new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(blob) })
  } catch { logoData = '' }
  return logoData
}

// ── Page furniture ──────────────────────────────────────────────────────────
async function newReport({ landscape = false, kicker, title, lines = [] }) {
  const doc = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4', compress: true })
  doc.setProperties({ title: `${title} — ${BUSINESS.name}`, subject: kicker, author: BUSINESS.name, creator: `${BUSINESS.name} admin panel` })
  const W = doc.internal.pageSize.getWidth()

  // Letterhead
  doc.setFillColor(...C.green); doc.rect(0, 0, W, 3, 'F')
  doc.setFillColor(...C.green2); doc.rect(0, 3, W, 0.8, 'F')
  const logo = await loadLogo()
  if (logo) doc.addImage(logo, 'JPEG', M, 8, 38, 19.1)
  else { doc.setFont('helvetica', 'bold').setFontSize(16).setTextColor(...C.green).text(BUSINESS.name, M, 20) }

  doc.setFont('helvetica', 'bold').setFontSize(11.5).setTextColor(...C.dark)
  doc.text(BUSINESS.name, W - M, 13, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(8.3).setTextColor(...C.muted)
  const contact = [`${BUSINESS.phoneDisplay}  •  ${BUSINESS.email}`, `Open 24 hours  •  ${clean(BUSINESS.hours?.days || 'Monday – Sunday')}`]
  if (BUSINESS.address && !/^your address/i.test(BUSINESS.address)) contact.push(BUSINESS.address)
  contact.forEach((l, i) => doc.text(clean(l), W - M, 18.2 + i * 4.2, { align: 'right' }))

  doc.setDrawColor(...C.line).setLineWidth(0.3).line(M, 31, W - M, 31)

  // Title block
  doc.setFont('helvetica', 'bold').setFontSize(7.8).setTextColor(...C.green2)
  doc.text(kicker.toUpperCase(), M, 39.5, { charSpace: 0.6 })
  doc.setFont('helvetica', 'bold').setFontSize(19).setTextColor(...C.dark)
  doc.text(clean(title), M, 47.5)
  // "Generated" box on the right
  doc.setFillColor(...C.soft).setDrawColor(...C.line).roundedRect(W - M - 58, 35.5, 58, 14, 2, 2, 'FD')
  doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(...C.muted).text('GENERATED ON', W - M - 54, 40.5, { charSpace: 0.4 })
  doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...C.ink).text(now(), W - M - 54, 45.7)

  let y = 53.5
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...C.muted)
  for (const l of lines.filter(Boolean)) { doc.text(clean(l), M, y); y += 4.6 }
  return { doc, W, y: y + 2 }
}

// Row of figure cards under the title
function cards(doc, W, y, items) {
  const gap = 4
  const w = (W - M * 2 - gap * (items.length - 1)) / items.length
  items.forEach((it, i) => {
    const x = M + i * (w + gap)
    doc.setFillColor(...C.soft).setDrawColor(...C.line).setLineWidth(0.25).roundedRect(x, y, w, 19, 2.2, 2.2, 'FD')
    doc.setFillColor(...(it.color || C.green2)).roundedRect(x, y + 3.5, 1.3, 12, 0.6, 0.6, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(it.small ? 11.5 : 14.5).setTextColor(...C.dark)
    doc.text(clean(String(it.value)), x + 5, y + 9.2, { maxWidth: w - 7 })
    doc.setFont('helvetica', 'normal').setFontSize(7.6).setTextColor(...C.muted)
    doc.text(clean(it.label), x + 5, y + 14.6, { maxWidth: w - 7 })
    if (it.note) {
      const up = !String(it.note).startsWith('-')
      doc.setFont('helvetica', 'bold').setFontSize(7.4).setTextColor(...(up ? C.green2 : [180, 35, 24]))
      doc.text(it.note, x + w - 3, y + 5.6, { align: 'right' })
    }
  })
  return y + 19 + 7
}

function section(doc, y, text) {
  doc.setFont('helvetica', 'bold').setFontSize(10.5).setTextColor(...C.dark).text(text, M, y)
  doc.setFillColor(...C.green2).rect(M, y + 1.8, 10, 0.7, 'F')
  return y + 6
}

// Running header on pages 2+ and a footer with page numbers on every page
function finish(doc, reportName, fileName) {
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    if (p > 1) {
      doc.setFillColor(...C.green).rect(0, 0, W, 2.2, 'F')
      doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...C.dark).text(BUSINESS.name, M, 10)
      doc.setFont('helvetica', 'normal').setTextColor(...C.muted).text(reportName, W - M, 10, { align: 'right' })
      doc.setDrawColor(...C.line).setLineWidth(0.25).line(M, 13, W - M, 13)
    }
    doc.setDrawColor(...C.line).setLineWidth(0.25).line(M, H - 12, W - M, H - 12)
    doc.setFont('helvetica', 'normal').setFontSize(7.3).setTextColor(...C.muted)
    doc.text(`${BUSINESS.name}  •  ${BUSINESS.phoneDisplay}  •  Confidential – for internal use`, M, H - 7.5)
    doc.text(`Page ${p} of ${pages}`, W - M, H - 7.5, { align: 'right' })
  }
  doc.save(`${fileName}-${fileDay()}.pdf`)
}

// Shared table look. Cells can be { stack: [main, sub] } (bold line + grey line) or { pill: 'Confirmed' }.
function table(doc, opts) {
  const lh = (pt) => (pt * 1.15 * 25.4) / 72
  autoTable(doc, {
    theme: 'plain',
    margin: { left: M, right: M, top: 18, bottom: 17 },
    styles: { font: 'helvetica', fontSize: 8.4, textColor: C.ink, cellPadding: { top: 2.3, bottom: 2.3, left: 2.6, right: 2.6 }, valign: 'middle', overflow: 'linebreak' },
    headStyles: { fillColor: C.green, textColor: C.white, fontStyle: 'bold', fontSize: 7.8, cellPadding: { top: 3.2, bottom: 3.2, left: 2.6, right: 2.6 } },
    footStyles: { fillColor: C.mint, textColor: C.dark, fontStyle: 'bold', fontSize: 8.6 },
    alternateRowStyles: { fillColor: [251, 250, 247] },
    ...opts,
    body: opts.body.map((row) => row.map((c) => {
      if (c && typeof c === 'object' && c.stack) return { content: clean(c.stack.filter(Boolean).join('\n')), stack: c.stack.map(clean), styles: c.styles }
      if (c && typeof c === 'object' && c.pill) return { content: clean(c.pill), pill: c.pill, styles: { fontStyle: 'bold', fontSize: 7.4, ...(c.styles || {}) } }
      if (c && typeof c === 'object') return { ...c, content: clean(c.content) }
      return clean(c)
    })),
    willDrawCell: (d) => {
      if (d.section === 'body' && (d.cell.raw?.stack || d.cell.raw?.pill)) d.cell.text = []
      opts.willDrawCell?.(d)
    },
    didDrawCell: (d) => {
      const raw = d.cell.raw
      if (d.section !== 'body' || !raw) return
      const x = d.cell.x + d.cell.padding('left')
      const w = d.cell.width - d.cell.padding('left') - d.cell.padding('right')
      if (raw.stack) {
        const [main, ...subs] = raw.stack.filter(Boolean)
        doc.setFont('helvetica', 'bold').setFontSize(8.4)
        const mainLines = doc.splitTextToSize(main || '', w)
        doc.setFont('helvetica', 'normal').setFontSize(7.5)
        const subLines = subs.flatMap((s) => doc.splitTextToSize(s, w))
        const h = mainLines.length * lh(8.4) + subLines.length * lh(7.5)
        let ty = d.cell.y + (d.cell.height - h) / 2
        doc.setFont('helvetica', 'bold').setFontSize(8.4).setTextColor(...C.ink)
        mainLines.forEach((l) => { doc.text(l, x, ty, { baseline: 'top' }); ty += lh(8.4) })
        doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...C.muted)
        subLines.forEach((l) => { doc.text(l, x, ty, { baseline: 'top' }); ty += lh(7.5) })
      }
      if (raw.pill) {
        const p = PILL[raw.pill] || PILL.Completed
        doc.setFont('helvetica', 'bold').setFontSize(7.2)
        const tw = doc.getTextWidth(raw.pill) + 5
        const ph = 5.2
        const py = d.cell.y + (d.cell.height - ph) / 2
        doc.setFillColor(...p.bg).roundedRect(x, py, tw, ph, 2.6, 2.6, 'F')
        doc.setTextColor(...p.fg).text(raw.pill, x + 2.5, py + ph / 2, { baseline: 'middle' })
      }
    },
  })
  return doc.lastAutoTable.finalY
}

const filterLine = (parts) => parts.filter(Boolean).join('   •   ')

// ── 1. Bookings ─────────────────────────────────────────────────────────────
export async function bookingsPdf({ rows, status = 'All', query = '' }) {
  const live = rows.filter((b) => b.status !== 'Cancelled')
  const value = live.reduce((t, b) => t + (b.amount || 0), 0)
  const n = (s) => rows.filter((b) => (Array.isArray(s) ? s.includes(b.status) : b.status === s)).length
  const { doc, W, y: y0 } = await newReport({
    landscape: true,
    kicker: 'Bookings report',
    title: 'Bookings',
    lines: [filterLine([`Status: ${status === 'All' ? 'All statuses' : status}`, query.trim() && `Search: "${query.trim()}"`, plural(rows.length, 'booking')])],
  })
  let y = cards(doc, W, y0, [
    { label: 'Bookings in this report', value: rows.length },
    { label: 'Waiting for confirmation', value: n('Pending'), color: [214, 150, 20] },
    { label: 'Confirmed / on rent', value: n(['Confirmed', 'In Progress']), color: [30, 88, 170] },
    { label: 'Completed', value: n('Completed'), color: [110, 116, 126] },
    { label: 'Total value (excl. cancelled)', value: money(value), small: true },
  ])
  y = table(doc, {
    startY: y,
    head: [['Booking', 'Customer', 'Vehicle', 'Rental period', 'Pick-up place', 'Amount', 'Status']],
    body: rows.map((b) => [
      { stack: [`#${b.bookingNo}`, b.source === 'website' ? 'From website' : 'Added by admin'] },
      { stack: [b.customerName, b.phone || 'No phone'] },
      { stack: [b.vehicleName || '—', b.withDriver ? 'With driver' : 'Self drive'] },
      { stack: [`${day(b.startDate)} – ${day(b.endDate)}`, `${plural(nights(b.startDate, b.endDate), 'day')}${b.pickupAt ? ` • ${time(b.pickupAt)} pick-up` : ''}`] },
      { stack: [b.pickupPlace || '—', b.returnPlace && b.returnPlace !== b.pickupPlace ? `Return: ${b.returnPlace}` : ''] },
      { content: b.amount ? money(b.amount) : '—', styles: { halign: 'right', fontStyle: 'bold' } },
      { pill: b.status },
    ]),
    foot: rows.length ? [[{ content: `Total value of ${plural(live.length, 'booking')} (cancelled not included)`, colSpan: 5 }, { content: money(value), styles: { halign: 'right' } }, '']] : undefined,
    showFoot: 'lastPage',
    columnStyles: { 0: { cellWidth: 30 }, 1: { cellWidth: 50 }, 2: { cellWidth: 50 }, 3: { cellWidth: 52 }, 5: { cellWidth: 28, halign: 'right' }, 6: { cellWidth: 25 } },
  })
  if (!rows.length) empty(doc, y, 'No bookings match this filter.')
  finish(doc, 'Bookings report', 'Shani-Bookings-Report')
}

// ── 2. Vehicles ─────────────────────────────────────────────────────────────
export async function vehiclesPdf({ vehicles, query = '' }) {
  const stateOf = (v) => (v.onRent ? (v.onRent.overdue ? 'Overdue' : 'On rent') : v.available ? 'Available' : 'Hidden')
  const count = (s) => vehicles.filter((v) => stateOf(v) === s).length
  const { doc, W, y: y0 } = await newReport({
    kicker: 'Fleet report',
    title: 'Vehicles',
    lines: [filterLine([query.trim() && `Search: "${query.trim()}"`, plural(vehicles.length, 'vehicle'), 'Status as shown on the website right now'])],
  })
  let y = cards(doc, W, y0, [
    { label: 'Vehicles in fleet', value: vehicles.length },
    { label: 'Available to book', value: count('Available') },
    { label: 'On rent now', value: count('On rent') + count('Overdue'), color: [30, 88, 170] },
    { label: 'Hidden (repairs etc.)', value: count('Hidden'), color: [110, 116, 126] },
  ])
  y = table(doc, {
    startY: y,
    head: [['#', 'Vehicle', 'Number plate', 'Daily rate', 'Status', 'Next / current booking']],
    body: vehicles.map((v, i) => {
      const next = v.onRent ? [v.onRent.overdue ? 'Not returned yet' : `On rent until ${day(v.onRent.until)}`, `Booking #${v.onRent.bookingNo}`]
        : v.bookedDates?.length ? [`${dayShort(v.bookedDates[0].from)} – ${day(v.bookedDates[0].to)}`, v.bookedDates.length > 1 ? `+${v.bookedDates.length - 1} more booked` : 'Next booking'] : ['No upcoming bookings', '']
      return [
        { content: String(i + 1), styles: { textColor: C.muted } },
        { stack: [v.name, [v.seats && `${v.seats} seats`, v.gear, v.fuel, v.ac && 'A/C'].filter(Boolean).join(' • ')] },
        { content: v.regNo || '—', styles: { fontStyle: 'bold' } },
        { content: v.price ? `${v.price}${/day/i.test(v.price) ? '' : ' / day'}` : '—' },
        { pill: stateOf(v) },
        { stack: next },
      ]
    }),
    columnStyles: { 0: { cellWidth: 8 }, 1: { cellWidth: 58 }, 2: { cellWidth: 24 }, 3: { cellWidth: 27 }, 4: { cellWidth: 23 } },
  })
  if (!vehicles.length) empty(doc, y, 'No vehicles to show.')
  finish(doc, 'Fleet report', 'Shani-Vehicles-Report')
}

// ── 3. Customers ────────────────────────────────────────────────────────────
export async function customersPdf({ customers, query = '' }) {
  const bookings = customers.reduce((t, c) => t + (c.bookings || 0), 0)
  const spent = customers.reduce((t, c) => t + (c.spent || 0), 0)
  const { doc, W, y: y0 } = await newReport({
    kicker: 'Customer report',
    title: 'Customers',
    lines: [filterLine([query.trim() && `Search: "${query.trim()}"`, plural(customers.length, 'customer'), 'Newest booking first'])],
  })
  let y = cards(doc, W, y0, [
    { label: 'Customers', value: customers.length },
    { label: 'Repeat customers', value: customers.filter((c) => c.bookings > 1).length, color: [120, 80, 190] },
    { label: 'Bookings', value: bookings, color: [30, 88, 170] },
    { label: 'Total spent', value: money(spent), small: true },
  ])
  y = table(doc, {
    startY: y,
    head: [['#', 'Customer', 'Bookings', 'Total spent', 'Last booking', 'Vehicles rented']],
    body: customers.map((c, i) => [
      { content: String(i + 1), styles: { textColor: C.muted } },
      { stack: [c.name, c.phone || 'No phone'] },
      { content: String(c.bookings || 0), styles: { halign: 'center' } },
      { content: money(c.spent), styles: { halign: 'right', fontStyle: 'bold' } },
      day(c.lastDate),
      { content: (c.vehicles || []).join(', ') || '—', styles: { fontSize: 7.6, textColor: [70, 78, 72] } },
    ]),
    foot: customers.length ? [[{ content: 'Total', colSpan: 2 }, { content: String(bookings), styles: { halign: 'center' } }, { content: money(spent), styles: { halign: 'right' } }, '', '']] : undefined,
    showFoot: 'lastPage',
    columnStyles: { 0: { cellWidth: 8 }, 1: { cellWidth: 44 }, 2: { cellWidth: 20, halign: 'center' }, 3: { cellWidth: 28, halign: 'right' }, 4: { cellWidth: 23 } },
  })
  if (!customers.length) empty(doc, y, 'No customers to show.')
  finish(doc, 'Customer report', 'Shani-Customers-Report')
}

// ── 4. Business report (Reports page) ───────────────────────────────────────
export async function businessPdf({ stats: s, periodLabel, trend }) {
  const t = s.totals
  const avg = t.bookings ? Math.round(t.revenue / t.bookings) : 0
  const chg = (v) => (v === null || v === undefined ? '' : `${v >= 0 ? '+' : ''}${v}%`)
  const { doc, W, y: y0 } = await newReport({
    kicker: 'Business report',
    title: `Business summary — ${periodLabel}`,
    lines: [
      'Counts bookings by their pick-up date. Pending and cancelled bookings are not included in revenue.',
      'Percentages compare with the previous period of the same length.',
    ],
  })
  let y = cards(doc, W, y0, [
    { label: 'Bookings', value: t.bookings, note: chg(t.bookingsChange) },
    { label: 'Revenue', value: money(t.revenue), small: true, note: chg(t.revenueChange), color: [214, 150, 20] },
    { label: 'Average per booking', value: money(avg), small: true, color: [120, 80, 190] },
    { label: 'Cancelled', value: t.cancelled, color: [180, 35, 24] },
  ])

  // Revenue chart
  y = section(doc, y + 1, 'Revenue over time')
  y = chart(doc, W, y + 2, trend) + 8

  // Two tables side by side
  const half = (W - M * 2 - 8) / 2
  section(doc, y, 'Most booked vehicles')
  doc.setFont('helvetica', 'bold').setFontSize(10.5).setTextColor(...C.dark).text('Bookings by status', M + half + 8, y)
  doc.setFillColor(...C.green2).rect(M + half + 8, y + 1.8, 10, 0.7, 'F')
  const start = y + 5
  const allStatus = s.byStatus.reduce((a, x) => a + x.count, 0)
  const yA = table(doc, {
    startY: start,
    margin: { left: M, right: W - M - half, top: 18, bottom: 17 },
    head: [['Vehicle', 'Bookings', 'Revenue']],
    body: s.topVehicles.length ? s.topVehicles.map((v) => [{ content: v.name, styles: { fontStyle: 'bold' } }, { content: String(v.bookings), styles: { halign: 'center' } }, { content: money(v.revenue), styles: { halign: 'right' } }])
      : [[{ content: 'No bookings in this period', colSpan: 3, styles: { textColor: C.muted, halign: 'center' } }]],
    columnStyles: { 1: { cellWidth: 18, halign: 'center' }, 2: { cellWidth: 30, halign: 'right' } },
  })
  const yB = table(doc, {
    startY: start,
    margin: { left: M + half + 8, right: M, top: 18, bottom: 17 },
    head: [['Status', 'Bookings', 'Share']],
    body: s.byStatus.map((x) => [{ pill: x.status }, { content: String(x.count), styles: { halign: 'center' } }, { content: allStatus ? `${Math.round((x.count / allStatus) * 100)}%` : '—', styles: { halign: 'right' } }]),
    columnStyles: { 1: { cellWidth: 20, halign: 'center' }, 2: { cellWidth: 20, halign: 'right' } },
  })
  y = Math.max(yA, yB) + 9

  // Snapshot of today
  if (y > doc.internal.pageSize.getHeight() - 50) { doc.addPage(); y = 22 }
  y = section(doc, y, 'Right now')
  cards(doc, W, y + 1, [
    { label: 'Vehicles in fleet', value: t.vehicles },
    { label: 'Available to book', value: t.availableVehicles },
    { label: 'Active bookings', value: t.activeBookings, color: [30, 88, 170] },
    { label: 'Waiting for confirmation', value: t.pending, color: [214, 150, 20] },
    { label: 'Customers', value: t.customers, color: [120, 80, 190] },
  ])
  finish(doc, 'Business report', 'Shani-Business-Report')
}

function chart(doc, W, y, data) {
  const x0 = M + 14
  const w = W - M - x0
  const h = 52
  const max = Math.max(1, ...data.map((d) => d.value))
  const top = niceMax(max)
  doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(...C.muted)
  for (let i = 0; i <= 4; i++) {
    const gy = y + h - (h * i) / 4
    doc.setDrawColor(...C.line).setLineWidth(i === 0 ? 0.35 : 0.15)
    doc.line(x0, gy, x0 + w, gy)
    doc.text(shortMoney((top * i) / 4), x0 - 2, gy, { align: 'right', baseline: 'middle' })
  }
  const slot = w / Math.max(1, data.length)
  const bw = Math.min(14, slot * 0.62)
  const every = Math.ceil(data.length / 12)
  data.forEach((d, i) => {
    const bh = (d.value / top) * h
    const bx = x0 + i * slot + (slot - bw) / 2
    if (bh > 0) {
      doc.setFillColor(...(d.value === max ? C.green : [120, 178, 140]))
      doc.roundedRect(bx, y + h - bh, bw, bh, Math.min(1, bw / 3), Math.min(1, bw / 3), 'F')
      if (data.length <= 14) {
        doc.setFont('helvetica', 'bold').setFontSize(6.5).setTextColor(...C.dark)
        doc.text(shortMoney(d.value), bx + bw / 2, y + h - bh - 1.4, { align: 'center' })
      }
    }
    if (i % every === 0) {
      doc.setFont('helvetica', 'normal').setFontSize(6.8).setTextColor(...C.muted)
      doc.text(clean(d.label), bx + bw / 2, y + h + 4.2, { align: 'center' })
    }
  })
  if (!data.some((d) => d.value)) {
    doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...C.muted).text('No revenue in this period', x0 + w / 2, y + h / 2, { align: 'center' })
  }
  return y + h + 6
}
const niceMax = (v) => { const p = 10 ** Math.floor(Math.log10(v)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p }

function empty(doc, y, text) {
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...C.muted).text(text, doc.internal.pageSize.getWidth() / 2, y + 12, { align: 'center' })
}
