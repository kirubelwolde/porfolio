import { useEffect, useRef, useState } from 'react'

const STEPS = [
  { name: 'App', ok: 'Checks the cart, shows a pending state at once and gives the order a unique key.' },
  { name: 'API', ok: 'Validates the input again. Nothing from a phone is trusted.' },
  { name: 'Auth', ok: 'Confirms who is asking and that the cart is theirs.' },
  { name: 'Payment', ok: 'Charges the customer once, tied to that unique key.' },
  { name: 'Database', ok: 'Saves the order and its payment together, or neither.' },
  { name: 'Customer', ok: 'Sees a confirmed order.' },
]

const FAULTS = {
  none: { label: 'Everything works' },
  network: {
    label: 'Connection drops', at: 0,
    text: 'No signal. The app keeps the cart, says so plainly and retries with the same key.',
    end: 'Sees a confirmed order, a little later. Nothing was lost.',
  },
  auth: {
    label: 'Session expired', at: 2,
    text: 'The token is out of date. The app renews it quietly and repeats the request.',
    end: 'Sees a confirmed order and never had to log in again.',
  },
  payment: {
    label: 'Payment times out', at: 3,
    text: 'No answer from the provider. The system asks for the status of that key before charging again.',
    end: 'Sees a confirmed order and is charged once, not twice.',
  },
}

export default function RequestTrace({ reduced }) {
  const [fault, setFault] = useState('payment')
  const [step, setStep] = useState(STEPS.length - 1)
  const timer = useRef(0)
  const f = FAULTS[fault]

  useEffect(() => () => clearTimeout(timer.current), [])

  const run = (next) => {
    clearTimeout(timer.current)
    setFault(next)
    if (reduced) return setStep(STEPS.length - 1)
    const go = (i) => {
      setStep(i)
      if (i < STEPS.length - 1) {
        timer.current = setTimeout(() => go(i + 1), i === FAULTS[next].at ? 1300 : 450)
      }
    }
    go(0)
  }

  return (
    <div className="trace">
      <div className="faults" role="group" aria-label="Choose what goes wrong">
        {Object.entries(FAULTS).map(([id, { label }]) => (
          <button key={id} type="button" aria-pressed={fault === id} onClick={() => run(id)}>{label}</button>
        ))}
      </div>
      <ol>
        {STEPS.map((s, i) => {
          const failed = f.at === i
          const last = i === STEPS.length - 1
          return (
            <li key={s.name} className={`${i <= step ? 'on' : ''} ${failed ? 'fault' : ''}`}>
              <span className="node" aria-hidden="true" />
              <h3>{s.name}{failed && <em>{f.label}</em>}</h3>
              <p>{failed ? f.text : last && f.end ? f.end : s.ok}</p>
            </li>
          )
        })}
      </ol>
      <p className="note">A simplified model of how I approach a request, not the internals of any client's system.</p>
    </div>
  )
}
