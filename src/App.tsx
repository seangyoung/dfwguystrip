import { FormEvent, useEffect, useMemo, useState } from 'react'
import { activities, availabilityEnd, availabilityStart, candidateDates, itineraries, proposedDates, proposedItinerary, type Activity, type Availability } from './types'
import { hasSupabase, isCoordinator, supabase } from './supabase'

type View = 'home' | 'itineraries' | 'activities' | 'dining' | 'calendar' | 'admin'
type SessionUser = { email: string; id: string } | null
type CoordinatorProfile = { id: string; email: string; display_name: string | null }
type Preference = 'definitely' | 'interested' | 'no_thanks'
type CoordinatorVote = { profile_id: string; activity_id: string; rank: number | null; would_avoid: boolean; comment: string | null }
type PreferenceVote = { profile_id: string; activity_id: string; preference: Preference }
type CoordinatorAvailability = { profile_id: string; day: string; status: Availability }
type AvailabilitySummary = { day: string; status: Availability; response_count: number }

const nav: { id: View; label: string }[] = [
  { id: 'home', label: 'Trip Brief' }, { id: 'itineraries', label: 'Proposed Plan' }, { id: 'activities', label: 'Activities' },
  { id: 'dining', label: 'Dining' },
  { id: 'calendar', label: 'Calendar' },
]

const availabilityLabels: Record<Availability, string> = { available: 'Available', maybe: 'Maybe', unavailable: 'Unavailable' }
const diningCategories = new Set(['Dinner show', 'Flagship dining', 'Texas dining', 'Budget dining', 'Food tour', 'Dinner + movie'])
const isDining = (activity: Activity) => diningCategories.has(activity.category)

function photoFor(activity: Activity) {
  if (['medieval-times'].includes(activity.id)) return 'https://medt-refresh.imgix.net/wp-content/uploads/2023/12/25000756/250204_Shot06_Jousting_0093_Web-Compressed-scaled.jpg'
  if (['lonesome-dove'].includes(activity.id)) return 'https://cdn.prod.website-files.com/673528a8e7726d366b20d200/6750a5714af5e4ee69bc5707_image_makereservationcta-2.avif'
  if (['the-mexican'].includes(activity.id)) return 'https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https://storage.googleapis.com/msgsndr/THcxbPo15I3bS0tQwL5u/media/67d9fed6c876986be1f13bae.jpeg'
  if (['fearings'].includes(activity.id)) return 'https://mds-assets.marriott.com/cdn-cgi/image/f=auto/cms-platform-for-marriott/dalrz-fearings-restaurant/site-images/migrated-images/dean-s-kitchen.jpg?cropW=1988&cropH=1326&width=750&height=500'
  if (['pappas-bros'].includes(activity.id)) return 'https://pappasbros.com/app/uploads/2025/12/PBSH-2-Location-Photos-scaled.jpg'
  if (['cattlemens'].includes(activity.id)) return 'https://cattlemenssteakhouse.com/images/homepage/hero-bar-interior-3.webp'
  if (['whataburger'].includes(activity.id)) return 'https://dynl.mktgcdn.com/p/6HPZgDXrbAqT6KS8grSNv07v2ktxdKkwvuJ-CUL8lzA/1900x633.jpg'
  if (['uptown-eats'].includes(activity.id)) return 'https://foodtoursofamerica.com/wp-content/uploads/2024/06/McKinney-Avenue-Trolley.webp'
  if (['moviehouse-eatery'].includes(activity.id)) return 'https://indy-systems.imgix.net/4zyoz11kxd939bgg5bzju8rhv39g?max-w=1000&fit=fill&auto=format'
  if (isDining(activity)) return 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80'
  if (['reunion-tower'].includes(activity.id)) return 'https://reuniontower.com/wp-content/uploads/2021/03/GeOFamily_600x300.jpg'
  if (['fossil-rim'].includes(activity.id)) return 'https://fossilrim.org/wp-content/uploads/2026/03/DSC02452-scaled.jpg'
  if (['katy-trail'].includes(activity.id)) return 'https://katytraildallas.org/images/about-the-trail__blog.avif'
  if (['horseback'].includes(activity.id)) return 'https://fortworthstockyards.com/app/uploads/2019/05/STOCKYARDS-STABLES-scaled.jpg'
  if (['att-stadium-tour'].includes(activity.id)) return 'https://attstadium.com/wp-content/uploads/2023/10/tours-rally-days.jpg'
  if (['future-flight'].includes(activity.id)) return 'https://isteam.wsimg.com/ip/01442896-7b29-45a6-9053-1c952d3da757/flt1.jpg/:/rs=w:2320'
  if (['summit-climbing'].includes(activity.id)) return 'https://movementgyms.com/app/uploads/2025/12/Large-Bouldering_Harlem_MVMT_2024-35-1024x683.jpg'
  if (['smash-n-bash'].includes(activity.id)) return 'https://www-1561s.bookeo.com/bookeo/cfile/41561HMWHJJ17B5B6AB3B9/1729463785428_FMUE9H9EAA4R3K3FN373UWK6AWR3FFU7_1000_400.jpg'
  if (['fowling'].includes(activity.id)) return 'https://fowlingwarehouse.com/wp-content/uploads/2021/08/team-playing.png'
  if (['zero-g'].includes(activity.id)) return 'https://cdn.prod.website-files.com/66ba4df8caa0bf31f1be9e30/66dd4212867be43e386aa31b_20210430_Steve-Boxall_Zero-G_Research_FLL_ZG536_Flight_8072.webp'
  if (['speedway'].includes(activity.id)) return 'https://www.texasmotorspeedway.com/images/links/teamtexasad.png'
  if (['six-flags'].includes(activity.id)) return 'https://www.sixflags.com/_next/image?url=https%3A%2F%2Fcdn.sanity.io%2Fimages%2Fbsnrdz4t%2Fproduction%2F3a7a34ee12bada73ba315022234723f400ce241d-1633x980.jpg%3Fw%3D850%26h%3D490%26q%3D80%26fit%3Dclip%26auto%3Dformat%26dpr%3D2&w=1920&q=75'
  if (['state-fair'].includes(activity.id)) return 'https://bigtex.com/wp-content/uploads/2025/05/2025_WEB_BuyTickets_NEW_Header-480x120.jpg'
  if (['scarborough'].includes(activity.id)) return 'https://www.srfestival.com/wp-content/uploads/2024/11/cover-photo-front-gate.png'
  if (['mustang-magic'].includes(activity.id)) return 'https://cdn.saffire.com/images.ashx?t=ig&rid=FortWorthStockShow&i=01-24-2026-DF-212.JPG&cb=f5603ee2&h=330&w=330&cropbox=1&cropboxhpos=center'
  if (['goodguys'].includes(activity.id)) return 'https://good-guys.com/images/2019/09/27/lsn-crowd-2.jpg'
  if (['gun-experience'].includes(activity.id)) return 'https://i0.wp.com/texasgunexperience.com/wp-content/uploads/2023/08/31.png?fit=600%2C350&ssl=1'
  if (['mountain-bike'].includes(activity.id)) return 'https://www.bikemart.com/cdn/shop/files/Talon1_Desktop2_Web_MY21Talon_CY20.jpg?v=1737475476&width=2400'
  if (['stockyards'].includes(activity.id)) return 'https://www.fortworthstockyards.org/sites/default/files/styles/large/public/2022-04/Herd.jpeg?itok=W9RTM4AR'
  if (['helicopter-tour'].includes(activity.id)) return 'https://static.wixstatic.com/media/66d9a0_64fca4c8a34d40b58c7f5495b668ee22~mv2.jpg/v1/fill/w_1204,h_1152,al_c,q_85,enc_avif,quality_auto/66d9a0_64fca4c8a34d40b58c7f5495b668ee22~mv2.jpg'
  if (['ifly'].includes(activity.id)) return 'https://www.iflyworld.com/_next/image?url=https%3A%2F%2Fcdn-production-products.iflyworld.com%2F2_Flight_Experience_cdn_updated_9f44e678f7.jpg&w=828&q=75'
  if (['activate'].includes(activity.id)) return 'https://assets.playactivate.com/images/home/choose-your-adventure.webp'
  if (['ebike-tour'].includes(activity.id)) return 'https://incitywheels.com/wp-content/uploads/2022/05/IMG_4784.jpg'
  if (['museum-illusions'].includes(activity.id)) return 'https://moidallas.com/wp-content/uploads/2022/09/illusion-rooms-featured-image-exhibits-list-moi-dallas-1600x900-1.jpg'
  if (['sixth-floor'].includes(activity.id)) return 'https://www.jfk.org/wp-content/uploads/jfk.org-The-Sixth-Floor-Museum-at-Dealey-Plaza-Exterior-Reunion-Tower.jpg.webp'
  if (['go-ape'].includes(activity.id)) return 'https://www.goape.com/wp-content/uploads/2019/03/thumb3-27.jpg'
  if (['chapel-thanksgiving'].includes(activity.id)) return 'https://images.squarespace-cdn.com/content/v1/671a71f74d2dd46f2f87d900/2bb258d6-5a56-4049-a0c4-a889330e90c1/194284283_117436210522550_4885296092137369778_n.jpg?format=2500w'
  if (['national-videogame-museum'].includes(activity.id)) return 'https://nvmusa.org/wp-content/uploads/2023/05/NVM-Statue1-scaled.jpg'
  if (['escape-game'].includes(activity.id)) return 'https://cdn.theescapegame.com/images/3bootchj/production/4c2a5198982e895380adc729fa8818bc3b223345-5760x3840.jpg?rect=1600,0,2560,3840&w=1200&h=1800&q=60&auto=format'
  if (['buc-ees'].includes(activity.id)) return 'https://buc-ees.com/wp-content/uploads/2020/02/inside-bucees-store.png'
  if (['meow-wolf'].includes(activity.id)) return 'https://cdn.prod.website-files.com/5daf07de1a61d008bdf579d8/69403ffcf3c63c38bd6bacee_Web_Large-GVH_PrimeMateria_DetailShots_6-16-25_FAMBOFilms_9A8305n.avif'
  if (['andretti'].includes(activity.id)) return 'https://transform.octanecdn.com/crop/1800x1800/https://octanecdn.com/andrettikartingcom/aikg_durham_172.jpg'
  return 'https://images.unsplash.com/photo-1531219432768-9f540ce91ef3?auto=format&fit=crop&w=900&q=80'
}

function App() {
  const [view, setView] = useState<View>('home')
  const [user, setUser] = useState<SessionUser>(null)
  const [email, setEmail] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [sendingMagicLink, setSendingMagicLink] = useState(false)
  const [signInRequested, setSignInRequested] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getUser().then(({ data }) => setUser(data.user ? { id: data.user.id, email: data.user.email ?? '' } : null))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ? { id: session.user.id, email: session.user.email ?? '' } : null))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!signInRequested || view !== 'home') return
    document.getElementById('sign-in')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setSignInRequested(false)
  }, [signInRequested, view])

  async function signIn(event: FormEvent) {
    event.preventDefault()
    if (!email.trim()) {
      setAuthMessage('Enter your email address first, then we will send your secure sign-in link.')
      return
    }
    if (!hasSupabase || !supabase) {
      setAuthMessage('Participant sign-in is not configured for this deployment yet. The organizer needs to add the Supabase public URL and publishable key to GitHub Pages variables.')
      return
    }
    setSendingMagicLink(true)
    setAuthMessage('Sending your secure sign-in link...')
    const redirectTo = window.location.href.split('#')[0]
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } })
    setSendingMagicLink(false)
    setAuthMessage(error ? `Could not send the sign-in link: ${error.message}` : 'Check your email for a secure sign-in link. It may take a minute to arrive.')
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut()
    setUser(null)
    setView('home')
  }

  const coordinator = isCoordinator(user?.email) || user?.email === 'organizer@example.com'
  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => setView('home')} aria-label="DFW Guys Trip home"><span>DFW</span> Guys Trip <i>27</i></button>
      <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">Menu</button>
      <nav className={menuOpen ? 'open' : ''}>{nav.map(item => <button className={view === item.id ? 'active' : ''} key={item.id} onClick={() => { setView(item.id); setMenuOpen(false) }}>{item.label}</button>)}{coordinator && <button className={view === 'admin' ? 'active admin-link' : 'admin-link'} onClick={() => { setView('admin'); setMenuOpen(false) }}>Coordinator</button>}</nav>
      {user ? <button className="account" onClick={signOut}>{user.email.split('@')[0]} <span>Sign out</span></button> : <button className="account" onClick={() => { setView('home'); setSignInRequested(true) }}>Participant sign in</button>}
    </header>
    <main>
      {view === 'home' && <Home user={user} email={email} setEmail={setEmail} authMessage={authMessage} sendingMagicLink={sendingMagicLink} signIn={signIn} setView={setView} />}
      {view === 'itineraries' && <Itineraries />}
      {view === 'activities' && <Activities user={user} />}
      {view === 'dining' && <Dining user={user} />}
      {view === 'calendar' && <Calendar user={user} />}
      {view === 'admin' && coordinator && <PreferenceAdmin user={user} />}
    </main>
    <footer>DFW Guys Trip planning hub <span>•</span> estimates are planning figures, not reservations</footer>
  </div>
}

function PhaseTwoChecklist({ setView }: { setView: (view: View) => void }) {
  const checklist = [
    { view: 'itineraries' as const, label: 'Review the plan', detail: 'See the proposed three-day route and alternates.' },
    { view: 'calendar' as const, label: 'Vote on dates', detail: 'Choose available, maybe, or unavailable for each proposed window.' },
  ]

  return <section className="section survey-checklist"><div><p className="eyebrow">PHASE 2 CHECKLIST</p><h2>The plan is taking shape.</h2><p>First-round preferences produced one proposed weekend. Review it, then vote on the four Thursday-Saturday date windows.</p></div><div className="checklist-cards phase-two-cards">{checklist.map((item, index) => <button key={item.label} onClick={() => setView(item.view)}><span>{index + 1}</span><b>{item.label}</b><small>{item.detail}</small><i>Open →</i></button>)}</div></section>
}

function Home({ user, email, setEmail, authMessage, sendingMagicLink, signIn, setView }: { user: SessionUser; email: string; setEmail: (value: string) => void; authMessage: string; sendingMagicLink: boolean; signIn: (event: FormEvent) => void; setView: (view: View) => void }) {
  return <>
    <section className="hero"><p className="eyebrow">PHASE 2 · PROPOSED WEEKEND</p><h1>Now let’s<br /><em>make it real.</em></h1><p className="hero-copy">The group’s preferences point to a high-adventure DFW weekend. Review the proposed plan, then tell us which of four date windows work.</p><div className="hero-actions"><button className="primary" onClick={() => setView('itineraries')}>See the proposed plan</button><button className="text-button" onClick={() => setView('calendar')}>Vote on dates →</button></div><div className="hero-stamp"><b>6–10</b><span>good men<br />expected</span></div></section>
    <section className="notice"><span className="notice-mark">2</span><div><b>Phase 2: choose the trip window</b><p>The activity and dining votes shaped the route. Now we need the best Thursday-Saturday dates.</p></div><div className="deadline"><span>Next step</span><b>Vote on four dates</b><small>Then reservations</small></div></section>
    <section className="section split-intro"><div><p className="eyebrow">WHAT WE NEED</p><h2>One plan. Four possible weekends.</h2></div><p>Sign in, review the proposed itinerary, and mark each three-day date window as available, maybe, or unavailable. The coordinator will use those results to select the trip date and begin booking.</p></section>
    <PhaseTwoChecklist setView={setView} />
    {!user && <section id="sign-in" className="sign-in"><div><p className="eyebrow">PARTICIPANT ACCESS</p><h2>Cast your date vote.</h2><p>Enter your email and we will send a password-free sign-in link to save your responses.</p></div><form onSubmit={signIn} noValidate><label htmlFor="email">Email address</label><input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required /><button className="primary" type="submit" disabled={sendingMagicLink}>{sendingMagicLink ? 'Sending link...' : 'Send me a sign-in link'}</button>{authMessage && <p className="form-note" role="status">{authMessage}</p>}</form></section>}
  </>
}

function Catalog({ dining, user }: { dining: boolean; user: SessionUser }) {
  const [tier, setTier] = useState<'all' | 'flagship' | 'alternate'>('all')
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [preferences, setPreferences] = useState<Record<string, Preference>>({})
  const [savingId, setSavingId] = useState('')
  const [voteError, setVoteError] = useState('')
  const catalog = activities.filter(activity => isDining(activity) === dining)
  const categories = [...new Set(catalog.map(activity => activity.category))].sort()
  const visible = catalog.filter(activity => {
    const matchesTier = tier === 'all' || activity.tier === tier
    const matchesCategory = category === 'all' || activity.category === category
    const searchable = `${activity.name} ${activity.category} ${activity.note} ${activity.seasonal}`.toLowerCase()
    return matchesTier && matchesCategory && searchable.includes(query.trim().toLowerCase())
  })

  useEffect(() => {
    if (!supabase || !user || user.id === 'demo-user') return
    supabase.from('activity_votes').select('activity_id, preference').eq('profile_id', user.id).then(({ data, error }) => {
      if (error) { setVoteError('Voting needs the latest database migration. Ask the organizer to run supabase/activity-preferences.sql.'); return }
      setPreferences(Object.fromEntries((data ?? []).map(vote => [vote.activity_id, vote.preference as Preference])))
    })
  }, [user])

  async function setPreference(activityId: string, preference: Preference) {
    if (!user) { setVoteError('Sign in from the Trip Brief page to save your preferences.'); return }
    if (!supabase || user.id === 'demo-user') { setVoteError('Participant voting is not configured for this deployment yet.'); return }
    setSavingId(activityId)
    setVoteError('')
    const { error } = await supabase.from('activity_votes').upsert({ profile_id: user.id, activity_id: activityId, preference }, { onConflict: 'profile_id,activity_id' })
    if (error) setVoteError(`Could not save your preference: ${error.message}`)
    else setPreferences(current => ({ ...current, [activityId]: preference }))
    setSavingId('')
  }

  const heading = dining ? 'The meals worth planning around.' : 'The possible stories.'
  const eyebrow = dining ? 'DINING CATALOG' : 'ACTIVITY CATALOG'
  const lede = dining ? 'A standalone collection of special-occasion dinners, dinner shows, and food-forward experiences. Prices marked “Estimate” include only a planning approximation unless otherwise stated.' : 'Adventure, culture, competition, and landmark options. Cost figures marked “Estimate” are working planning numbers; follow each source link for current rules and prices before booking.'

  return <section className="section page"><p className="eyebrow">{eyebrow}</p><h1>{heading}</h1><p className="lede">{lede}</p><div className={`page-banner ${dining ? 'dining-banner' : 'activities-banner'}`} role="img" aria-label="Members of the DFW Guys Trip group on a previous trip" />{user ? <p className="vote-instructions">Choose one response per card. Your selection saves immediately and can be changed anytime.</p> : <p className="vote-instructions">Sign in to save a preference for any option.</p>}{voteError && <p className="error">{voteError}</p>}<div className="catalog-controls"><label className="catalog-search">Search {dining ? 'dining' : 'activities'}<input value={query} onChange={event => setQuery(event.target.value)} placeholder={dining ? 'Steakhouse, food tour, dinner show...' : 'Skydiving, outdoor, museum...'} /></label><label>Category<select value={category} onChange={event => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map(item => <option key={item} value={item}>{item}</option>)}</select></label></div><div className="filters">{(['all', 'flagship', 'alternate'] as const).map(item => <button key={item} className={tier === item ? 'selected' : ''} onClick={() => setTier(item)}>{item === 'all' ? 'Everything' : item}</button>)}<span>{visible.length} shown</span></div><div className="activity-grid">{visible.map(activity => <article className="activity" key={activity.id}><div className="activity-photo" style={{ backgroundImage: `linear-gradient(180deg, rgba(10,28,20,.05), rgba(10,28,20,.64)), url(${photoFor(activity)})` }}><span>{activity.category}</span><b className={activity.tier}>{activity.tier}</b></div><div className="activity-content"><h2>{activity.name}</h2><strong>{activity.estimate}</strong><p>{activity.note}</p><dl><div><dt>Requirements</dt><dd>{activity.restriction}</dd></div><div><dt>Timing</dt><dd>{activity.seasonal}</dd></div></dl>{user && <div className="preference-control" role="group" aria-label={`Your preference for ${activity.name}`}>{([['definitely', 'Definitely'], ['interested', 'Interested'], ['no_thanks', 'No thanks']] as const).map(([preference, label]) => <button key={preference} className={preferences[activity.id] === preference ? `selected ${preference}` : preference} onClick={() => setPreference(activity.id, preference)} disabled={savingId === activity.id}>{savingId === activity.id && preferences[activity.id] !== preference ? 'Saving...' : label}</button>)}</div>}<a href={activity.sourceUrl} target="_blank" rel="noreferrer">Official source ↗</a></div></article>)}</div>{!visible.length && <p className="catalog-empty">No options match those filters. Try clearing the search or category.</p>}</section>
}

function Activities({ user }: { user: SessionUser }) { return <Catalog dining={false} user={user} /> }
function Dining({ user }: { user: SessionUser }) { return <Catalog dining user={user} /> }

function Itineraries() {
  return <section className="section page proposed-plan"><p className="eyebrow">PHASE 2 · PROPOSED ITINERARY</p><h1>{proposedItinerary.name}.</h1><p className="lede">A three-day route built from the group’s highest-supported activities, with one main meal each day and practical alternates. This is a working plan, not a reservation.</p><article className="itinerary proposed-itinerary"><div className="itinerary-head"><p>THURSDAY-SATURDAY · 2027</p><h2>{proposedItinerary.name}</h2><strong>{proposedItinerary.estimatedCost}</strong></div>{proposedItinerary.days.map(day => <div className="day proposed-day" key={day.label}><b>{day.label}</b><div><span className="day-area">{day.area}</span><ul>{day.stops.map(stop => <li key={stop}>{stop}</li>)}</ul><p><strong>Alternate:</strong> {day.alternate}</p></div></div>)}<p className="itinerary-note">{proposedItinerary.note}</p></article><section className="section plan-next-step"><p className="eyebrow">YOUR NEXT STEP</p><h2>Pick the date that works.</h2><p>Go to the Calendar page and rate each of the four Thursday-Saturday windows. Your response applies to all three main activity days.</p></section></section>
}

function Vote({ user }: { user: SessionUser }) { const [ranked, setRanked] = useState(['zero-g', 'stockyards', 'gun-experience']); const [avoid, setAvoid] = useState<string[]>([]); const [comment, setComment] = useState(''); const [saved, setSaved] = useState(false); const [saveError, setSaveError] = useState(''); const voteActivities = activities.filter(activity => !isDining(activity))
  if (!user) return <RequireSignIn title="Cast your vote" />
  const participant = user
  const move = (index: number, direction: number) => { const next = [...ranked]; const swap = index + direction; if (swap < 0 || swap >= next.length) return; [next[index], next[swap]] = [next[swap], next[index]]; setRanked(next) }
  const available = voteActivities.filter(a => !ranked.includes(a.id))
  async function saveBallot() { if (supabase && participant.id !== 'demo-user') { const selectedIds = [...new Set([...ranked, ...avoid])]; const { data: seededActivities, error: seedError } = await supabase.from('activities').select('id').in('id', selectedIds); if (seedError) { setSaveError(seedError.message); return } if ((seededActivities?.length ?? 0) !== selectedIds.length) { setSaveError('The voting catalog has not been seeded in Supabase yet. The coordinator should run supabase/seed.sql in the Supabase SQL Editor, then try again.'); return } const { error: deleteError } = await supabase.from('activity_votes').delete().eq('profile_id', participant.id); if (deleteError) { setSaveError(deleteError.message); return } const rows = [...ranked.map((activityId, index) => ({ profile_id: participant.id, activity_id: activityId, rank: index + 1, would_avoid: false, comment: index === 0 ? comment || null : null })), ...avoid.filter(id => !ranked.includes(id)).map(activityId => ({ profile_id: participant.id, activity_id: activityId, rank: null, would_avoid: true, comment: null }))]; const { error } = await supabase.from('activity_votes').upsert(rows); if (error) { setSaveError(error.message); return } } setSaveError(''); setSaved(true) }
  return <section className="section page ballot"><p className="eyebrow">ACTIVITY PREFERENCE BALLOT</p><h1>What would make it great?</h1><p className="lede">Rank your top three activities. Then mark any you would rather sit out. Dining has its own catalog, so these votes stay focused on the experience anchors.</p><div className="ballot-grid"><div><h2>Your top three</h2>{ranked.map((id, index) => { const a = activities.find(activity => activity.id === id)!; return <div className="rank" key={id}><b>{index + 1}</b><span>{a.name}</span><button disabled={index === 0} onClick={() => move(index, -1)}>↑</button><button disabled={index === ranked.length - 1} onClick={() => move(index, 1)}>↓</button><button className="remove-rank" aria-label={`Remove ${a.name} from ranking`} onClick={() => setRanked(ranked.filter(activityId => activityId !== id))}>×</button></div> })}<label className="ranking-picker">{ranked.length === 3 ? 'Replace your #3 choice' : 'Add a ranked activity'}<select value="" onChange={event => { const activityId = event.target.value; if (!activityId) return; setRanked(ranked.length < 3 ? [...ranked, activityId] : [...ranked.slice(0, 2), activityId]); setSaved(false) }}><option value="">Choose an activity</option>{available.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label><p className="picker-note">Use the arrows to reorder. Remove a choice to leave fewer than three ranked activities.</p></div><div><h2>Would rather not</h2>{voteActivities.map(a => <label className="check" key={a.id}><input type="checkbox" checked={avoid.includes(a.id)} onChange={() => { setAvoid(avoid.includes(a.id) ? avoid.filter(id => id !== a.id) : [...avoid, a.id]); setSaved(false) }} />{a.name}</label>)}</div></div><label className="comment-label">Anything we should know?<textarea value={comment} onChange={e => { setComment(e.target.value); setSaved(false) }} placeholder="Budget, mobility, an idea we missed, or anything else." /></label><button className="primary" onClick={saveBallot}>Save my ballot</button>{saved && <p className="saved">{supabase ? 'Your ballot is saved.' : 'Saved locally for this preview.'}</p>}{saveError && <p className="error">Could not save: {saveError}</p>}</section> }

function Calendar({ user }: { user: SessionUser }) {
  const [entries, setEntries] = useState<Record<string, Availability>>({})
  const [groupAvailability, setGroupAvailability] = useState<Record<string, Record<Availability, number>>>({})
  const [saved, setSaved] = useState(false)
  const [monthCursor, setMonthCursor] = useState(() => new Date(`${availabilityStart}T00:00:00Z`))
  const [saveError, setSaveError] = useState('')
  const [summaryError, setSummaryError] = useState('')
  const firstMonth = new Date(`${availabilityStart}T00:00:00Z`)
  const lastMonth = new Date(`${availabilityEnd}T00:00:00Z`)

  async function loadGroupAvailability() {
    if (!supabase || !user || user.id === 'demo-user') return
    const { data, error } = await supabase.rpc('get_availability_summary')
    if (error) { setSummaryError('Group availability is not available yet. The coordinator should run supabase/availability-summary.sql.'); return }
    const totals = (data as AvailabilitySummary[] ?? []).reduce<Record<string, Record<Availability, number>>>((summary, response) => {
      const day = summary[response.day] ?? { available: 0, maybe: 0, unavailable: 0 }
      day[response.status] = Number(response.response_count)
      summary[response.day] = day
      return summary
    }, {})
    setGroupAvailability(totals)
    setSummaryError('')
  }

  useEffect(() => {
    if (!supabase || !user || user.id === 'demo-user') return
    supabase.from('availability_responses').select('day, status').eq('profile_id', user.id).then(({ data, error }) => {
      if (error) { setSaveError(error.message); return }
      setEntries(Object.fromEntries((data ?? []).filter(row => candidateDates.includes(row.day)).map(row => [row.day, row.status as Availability])))
    })
    void loadGroupAvailability()
  }, [user])

  if (!user) return <RequireSignIn title="Mark your availability" />
  const participant = user
  const year = monthCursor.getUTCFullYear()
  const month = monthCursor.getUTCMonth()
  const leading = monthCursor.getUTCDay()
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cells = Array.from({ length: leading + days }, (_, index) => index < leading ? null : index - leading + 1)
  const dateString = (day: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const addDays = (date: string, amount: number) => { const result = new Date(`${date}T00:00:00Z`); result.setUTCDate(result.getUTCDate() + amount); return result.toISOString().slice(0, 10) }
  const weekends = candidateDates.filter(date => { const value = new Date(`${date}T00:00:00Z`); return value.getUTCFullYear() === year && value.getUTCMonth() === month && value.getUTCDay() === 5 }).map(start => [start, addDays(start, 1), addDays(start, 2)].filter(date => candidateDates.includes(date)))
  const monthWeekendDates = candidateDates.filter(date => { const value = new Date(`${date}T00:00:00Z`); return value.getUTCFullYear() === year && value.getUTCMonth() === month && [0, 5, 6].includes(value.getUTCDay()) })
  const cycle = (date: string) => { const order: (Availability | undefined)[] = [undefined, 'available', 'maybe', 'unavailable']; const current = entries[date]; const next = order[(order.indexOf(current) + 1) % order.length]; setEntries(next ? { ...entries, [date]: next } : Object.fromEntries(Object.entries(entries).filter(([key]) => key !== date))); setSaved(false) }
  const setDates = (dates: string[], status?: Availability) => { setEntries(current => { const next = { ...current }; dates.forEach(date => { if (status) next[date] = status; else delete next[date] }); return next }); setSaved(false) }
  const moveMonth = (direction: number) => setMonthCursor(new Date(Date.UTC(year, month + direction, 1)))
  const formatDate = (date: string) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
  const proposedWindows = proposedDates.map(option => {
    const dates = [option.start, addDays(option.start, 1), option.end]
    const responses = dates.map(date => entries[date])
    const status = responses.every(response => response === responses[0]) ? responses[0] : undefined
    const groupTotals = dates.reduce((total, date) => {
      const day = groupAvailability[date] ?? { available: 0, maybe: 0, unavailable: 0 }
      total.available += day.available
      total.maybe += day.maybe
      total.unavailable += day.unavailable
      return total
    }, { available: 0, maybe: 0, unavailable: 0 })
    return { ...option, dates, status, groupTotals }
  })

  async function saveAvailability() { if (supabase && participant.id !== 'demo-user') { const markedDates = Object.keys(entries); if (markedDates.length) { const { data: seededDates, error: seedError } = await supabase.from('candidate_dates').select('day').in('day', markedDates); if (seedError) { setSaveError(seedError.message); return } if ((seededDates?.length ?? 0) !== markedDates.length) { setSaveError('The availability calendar has not been seeded in Supabase yet. The coordinator should rerun supabase/seed.sql in the Supabase SQL Editor, then try again.'); return } } const { error: deleteError } = await supabase.from('availability_responses').delete().eq('profile_id', participant.id); if (deleteError) { setSaveError(deleteError.message); return } const rows = markedDates.map(day => ({ profile_id: participant.id, day, status: entries[day] })); if (rows.length) { const { error } = await supabase.from('availability_responses').upsert(rows); if (error) { setSaveError(error.message); return } } } setSaveError(''); setSaved(true); await loadGroupAvailability() }

  return <section className="section page calendar-page"><p className="eyebrow">PHASE 2 · DATE VOTE</p><h1>Which weekend works?</h1><p className="lede">Rate each proposed Thursday-Saturday trip window. Your choice applies to all three main activity days and saves when you press the button below.</p><div className="page-banner calendar-banner" role="img" aria-label="Members of the DFW Guys Trip group on a previous trip" /><div className="availability-key">{(['available', 'maybe', 'unavailable'] as Availability[]).map(status => <span className={status} key={status}>{availabilityLabels[status]}</span>)}</div><p className="group-pulse"><b>Group pulse:</b> each anonymous dot represents one saved response - green is available, orange is maybe, and red is unavailable.</p>{summaryError && <p className="calendar-summary-error">{summaryError}</p>}<section className="proposed-date-vote"><div><p className="eyebrow">CHOOSE ALL THAT APPLY</p><h2>Four proposed windows.</h2></div><div className="proposed-date-grid">{proposedWindows.map(option => <article key={option.start} className={option.status ? `date-option ${option.status}` : 'date-option'}><p>{option.label}</p><h3>{formatDate(option.start)}–{formatDate(option.end)}, 2027</h3><small>{option.note}</small><div className="date-pulse" aria-label={`${option.groupTotals.available} available, ${option.groupTotals.maybe} maybe, ${option.groupTotals.unavailable} unavailable responses across this trip window`}><span className="available">{option.groupTotals.available} available</span><span className="maybe">{option.groupTotals.maybe} maybe</span><span className="unavailable">{option.groupTotals.unavailable} unavailable</span></div><div className="preference-control" role="group" aria-label={`Your availability for ${option.label}`} >{(['available', 'maybe', 'unavailable'] as Availability[]).map(status => <button key={status} className={option.status === status ? `selected ${status}` : status} onClick={() => setDates(option.dates, status)}>{availabilityLabels[status]}</button>)}</div><button className="clear-date-vote" onClick={() => setDates(option.dates)}>Clear my choice</button></article>)}</div></section><details className="calendar-details"><summary>Need to update another 2027 date?</summary><p>The full calendar remains available for reference and individual date changes.</p><div className="calendar-card"><div className="month-nav"><button onClick={() => moveMonth(-1)} disabled={monthCursor <= firstMonth}>←</button><h2>{new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(monthCursor)}</h2><button onClick={() => moveMonth(1)} disabled={monthCursor >= lastMonth}>→</button></div><div className="calendar-tools"><b>Mark this month’s weekends:</b>{(['available', 'maybe', 'unavailable'] as Availability[]).map(status => <button key={status} className={status} onClick={() => setDates(monthWeekendDates, status)}>{availabilityLabels[status]}</button>)}<button onClick={() => setDates(monthWeekendDates)}>Clear</button></div><div className="weekdays">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day => <span key={day} className={['Fri', 'Sat', 'Sun'].includes(day) ? 'weekend-label' : ''}>{day}</span>)}</div><div className="dates">{cells.map((day, index) => { if (!day) return <span key={'blank' + index} />; const date = dateString(day); const status = entries[date]; const groupTotals = groupAvailability[date] ?? { available: 0, maybe: 0, unavailable: 0 }; const groupLabel = `${groupTotals.available} available, ${groupTotals.maybe} maybe, ${groupTotals.unavailable} unavailable`; const isWeekend = [0, 5, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay()); return <button key={date} className={`${status ?? 'unmarked'} ${isWeekend ? 'weekend' : ''}`} onClick={() => cycle(date)}><b>{day}</b><small>{status ? availabilityLabels[status] : 'Not marked'}</small><span className="group-dots" aria-label={`Group availability: ${groupLabel}`}>{(['available', 'maybe', 'unavailable'] as Availability[]).flatMap(groupStatus => Array.from({ length: groupTotals[groupStatus] }, (_, dot) => <i className={groupStatus} key={`${groupStatus}-${dot}`} />))}</span></button> })}</div></div></details><div className="response-summary"><h2>Your response</h2>{(['available', 'maybe', 'unavailable'] as Availability[]).map(status => <p key={status}><span className={status}></span><b>{Object.values(entries).filter(value => value === status).length}</b> {availabilityLabels[status].toLowerCase()} dates</p>)}<p><b>{Object.keys(entries).length}</b> marked dates</p></div><button className="primary" onClick={saveAvailability}>Save date votes</button>{saved && <p className="saved">{supabase ? 'Your date votes are saved.' : 'Saved locally for this preview.'}</p>}{saveError && <p className="error">Could not save: {saveError}</p>}</section>
}

function RequireSignIn({ title }: { title: string }) { return <section className="section page empty-state"><p className="eyebrow">PARTICIPANT ACCESS</p><h1>{title}.</h1><p>Sign in from the Trip Brief page to add your response.</p></section> }

function Admin({ user }: { user: SessionUser }) { const [profiles, setProfiles] = useState<CoordinatorProfile[]>([]); const [votes, setVotes] = useState<CoordinatorVote[]>([]); const [availability, setAvailability] = useState<CoordinatorAvailability[]>([]); const [loading, setLoading] = useState(true); const [loadError, setLoadError] = useState('')
  async function loadResults() { if (!supabase || !user || user.id === 'demo-user') { setLoading(false); setLoadError('Connect Supabase and sign in with a coordinator account to see live group responses.'); return } setLoading(true); setLoadError(''); const [profileResult, voteResult, availabilityResult] = await Promise.all([supabase.from('profiles').select('id, email, display_name').order('email'), supabase.from('activity_votes').select('profile_id, activity_id, rank, would_avoid, comment'), supabase.from('availability_responses').select('profile_id, day, status')]); const error = profileResult.error ?? voteResult.error ?? availabilityResult.error; if (error) { setLoadError(error.message); setLoading(false); return } setProfiles(profileResult.data ?? []); setVotes(voteResult.data ?? []); setAvailability((availabilityResult.data ?? []) as CoordinatorAvailability[]); setLoading(false) }
  useEffect(() => { loadResults() }, [user])
  const activityResults = useMemo(() => activities.filter(activity => !isDining(activity)).map(activity => { const choices = votes.filter(vote => vote.activity_id === activity.id); return { activity, first: choices.filter(vote => vote.rank === 1).length, votes: choices.filter(vote => vote.rank !== null).length, avoids: choices.filter(vote => vote.would_avoid).length, score: choices.reduce((total, vote) => total + (vote.rank ? 4 - vote.rank : 0), 0) } }).filter(result => result.votes || result.avoids).sort((a, b) => b.score - a.score || b.first - a.first), [votes])
  const dateResults = useMemo(() => Object.entries(availability.reduce<Record<string, { available: number; maybe: number; unavailable: number }>>((summary, response) => { const date = summary[response.day] ?? { available: 0, maybe: 0, unavailable: 0 }; date[response.status] += 1; summary[response.day] = date; return summary }, {})).map(([day, totals]) => ({ day, ...totals, responseCount: totals.available + totals.maybe + totals.unavailable })).sort((a, b) => b.available - a.available || b.maybe - a.maybe || b.responseCount - a.responseCount).slice(0, 12), [availability])
  function exportCsv() { const nameFor = (profileId: string) => { const profile = profiles.find(item => item.id === profileId); return profile?.display_name || profile?.email || profileId }; const escape = (value: string | number | null | undefined) => `"${String(value ?? '').replace(/"/g, '""')}"`; const rows = [['Participant', 'Activity', 'Rank', 'Would avoid', 'Comment', 'Date', 'Availability'], ...votes.map(vote => [nameFor(vote.profile_id), activities.find(activity => activity.id === vote.activity_id)?.name ?? vote.activity_id, vote.rank, vote.would_avoid ? 'Yes' : '', vote.comment, '', '']), ...availability.map(response => [nameFor(response.profile_id), '', '', '', '', response.day, response.status])]; const url = URL.createObjectURL(new Blob([rows.map(row => row.map(escape).join(',')).join('\n')], { type: 'text/csv' })); const link = document.createElement('a'); link.href = url; link.download = 'dfw-trip-participant-responses.csv'; link.click(); URL.revokeObjectURL(url) }
  return <section className="section page admin"><p className="eyebrow">COORDINATOR VIEW</p><h1>Keep the group moving.</h1><p className="lede">Live participant responses from Supabase. Activity scores award 3 points for a first choice, 2 for second, and 1 for third.</p><div className="admin-actions"><button className="secondary" onClick={loadResults} disabled={loading}>{loading ? 'Loading results...' : 'Refresh results'}</button><button className="primary" onClick={exportCsv} disabled={loading || (!votes.length && !availability.length)}>Export responses CSV</button></div>{loadError && <p className="error">Could not load group results: {loadError}</p>}{!loading && !loadError && <><div className="dashboard-stats"><article><b>{profiles.length}</b><span>participants</span></article><article><b>{votes.filter(vote => vote.rank !== null).length}</b><span>ranked votes</span></article><article><b>{availability.length}</b><span>date responses</span></article></div><div className="admin-grid"><article><h2>Activity leaderboard</h2>{activityResults.length ? activityResults.slice(0, 10).map((result, index) => <div className="result-row" key={result.activity.id}><b>{index + 1}. {result.activity.name}</b><span>{result.score} pts · {result.first} first · {result.avoids} avoid</span></div>) : <p className="admin-hint">No activity ballots have been submitted yet.</p>}</article><article><h2>Strongest dates</h2>{dateResults.length ? dateResults.map(result => <div className="date-row" key={result.day}><b>{new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${result.day}T00:00:00Z`))}</b><span>{result.available} available</span><span>{result.maybe} maybe</span></div>) : <p className="admin-hint">No availability responses have been submitted yet.</p>}</article></div><article className="editor"><div><h2>Participant comments</h2>{votes.filter(vote => vote.comment).length ? votes.filter(vote => vote.comment).map(vote => <p className="comment" key={`${vote.profile_id}-${vote.activity_id}`}><b>{profiles.find(profile => profile.id === vote.profile_id)?.display_name || profiles.find(profile => profile.id === vote.profile_id)?.email || 'Participant'}:</b> {vote.comment}</p>) : <p className="admin-hint">No comments submitted yet.</p>}</div></article></>}<p className="admin-hint">Activities: {activities.filter(activity => !isDining(activity)).length} · Dining: {activities.filter(isDining).length} · Itineraries: {itineraries.length} · Calendar dates: {candidateDates.length}</p></section> }

function PreferenceAdmin({ user }: { user: SessionUser }) {
  const [profiles, setProfiles] = useState<CoordinatorProfile[]>([])
  const [votes, setVotes] = useState<PreferenceVote[]>([])
  const [availability, setAvailability] = useState<CoordinatorAvailability[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  async function loadResults() {
    if (!supabase || !user || user.id === 'demo-user') {
      setLoading(false)
      setLoadError('Connect Supabase and sign in with a coordinator account to see live group responses.')
      return
    }
    setLoading(true)
    setLoadError('')
    const [profileResult, voteResult, availabilityResult] = await Promise.all([
      supabase.from('profiles').select('id, email, display_name').order('email'),
      supabase.from('activity_votes').select('profile_id, activity_id, preference'),
      supabase.from('availability_responses').select('profile_id, day, status'),
    ])
    const error = profileResult.error ?? voteResult.error ?? availabilityResult.error
    if (error) {
      setLoadError(error.message)
      setLoading(false)
      return
    }
    setProfiles(profileResult.data ?? [])
    setVotes((voteResult.data ?? []) as PreferenceVote[])
    setAvailability((availabilityResult.data ?? []) as CoordinatorAvailability[])
    setLoading(false)
  }

  useEffect(() => { loadResults() }, [user])

  const activityResults = useMemo(() => activities.map(activity => {
    const choices = votes.filter(vote => vote.activity_id === activity.id)
    const definitely = choices.filter(vote => vote.preference === 'definitely').length
    const interested = choices.filter(vote => vote.preference === 'interested').length
    const noThanks = choices.filter(vote => vote.preference === 'no_thanks').length
    return { activity, definitely, interested, noThanks, score: definitely * 2 + interested }
  }).filter(result => result.definitely || result.interested || result.noThanks).sort((a, b) => b.score - a.score || b.definitely - a.definitely), [votes])

  const dateResults = useMemo(() => Object.entries(availability.reduce<Record<string, { available: number; maybe: number; unavailable: number }>>((summary, response) => {
    const date = summary[response.day] ?? { available: 0, maybe: 0, unavailable: 0 }
    date[response.status] += 1
    summary[response.day] = date
    return summary
  }, {})).map(([day, totals]) => ({ day, ...totals })).sort((a, b) => b.available - a.available || b.maybe - a.maybe).slice(0, 12), [availability])

  function exportCsv() {
    const nameFor = (profileId: string) => {
      const profile = profiles.find(item => item.id === profileId)
      return profile?.display_name || profile?.email || profileId
    }
    const escape = (value: string | null | undefined) => `"${String(value ?? '').replace(/"/g, '""')}"`
    const rows = [['Participant', 'Activity', 'Preference', 'Date', 'Availability'],
      ...votes.map(vote => [nameFor(vote.profile_id), activities.find(activity => activity.id === vote.activity_id)?.name ?? vote.activity_id, vote.preference, '', '']),
      ...availability.map(response => [nameFor(response.profile_id), '', '', response.day, response.status])]
    const url = URL.createObjectURL(new Blob([rows.map(row => row.map(escape).join(',')).join('\n')], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'dfw-trip-participant-responses.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return <section className="section page admin"><p className="eyebrow">COORDINATOR VIEW</p><h1>Keep the group moving.</h1><p className="lede">Live participant responses from Supabase. A `Definitely` response scores two points and `Interested` scores one.</p><div className="admin-actions"><button className="secondary" onClick={loadResults} disabled={loading}>{loading ? 'Loading results...' : 'Refresh results'}</button><button className="primary" onClick={exportCsv} disabled={loading || (!votes.length && !availability.length)}>Export responses CSV</button></div>{loadError && <p className="error">Could not load group results: {loadError}</p>}{!loading && !loadError && <><div className="dashboard-stats"><article><b>{profiles.length}</b><span>participants</span></article><article><b>{votes.length}</b><span>saved preferences</span></article><article><b>{availability.length}</b><span>date responses</span></article></div><div className="admin-grid"><article><h2>Activity leaderboard</h2>{activityResults.length ? activityResults.slice(0, 12).map((result, index) => <div className="result-row" key={result.activity.id}><b>{index + 1}. {result.activity.name}</b><span>{result.definitely} definitely · {result.interested} interested · {result.noThanks} no</span></div>) : <p className="admin-hint">No preferences have been submitted yet.</p>}</article><article><h2>Strongest dates</h2>{dateResults.length ? dateResults.map(result => <div className="date-row" key={result.day}><b>{new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${result.day}T00:00:00Z`))}</b><span>{result.available} available</span><span>{result.maybe} maybe</span></div>) : <p className="admin-hint">No availability responses have been submitted yet.</p>}</article></div></>}<p className="admin-hint">Activities: {activities.filter(activity => !isDining(activity)).length} · Dining: {activities.filter(isDining).length} · Itineraries: {itineraries.length} · Calendar dates: {candidateDates.length}</p></section>
}

export default App
