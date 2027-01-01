import { Component, Suspense, lazy, useRef, useState } from 'react'
import { about, contact, education, projects, skills } from './content.js'
import { useJourney, useReducedMotion } from './useJourney.js'
import RequestTrace from './components/RequestTrace.jsx'

const World = lazy(() => import('./scene/World.jsx'))

const hasWebGL = (() => {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
})()

// If 3D fails for any reason the page falls back to plain screenshots.
class Guard extends Component {
  componentDidCatch() { this.props.onFail() }
  static getDerivedStateFromError() { return { failed: true } }
  state = { failed: false }
  render() { return this.state.failed ? null : this.props.children }
}

const links = [
  contact.github && { label: 'GitHub', href: contact.github },
  contact.email && { label: 'Gmail', href: `mailto:${contact.email}`, title: contact.email },
  contact.linkedin && { label: 'LinkedIn', href: contact.linkedin },
  contact.telegram && { label: 'Telegram', href: contact.telegram },
].filter(Boolean)

export default function App() {
  const { journey, stop, covered } = useJourney()
  const reduced = useReducedMotion()
  const [flat, setFlat] = useState(!hasWebGL)
  const [open, setOpen] = useState(null)
  const dialog = useRef()

  const view = (p) => {
    setOpen(p)
    dialog.current.showModal()
  }

  return (
    <div className={flat ? 'flat' : ''}>
      <a className="skip" href="#work">Skip to projects</a>

      {!flat && (
        <div className="world" aria-hidden="true">
          <Guard onFail={() => setFlat(true)}>
            <Suspense fallback={null}><World journey={journey} reduced={reduced} paused={covered} /></Suspense>
          </Guard>
        </div>
      )}

      <header>
        <a href="#top" className="name">Kirubel Woldemichael</a>
        <nav aria-label="Main">
          <a href="#work">Work</a>
          <a href="#about">About</a>
          <a href="#approach">Approach</a>
        </nav>
      </header>

      <nav className={`stops ${stop > 0 && stop <= projects.length && !covered ? 'show' : ''}`} aria-label="Projects">
        {projects.map((p, i) => (
          <a key={p.id} href={`#${p.id}`} aria-current={stop === i + 1 ? 'true' : undefined}><span>{p.name}</span></a>
        ))}
      </nav>

      <main>
        <section id="top" className="hero" data-stop>
          <div className="copy">
            <h1>I build apps and the systems behind them</h1>
            <p>I'm Kirubel, a software engineer in Addis Ababa and a graduate of Addis Ababa University (AAiT). I make Flutter apps and full-stack websites for businesses across Ethiopia.</p>
            <div className="actions">
              <a className="button" href="#work">See the work</a>
              <a className="button quiet" href="#contact">Contact me</a>
            </div>
          </div>
        </section>

        <div id="work">
          {projects.map((p, i) => (
            <section key={p.id} id={p.id} data-stop className={`stop ${i % 2 ? 'left' : 'right'}`} style={{ '--c': p.color }}>
              <div className="pin">
                <article className="copy">
                  <p className="kind">{p.kind}</p>
                  <h2>{p.name}</h2>
                  <p>{p.text}</p>
                  <ul>{p.points.map((x) => <li key={x}>{x}</li>)}</ul>
                  <div className="actions">
                    {p.url && <a className="button" href={p.url} target="_blank" rel="noreferrer">Visit {p.phone ? 'the app' : 'the site'}</a>}
                    <button type="button" className="button quiet" onClick={() => view(p)}>View full screen</button>
                  </div>
                </article>
                {flat && <img className={p.phone ? 'phone' : ''} src={`./work/${p.id}.webp`} alt={`${p.name} home screen`} loading="lazy" />}
              </div>
            </section>
          ))}
        </div>

        <div id="solid">
          <section id="about" className="band about">
            <div className="bio">
              <h2>About me</h2>
              {about.text.map((x) => <p key={x}>{x}</p>)}
            </div>
            <div className="school">
              <h3>Where I studied</h3>
              <p className="big">{education.school}</p>
              <p>{education.university}</p>
              <dl>
                <div><dt>Graduated in</dt><dd>{education.field}</dd></div>
                {education.year && <div><dt>Year</dt><dd>{education.year}</dd></div>}
                <div><dt>Location</dt><dd>{education.place}</dd></div>
              </dl>
            </div>
            <div className="skills">
              <h3>What I work with</h3>
              <dl>
                {skills.map((s) => <div key={s.name}><dt>{s.name}</dt><dd>{s.items}</dd></div>)}
              </dl>
            </div>
          </section>

          <section id="approach" className="band approach">
            <div className="intro">
              <h2>The happy path is the easy part</h2>
              <p>A customer taps "Place order". Pick what goes wrong and follow the request through the system.</p>
            </div>
            <RequestTrace reduced={reduced} />
          </section>

          <section className="band next">
            <h2>Learning now: AI and machine learning</h2>
            <p>I'm strengthening my Python and working through the maths underneath: linear algebra, probability, statistics and calculus. The goal is to build systems that are intelligent as well as reliable.</p>
          </section>
        </div>

        <section id="contact" className="closing" data-stop>
          <div className="copy">
            <h2>Have something to build?</h2>
            <p>Tell me what it should do and who it's for.</p>
          </div>
          <footer>
            <span>Kirubel Woldemichael, Addis Ababa</span>
            <nav aria-label="Contact links">
              {links.map((l) => <a key={l.label} className="button" href={l.href} title={l.title}>{l.label}</a>)}
            </nav>
          </footer>
        </section>
      </main>

      <dialog ref={dialog} aria-label={open ? `${open.name} screenshot` : 'Screenshot'} onClose={() => setOpen(null)}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        <button type="button" className="button" onClick={() => dialog.current.close()}>Close</button>
        {open && <img src={`./work/${open.id}.webp`} alt={`${open.name} home screen`} />}
      </dialog>
    </div>
  )
}
