import { useEffect, useMemo, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { api } from '../../api.js'
import { Empty, PageHead, PdfButton, Tip, fmtFull, money, waUrl } from '../ui.jsx'

const TONES = ['green', 'blue', 'purple', 'amber', 'mint']

export default function CustomersPage({ token, go, onError }) {
  const [list, setList] = useState(null)
  const [query, setQuery] = useState('')

  useEffect(() => { api.customers(token).then(setList).catch(onError) }, [token, onError])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (list || []).filter((c) => !q || c.name.toLowerCase().includes(q) || String(c.phone).includes(q))
  }, [list, query])

  const PER_PAGE = 15
  const [page, setPage] = useState(1)
  useEffect(() => { setPage(1) }, [query])
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE))
  const cur = Math.min(page, pages)
  const pageRows = shown.slice((cur - 1) * PER_PAGE, cur * PER_PAGE)

  return (
    <div>
      <PageHead kicker="People who rent with you" title="Customers" subtitle="Everyone who has booked with you.">
        <PdfButton disabled={!list} make={(pdf) => pdf.customersPdf({ customers: shown, query })} />
      </PageHead>
      <Tip>Customers are added automatically from your bookings — you don’t need to enter them separately.</Tip>

      <div className="adm-toolbar">
        <label className="adm-search">
          <Icon name="search" size={17} />
          <input type="search" placeholder="Search by name or phone…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search customers" />
        </label>
        {list && <span className="adm-muted">{list.length} {list.length === 1 ? 'customer' : 'customers'}</span>}
      </div>

      {!list ? <div className="skel" style={{ height: 300 }} /> : shown.length === 0 ? (
        <Empty icon="users" title={list.length === 0 ? 'No customers yet' : 'No customers match'}
          text={list.length === 0 ? 'Your customers will appear here after you add bookings.' : 'Try another name or number.'}
          action={list.length === 0 && <button className="adm-btn adm-btn-primary" onClick={() => go('bookings', 'add')}><Icon name="plus" size={18} /> Add a booking</button>} />
      ) : (
        <div className="card no-pad">
          <div className="tbl-wrap">
            <table className="tbl tbl-big tbl-cust">
              <thead>
                <tr><th>Customer</th><th>Phone</th><th className="num">Bookings</th><th className="num">Total spent</th><th>Last booking</th><th>Vehicles rented</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {pageRows.map((c) => (
                  <tr key={(c.phone || '') + c.name}>
                    <td data-l="Customer">
                      <span className="cust-cell">
                        <span className={`avatar tone-${TONES[(c.name.charCodeAt(0) || 0) % TONES.length]}`}>{c.name.trim()[0]?.toUpperCase()}</span>
                        <strong>{c.name}</strong>
                      </span>
                    </td>
                    <td data-l="Phone" className="nowrap">{c.phone || <span className="adm-muted">No phone</span>}</td>
                    <td data-l="Bookings" className="num"><span className="cust-count">{c.bookings}</span></td>
                    <td data-l="Total spent" className="num nowrap"><strong>{money(c.spent)}</strong></td>
                    <td data-l="Last booking" className="nowrap">{fmtFull(c.lastDate)}</td>
                    <td data-l="Vehicles rented" className="cust-veh">{c.vehicles.length ? c.vehicles.join(', ') : '—'}</td>
                    <td className="act-cell">
                      {c.phone && (
                        <div className="row-actions">
                          <a className="adm-icon is-wa" href={waUrl(c.phone, `Hello ${c.name}, this is Shani Rent A Car And Tours.`)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${c.name}`} title="WhatsApp"><Icon name="whatsapp" size={18} /></a>
                          <a className="adm-icon" href={`tel:${c.phone}`} aria-label={`Call ${c.name}`} title="Call"><Icon name="phone" size={17} /></a>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="pager">
              <span className="pager-info">Showing {(cur - 1) * PER_PAGE + 1}–{Math.min(cur * PER_PAGE, shown.length)} of {shown.length} customers</span>
              <div className="pager-btns">
                <button type="button" onClick={() => setPage(cur - 1)} disabled={cur <= 1} aria-label="Previous page"><Icon name="left" size={16} /></button>
                {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                  <button type="button" key={n} className={n === cur ? 'on' : ''} onClick={() => setPage(n)} aria-current={n === cur ? 'page' : undefined}>{n}</button>
                ))}
                <button type="button" onClick={() => setPage(cur + 1)} disabled={cur >= pages} aria-label="Next page"><Icon name="right" size={16} /></button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
