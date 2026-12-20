import { useMemo, useState } from 'react'
import './App.css'

/* ---------- constants ---------- */
const CHANNELS = ['Email', 'Phone Call', 'Online Chat']
const STATUSES = ['Created', 'Open', 'Responded', 'Solved', 'Other', 'Deleted']
const TYPES = ['Sales', 'Setup', 'Bug', 'Features']
const TYPE_COLORS = { Sales: '#00f5e0', Setup: '#157199', Bug: '#0a8cff', Features: '#0a3cff' }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul']
const DAYS = ['Mon', 'Tue', 'Wed', 'Thur', 'Fri', 'Sat']

const icons = {
  chart: 'M3 3v18h18M8 17v-5M13 17V8M18 17v-9',
  horn: 'm3 11 18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6',
  ticket: 'M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2zM13 5v2M13 17v2M13 11v2',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 7l-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
}
const Icon = ({ name, className = 'size-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d={icons[name]} />
  </svg>
)

/* ---------- sample data (seeded, so it is stable) ---------- */
function makeTickets() {
  let s = 7
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  const pick = (a) => a[Math.floor(r() * a.length)]
  return Array.from({ length: 140 }, (_, i) => {
    const status = pick(['Solved', 'Solved', 'Solved', 'Responded', 'Open', 'Open', 'Created', 'Other', 'Deleted'])
    const reply = 120 + Math.floor(r() * 2280)
    return {
      id: 1001 + i, status, reply,
      ch: pick(CHANNELS), type: pick(TYPES),
      month: pick([0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6]),
      day: pick([0, 0, 1, 2, 2, 2, 3, 4, 4, 4, 5, 5]),
      resolve: status === 'Solved' ? reply + 300 + Math.floor(r() * 2400) : null,
      returned: r() < 0.38,
    }
  })
}

/* ---------- helpers ---------- */
const avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0)
const smooth = (pts) =>
  pts.reduce((d, [x, y], i, a) => {
    if (!i) return `M${x},${y}`
    const cx = (a[i - 1][0] + x) / 2
    return `${d} C${cx},${a[i - 1][1]} ${cx},${y} ${x},${y}`
  }, '')

function useIdx(n, a = 0, b = 1) {
  const [i, set] = useState(null)
  return [i, {
    onMouseMove: (e) => {
      const r = e.currentTarget.getBoundingClientRect()
      const f = ((e.clientX - r.left) / r.width - a) / (b - a)
      set(Math.max(0, Math.min(n - 1, Math.round(f * (n - 1)))))
    },
    onMouseLeave: () => set(null),
  }]
}

const panel = 'rounded-3xl bg-[#161b33] p-6'
const heading = 'text-[15px] font-semibold text-white'
const field = 'rounded-xl bg-[#161b33] px-4 py-2.5 text-sm text-white outline-none ring-1 ring-white/10 focus:ring-fuchsia-400'

/* ---------- small components ---------- */
function Stat({ label, min, gradient }) {
  const h = Math.floor(min / 60), m = Math.round(min % 60)
  return (
    <div className={`relative overflow-hidden rounded-3xl p-6 text-white ${gradient}`}>
      <span className="absolute -right-8 -bottom-10 size-36 rounded-full bg-white/10" />
      <p className="text-lg">{label}</p>
      <p className="mt-4 text-5xl font-bold">
        {h}<span className="mx-2 text-lg font-medium text-white/80">h</span>
        {m}<span className="ml-2 text-lg font-medium text-white/80">min</span>
      </p>
    </div>
  )
}

function Mini({ icon, label, count, d, iconBg }) {
  return (
    <div className="flex flex-1 items-center gap-4 rounded-3xl bg-[#161b33] px-5 py-4">
      <span className={`grid size-12 place-items-center rounded-full text-white ${iconBg}`}><Icon name={icon} /></span>
      <span className="flex-1 text-white">{label}<span className="block text-xs text-white/50">{count} tickets</span></span>
      <span className={`rounded-lg px-3 py-1 text-sm ${d < 0 ? 'bg-fuchsia-400/20 text-fuchsia-200' : 'bg-teal-500/25 text-teal-200'}`}>
        {d > 0 ? '+' : ''}{d}%
      </span>
    </div>
  )
}

function NavItem({ label, active, count, onClick }) {
  return (
    <button onClick={onClick}
      className={`relative flex w-full cursor-pointer items-center justify-between py-3 pr-6 pl-8 text-left text-sm transition ${
        active
          ? "bg-violet-500/25 before:absolute before:top-0 before:left-0 before:h-full before:w-6 before:bg-fuchsia-400 before:content-[''] before:[clip-path:polygon(0_0,100%_50%,0_100%)]"
          : 'text-white/90 hover:bg-white/5'
      }`}>
      {label}
      {count !== undefined && <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs">{count}</span>}
    </button>
  )
}

const X0 = 50, X1 = 790, Y0 = 10, Y1 = 230

function LineChart({ data }) {
  const max = Math.max(10, Math.ceil(Math.max(...data.map((d) => d.created)) / 10) * 10)
  const px = (i) => X0 + (i * (X1 - X0)) / 6
  const py = (v) => Y1 - (v / max) * (Y1 - Y0)
  const peak = data.reduce((b, d, i) => (d.solved > data[b].solved ? i : b), 0)
  const [hv, on] = useIdx(7, X0 / 800, X1 / 800)
  const i = hv ?? peak
  const x = px(i), y = py(data[i].solved)
  const tx = Math.min(Math.max(x - 86, 4), 800 - 176)
  return (
    <svg viewBox="0 0 800 265" className="mt-4 w-full" {...on}>
      {Array.from({ length: 6 }, (_, k) => (max / 5) * k).map((v) => (
        <g key={v}>
          <line x1={X0} x2={X1} y1={py(v)} y2={py(v)} stroke="#2a3250" />
          <text x={X0 - 12} y={py(v) + 4} textAnchor="end" fill="#aab3cf" fontSize="11">{v}</text>
        </g>
      ))}
      {MONTHS.map((m, k) => (
        <g key={m}>
          <line x1={px(k)} x2={px(k)} y1={Y0} y2={Y1} stroke="#2a3250" />
          <text x={px(k)} y={Y1 + 22} textAnchor="middle" fill="#aab3cf" fontSize="11">{m}</text>
        </g>
      ))}
      <path d={smooth(data.map((d, k) => [px(k), py(d.created)]))} fill="none" stroke="#b05cf5" strokeWidth="2.5" strokeDasharray="2 5" strokeLinecap="round" />
      <path d={smooth(data.map((d, k) => [px(k), py(d.solved)]))} fill="none" stroke="#5db4f0" strokeWidth="2.5" />
      <line x1={x} x2={x} y1={Y0} y2={Y1} stroke="#5db4f0" strokeOpacity=".3" />
      <circle cx={x} cy={y} r="11" fill="#18e0e0" fillOpacity=".3" />
      <circle cx={x} cy={y} r="6" fill="#18e0e0" />
      <rect x={tx} y={Math.max(y - 54, 2)} width="172" height="28" rx="7" fill="#c85df2" />
      <text x={tx + 86} y={Math.max(y - 54, 2) + 18} textAnchor="middle" fill="#fff" fontSize="12">
        {MONTHS[i]}: {data[i].solved} solved / {data[i].created} new
      </text>
    </svg>
  )
}

function AreaChart({ data }) {
  const w = 400, h = 150
  const max = Math.max(1, ...data.map((d) => d.resolve), ...data.map((d) => d.reply))
  const mk = (k) => data.map((d, i) => [(i * w) / 6, h - 8 - (d[k] / max) * (h - 34)])
  const blue = mk('resolve'), purple = mk('reply')
  const close = (p) => `${smooth(p)} L${w},${h} L0,${h} Z`
  const peak = data.reduce((b, d, i) => (d.resolve > data[b].resolve ? i : b), 0)
  const [hv, on] = useIdx(7)
  const i = hv ?? peak
  const [cx, cy] = blue[i]
  return (
    <div className="relative mt-14" {...on}>
      <svg viewBox={`0 0 ${w} ${h}`} className="block w-full">
        <defs>
          <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3aa0e8" stopOpacity=".55" /><stop offset="1" stopColor="#3aa0e8" stopOpacity="0" /></linearGradient>
          <linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a63f0" stopOpacity=".75" /><stop offset="1" stopColor="#8a63f0" stopOpacity="0" /></linearGradient>
        </defs>
        <path d={close(purple)} fill="url(#gp)" />
        <path d={close(blue)} fill="url(#gb)" />
        <path d={smooth(blue)} fill="none" stroke="#4db3f5" strokeWidth="2" />
        <circle cx={cx} cy={cy} r="9" fill="#4db3f5" fillOpacity=".35" />
        <circle cx={cx} cy={cy} r="5" fill="#6fc4ff" />
      </svg>
      <div className="pointer-events-none absolute -mt-3 -translate-y-full rounded-md bg-linear-to-br from-cyan-400 to-blue-500 px-3 py-1.5 text-xs whitespace-nowrap text-white"
        style={{ left: `${Math.min(Math.max((cx / w) * 100 - 14, 0), 56)}%`, top: `${(cy / h) * 100}%` }}>
        <span className="block text-[9px] opacity-80">{MONTHS[i]}</span>
        Reply {data[i].reply.toFixed(1)}h · Resolve {data[i].resolve.toFixed(1)}h
      </div>
    </div>
  )
}

function DonutCard({ name, parts, center }) {
  const [hi, setHi] = useState(null)
  const total = parts.reduce((s, p) => s + p.value, 0)
  const cur = parts.find((p) => p.label === hi)
  const c = cur ? { label: cur.label, value: cur.value } : center || { label: 'Total', value: total }
  let off = 0
  return (
    <section className={panel}>
      <h2 className={heading}>{name}</h2>
      <div className="mt-6 flex flex-wrap items-center gap-6">
        <div className="relative shrink-0">
          <svg viewBox="0 0 100 100" className="size-44 -rotate-90">
            {total === 0 && <circle cx="50" cy="50" r="38" fill="none" stroke="#2a3250" strokeWidth="13" />}
            {parts.map((p) => {
              const len = (p.value / (total || 1)) * 238.8
              const el = (
                <circle key={p.label} cx="50" cy="50" r="38" fill="none" stroke={p.color}
                  strokeWidth={hi === p.label ? 16 : 13} strokeDasharray={`${Math.max(len - 1.2, 0)} 238.8`} strokeDashoffset={-off}
                  className="cursor-pointer transition-all" onMouseEnter={() => setHi(p.label)} onMouseLeave={() => setHi(null)} />
              )
              off += len
              return el
            })}
          </svg>
          <p className="pointer-events-none absolute inset-0 grid place-content-center text-center text-sm text-white">
            {c.label}<span className="block text-xl font-semibold">{c.value}</span>
          </p>
        </div>
        <ul className="space-y-3 text-sm text-white">
          {parts.map((p) => (
            <li key={p.label} onMouseEnter={() => setHi(p.label)} onMouseLeave={() => setHi(null)} className="flex cursor-default items-center gap-3">
              <span className="size-5 rounded-full border-[3px]" style={{ borderColor: p.color }} />
              <span><span className="block text-[10px] text-white/60">{Math.round((p.value / (total || 1)) * 100)}%</span>{p.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function BarChart({ counts }) {
  const max = Math.max(1, ...counts)
  return (
    <>
      <div className="relative mt-8 h-72 border-b border-white/15 px-3">
        <div className="absolute inset-0 flex flex-col justify-between">
          {Array.from({ length: 6 }, (_, i) => <span key={i} className="border-t border-white/10" />)}
        </div>
        <div className="relative flex h-full gap-4">
          {counts.map((n, i) => (
            <div key={DAYS[i]} className="group relative h-full flex-1">
              <span className="absolute left-1/2 -translate-x-1/2 text-xs text-white opacity-0 transition group-hover:opacity-100" style={{ bottom: `calc(${(n / max) * 100}% + 4px)` }}>{n}</span>
              <div className="absolute inset-x-0 bottom-0 rounded-t-md bg-linear-to-t from-violet-500 to-cyan-400 transition-all duration-500 group-hover:brightness-125" style={{ height: `${(n / max) * 100}%` }} />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex gap-4 px-3 text-center text-xs text-white/60">
        {DAYS.map((d) => <span key={d} className="flex-1">{d}</span>)}
      </div>
    </>
  )
}

/* ---------- app ---------- */
function App() {
  const [tickets, setTickets] = useState(makeTickets)
  const [view, setView] = useState('Graphs')
  const [channel, setChannel] = useState(null)
  const [status, setStatus] = useState(null)
  const [q, setQ] = useState('')
  const [nCh, setNCh] = useState(CHANNELS[0])
  const [nType, setNType] = useState(TYPES[0])

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase()
    return tickets.filter((t) =>
      (status ? t.status === status : t.status !== 'Deleted') &&
      (!channel || t.ch === channel) &&
      (!k || `${t.id} ${t.ch} ${t.type} ${t.status}`.toLowerCase().includes(k)))
  }, [tickets, channel, status, q])

  const solvedList = filtered.filter((t) => t.status === 'Solved')
  const byMonth = MONTHS.map((_, m) => {
    const a = filtered.filter((t) => t.month === m)
    const s = a.filter((t) => t.status === 'Solved')
    return { created: a.length, solved: s.length, reply: avg(a.map((t) => t.reply)) / 60, resolve: avg(s.map((t) => t.resolve)) / 60 }
  })
  const byDay = DAYS.map((_, d) => filtered.filter((t) => t.day === d).length)
  const returned = filtered.filter((t) => t.returned).length
  const count = (ch) => filtered.filter((t) => t.ch === ch).length
  const delta = (ch) => {
    const c = (m) => filtered.filter((t) => t.ch === ch && t.month === m).length
    return c(5) ? Math.round(((c(6) - c(5)) / c(5)) * 100) : 0
  }
  const statusCount = (s) => tickets.filter((t) => t.status === s && (!channel || t.ch === channel)).length
  const channelCount = (c) => tickets.filter((t) => t.ch === c && t.status !== 'Deleted').length

  const addTicket = () =>
    setTickets([{ id: Math.max(...tickets.map((t) => t.id)) + 1, ch: nCh, type: nType, status: 'Created',
      month: 6, day: Math.min(5, (new Date().getDay() + 6) % 7), reply: 600 + Math.floor(Math.random() * 1200),
      resolve: null, returned: false }, ...tickets])

  const update = (id, patch) => setTickets(tickets.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  const setStatusOf = (t, s) => update(t.id, { status: s, resolve: s === 'Solved' ? t.resolve ?? t.reply + 600 : t.resolve })

  const download = () => {
    const rows = [['id', 'channel', 'type', 'status', 'month', 'weekday', 'first_reply_min', 'resolve_min', 'returned'],
      ...filtered.map((t) => [t.id, t.ch, t.type, t.status, MONTHS[t.month], DAYS[t.day], t.reply, t.resolve ?? '', t.returned])]
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' })),
      download: 'tickets-report.csv',
    })
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const toggle = (cur, set, v) => set(cur === v ? null : v)

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#2a3045] p-4 font-sans sm:p-10">
      <span className="pointer-events-none absolute -top-40 -left-32 size-[520px] rounded-full bg-purple-500/30" />
      <span className="pointer-events-none absolute -right-40 bottom-0 size-[480px] rounded-full bg-teal-500/20" />

      <div className="relative mx-auto max-w-[1500px] overflow-hidden rounded-[40px] bg-[#0e1226] shadow-2xl lg:grid lg:grid-cols-[270px_1fr]">
        <aside className="flex flex-col bg-[#151a30] py-8 text-white">
          <h1 className="px-8 text-2xl font-semibold">CRM Dashboard</h1>
          {(channel || status || q) && (
            <button onClick={() => { setChannel(null); setStatus(null); setQ('') }} className="mt-3 cursor-pointer px-8 text-left text-xs text-fuchsia-300 hover:underline">
              Clear all filters
            </button>
          )}
          <nav className="mt-6 flex-1">
            {[
              ['Report', 'chart', ['Graphs', 'Texts'], (l) => view === l, setView, null],
              ['Channels', 'horn', CHANNELS, (l) => channel === l, (l) => toggle(channel, setChannel, l), channelCount],
              ['Tickets Status', 'ticket', STATUSES, (l) => status === l, (l) => toggle(status, setStatus, l), statusCount],
            ].map(([name, icon, items, isOn, pick, cnt]) => (
              <div key={name} className="border-t border-white/5 py-2 first:border-0">
                <p className="flex items-center gap-3 px-8 py-3 text-[15px] font-semibold tracking-wide text-fuchsia-400 uppercase">
                  <Icon name={icon} />{name}
                </p>
                {items.map((it) => (
                  <NavItem key={it} label={it} active={isOn(it)} count={cnt ? cnt(it) : undefined} onClick={() => pick(it)} />
                ))}
              </div>
            ))}
          </nav>
          <div className="px-8 pt-6">
            <p className="flex items-center gap-3 text-sm font-semibold">Full Tickets Report <span className="rounded bg-pink-400 px-1.5 py-0.5 text-[8px]">CSV</span></p>
            <p className="mt-1 text-xs text-white/50">{filtered.length} tickets in current view</p>
            <button onClick={download} className="mt-4 flex w-full cursor-pointer items-center justify-between rounded-full bg-linear-to-r from-fuchsia-400 to-violet-400 px-5 py-2.5 text-sm font-semibold transition hover:brightness-110 active:scale-95">
              Download <Icon name="download" className="size-4" />
            </button>
          </div>
        </aside>

        <main className="grid gap-6 p-5 sm:p-8 xl:grid-cols-[1fr_340px]">
          <header className="flex flex-wrap items-center gap-3 xl:col-span-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by id, type, channel…" className={`${field} min-w-56 flex-1`} />
            <select value={nCh} onChange={(e) => setNCh(e.target.value)} className={field}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select>
            <select value={nType} onChange={(e) => setNType(e.target.value)} className={field}>{TYPES.map((c) => <option key={c}>{c}</option>)}</select>
            <button onClick={addTicket} className="cursor-pointer rounded-xl bg-fuchsia-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-fuchsia-400 active:scale-95">Add ticket</button>
          </header>

          {view === 'Texts' ? (
            <section className={`${panel} overflow-x-auto xl:col-span-2`}>
              <table className="w-full min-w-[640px] text-left text-sm text-white">
                <thead className="text-white/50"><tr>{['ID', 'Channel', 'Type', 'Month', 'Status', 'First reply', ''].map((h) => <th key={h} className="pb-3 font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {filtered.slice(0, 100).map((t) => (
                    <tr key={t.id} className="border-t border-white/5">
                      <td className="py-2.5">#{t.id}</td><td>{t.ch}</td><td>{t.type}</td><td>{MONTHS[t.month]}</td>
                      <td>
                        <select value={t.status} onChange={(e) => setStatusOf(t, e.target.value)} className="rounded-lg bg-[#232a4a] px-2 py-1 outline-none">
                          {STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>{Math.floor(t.reply / 60)}h {t.reply % 60}m</td>
                      <td className="text-right">
                        <button onClick={() => setStatusOf(t, t.status === 'Deleted' ? 'Created' : 'Deleted')} className="cursor-pointer rounded-lg px-3 py-1 text-fuchsia-300 hover:bg-white/5">
                          {t.status === 'Deleted' ? 'Restore' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && <p className="py-10 text-center text-white/50">No tickets match these filters.</p>}
            </section>
          ) : (
            <>
              <div className="space-y-6">
                <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                  <Stat label="Avg First Reply Time" min={avg(filtered.map((t) => t.reply))} gradient="bg-linear-to-br from-fuchsia-500 to-violet-400" />
                  <Stat label="Avg Full Resolve Time" min={avg(solvedList.map((t) => t.resolve))} gradient="bg-linear-to-br from-cyan-400 to-blue-500" />
                  <div className="flex flex-col gap-3 sm:col-span-2 2xl:col-span-1">
                    <Mini icon="chat" label="Messages" count={count('Online Chat')} d={delta('Online Chat')} iconBg="bg-linear-to-br from-pink-400 to-purple-500" />
                    <Mini icon="mail" label="Emails" count={count('Email')} d={delta('Email')} iconBg="bg-linear-to-br from-cyan-400 to-blue-500" />
                  </div>
                </div>

                <section className={panel}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className={heading}>Tickets Created vs Tickets Solved</h2>
                    <div className="flex items-center gap-4 text-xs text-white/60">
                      Tickets Solved <span className="h-0.5 w-8 bg-sky-400" />
                      Tickets Created <span className="w-8 border-t-2 border-dotted border-purple-400" />
                    </div>
                  </div>
                  <LineChart data={byMonth} />
                </section>

                <div className="grid gap-6 md:grid-cols-2">
                  <DonutCard name="Tickets By Type" parts={TYPES.map((t) => ({ label: t, color: TYPE_COLORS[t], value: filtered.filter((x) => x.type === t).length }))} />
                  <DonutCard name="New Tickets vs Returned Tickets" center={{ label: 'Returned Tickets', value: returned }}
                    parts={[{ label: 'New Tickets', color: '#b000ff', value: filtered.length - returned }, { label: 'Returned Tickets', color: '#d612c8', value: returned }]} />
                </div>
              </div>

              <div className="space-y-6">
                <section className={panel}>
                  <h2 className={heading}>First Reply and Full Resolve Time</h2>
                  <AreaChart data={byMonth} />
                  <button onClick={() => setView('Texts')} className="mt-5 flex w-full cursor-pointer items-center justify-between bg-[#232a4a] px-4 py-3.5 text-left text-sm text-white transition hover:bg-[#2a3256]">
                    View full statement <span className="tracking-widest text-sky-400">•••</span>
                  </button>
                </section>
                <section className={panel}>
                  <h2 className={heading}>Number of Tickets / Week Day</h2>
                  <BarChart counts={byDay} />
                </section>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}

export default App
