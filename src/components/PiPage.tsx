/* Learn the board: the Raspberry Pi 5, at #pi. Connect it up and watch which part does what as it starts, or go through the parts one by one. */
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { PI_PART, PI_PARTS, PI_PLUGS, PI_START } from '../data/pi';
import { advance, NEW_PI, pressButton, ready, togglePlug, type Pi } from '../state/pi';
import { Boundary, isLoadError } from './Boundary';
import { Icon } from './Icons';
import { PageBar } from './PageBar';

const loadScene = () => import('../scene/PiScene').then(m => { m.forgetFailedBoards(); return m; });
/** How long each step of starting up shows, in milliseconds: long enough to read it. */
const STEP_MS = 2600;

function PiView(props: { selected: string | null; pi: Pi; under: boolean; onPick: (id: string | null) => void }) {
  const [attempt, setAttempt] = useState(0), Scene = useMemo(() => lazy(loadScene), [attempt]), { pi } = props;
  const light = pi.phase === 'off' ? 'off' : pi.phase === 'standby' ? 'red' : pi.phase === 'starting' ? 'busy' : 'green';
  return (
    <Boundary resetKey={attempt} fallback={(error, retry) => (
      <div className="fail" role="alert"><div>
        <p>{isLoadError(error) ? 'The 3D view could not be downloaded. Check the internet connection and try again.' : 'The 3D view stopped working. The lesson beside it still works.'}</p>
        <button type="button" onClick={() => { setAttempt(a => a + 1); retry(); }}>Try again</button>
      </div></div>
    )}>
      <Suspense fallback={<p className="fail" role="status">Unpacking the Raspberry Pi…</p>}>
        <Scene selected={props.selected} plugged={pi} light={light} under={props.under} onPick={props.onPick} />
      </Suspense>
    </Boundary>
  );
}

/** What the student would see on the screen. */
function Screen({ pi }: { pi: Pi }) {
  if (!pi.screen) return <div className="pi-screen none"><p>No screen connected</p></div>;
  if (pi.phase === 'running') return (
    <div className="pi-screen desktop" role="img" aria-label="The screen shows the desktop, with a menu bar and two folders.">
      <div className="pi-menubar"><i /><i /><i /><span>12:00</span></div>
      <div className="pi-icon"><b />Files</div><div className="pi-icon"><b />Projects</div>
    </div>
  );
  const text = pi.phase === 'stuck' ? 'Nothing to start from.\nNo microSD card found.\nStill looking…' : pi.phase === 'starting' && pi.stage >= 3 ? 'Starting Raspberry Pi OS…' : pi.phase === 'starting' ? '' : 'No signal';
  return <div className="pi-screen"><p>{text}</p></div>;
}

/** What is going on, in a sentence or two. */
function status(pi: Pi): string {
  if (pi.phase === 'off') return pi.card && pi.screen && pi.keys ? 'Everything is in place. Connect the power to start it.' : 'The Pi is off. Connect what it needs, with the power last. Or leave something out, and see what happens.';
  if (pi.phase === 'starting') return 'The Pi is starting. Watch the part that lights up on the board.';
  if (pi.phase === 'stuck') return 'The board has power and the processor is awake, but there is no operating system to run. Put the microSD card in.';
  if (pi.phase === 'standby') return 'Shut down safely. The light is red, so the power can come out now. Or press the button to start again.';
  if (ready(pi)) return 'Your Raspberry Pi is running, and you can use it.';
  if (!pi.screen) return 'The Pi is running, but with no screen you cannot see it. Many projects are left to run just like this.';
  return 'The Pi is running, but with no keyboard and mouse you cannot tell it anything.';
}

function MakeItRun({ pi, change, show }: { pi: Pi; change: (f: (pi: Pi) => Pi) => void; show: (part: string) => void }) {
  const at = pi.phase === 'running' ? PI_START.length : pi.phase === 'starting' || pi.phase === 'stuck' ? pi.stage : -1;
  return (
    <>
      <p>An Arduino runs one sketch, the moment it has power. A Raspberry Pi is a whole computer: it has to start an <b>operating system</b> first, and that takes several parts working together.</p>
      <h3>1. Connect it</h3>
      <ul className="pi-plugs">
        {PI_PLUGS.map(p => (
          <li key={p.id}>
            <button type="button" aria-pressed={pi[p.id]} onClick={() => { change(s => togglePlug(s, p.id)); show(p.part); }}>
              <Icon name={pi[p.id] ? 'check' : p.id === 'power' ? 'play' : 'chip'} /><span><b>{p.name}</b><small>{p.why}</small></span><em>{pi[p.id] ? 'Connected' : 'Connect'}</em>
            </button>
          </li>
        ))}
      </ul>
      {pi.notice && <p className="g-tip warn" role="alert">{pi.notice}</p>}
      <h3>2. Watch it start</h3>
      <Screen pi={pi} />
      <p className={ready(pi) ? 'pi-status ok' : 'pi-status'} role="status">{status(pi)}</p>
      <button type="button" className="ghost pi-button" disabled={pi.phase !== 'running' && pi.phase !== 'standby'} onClick={() => { change(pressButton); show('button'); }}>
        {pi.phase === 'standby' ? 'Press the power button to start' : 'Press the power button to shut down'}
      </button>
      <ol className="pi-steps">
        {PI_START.map((s, i) => (
          <li key={s.title} className={i < at ? 'done' : i === at ? (pi.phase === 'stuck' ? 'now stuck' : 'now') : undefined} aria-current={i === at ? 'step' : undefined}>
            <button type="button" onClick={() => show(s.part)}><b>{s.title}</b><span>{s.text}</span></button>
          </li>
        ))}
      </ol>
      <p className="pi-small">This is a simplified picture. A real Pi 5 takes several seconds, and some of these steps overlap.</p>
    </>
  );
}

function Parts({ selected, show }: { selected: string | null; show: (part: string) => void }) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { if (selected) list.current?.querySelector(`[data-row="${selected}"]`)?.scrollIntoView({ block: 'nearest' }); }, [selected]);
  return (
    <div ref={list}>
      <p>Click a dot on the board or a name here to see which part it is.</p>
      {PI_PARTS.map(g => (
        <section key={g.title} className="pi-group">
          <h3>{g.title}</h3>
          <p className="pi-small">{g.note}</p>
          <ul>
            {g.parts.map(p => (
              <li key={p.id} data-row={p.id} className={p.id === selected ? 'on' : undefined}>
                <button type="button" aria-expanded={p.id === selected} onClick={() => show(p.id)}><b>{p.name}</b></button>
                {p.id === selected && <div><p>{p.what}</p><p><b>What it does:</b> {p.role}</p></div>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function PiPage() {
  const [pi, setPi] = useState<Pi>(NEW_PI), [tab, setTab] = useState<'run' | 'parts'>('run'), [picked, setPicked] = useState<string | null>(null), [under, setUnder] = useState(false);
  const main = useRef<HTMLElement>(null), starting = pi.phase === 'starting';
  useEffect(() => { main.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {   // one step at a time, showing the part that is doing the work
    if (!starting) return;
    setPicked(PI_START[pi.stage].part);
    const t = setTimeout(() => setPi(advance), STEP_MS);
    return () => clearTimeout(t);
  }, [starting, pi.stage]);
  const pick = (id: string | null) => { setPicked(id); if (id) setTab('parts'); };
  const part = picked ? PI_PART[picked] : null, step = starting || pi.phase === 'stuck' ? PI_START[pi.stage] : null;
  return (
    <div className="guide-page">
      <a className="skip" href="#pi-main" onClick={e => { e.preventDefault(); main.current?.focus(); }}>Skip to the lesson</a>
      <PageBar here="pi" crumb={<b>Raspberry Pi 5</b>} />
      <div className="pi-body">
        <div className="pi-stage">
          <PiView selected={picked} pi={pi} under={under} onPick={pick} />
          <button type="button" className="ghost pi-flip" aria-pressed={under} onClick={() => setUnder(u => !u)}>{under ? 'See the top' : 'See underneath'}</button>
          {step ? <p className="pi-caption"><b>{step.title}</b>{pi.phase === 'stuck' ? 'There is no card, so there is nothing to start.' : step.text}</p> : part && <p className="pi-caption"><b>{part.name}</b></p>}
        </div>
        <main id="pi-main" className="pi-lesson" ref={main} tabIndex={-1}>
          <h2>Learn the board: Raspberry Pi 5</h2>
          <div className="seg" role="tablist" aria-label="Lesson">
            <button type="button" role="tab" aria-selected={tab === 'run'} onClick={() => setTab('run')}>Make it run</button>
            <button type="button" role="tab" aria-selected={tab === 'parts'} onClick={() => setTab('parts')}>The parts</button>
          </div>
          {tab === 'run' ? <MakeItRun pi={pi} change={setPi} show={setPicked} /> : <Parts selected={picked} show={setPicked} />}
        </main>
      </div>
    </div>
  );
}
