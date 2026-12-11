import { motion } from 'motion/react';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { EASE_OUT } from '../../motion/presets';
import './LandingPage.css';

interface LandingPageProps {
  onReplayIntro: () => void;
  onEnterApp?: () => void;
  logoRevealed?: boolean;
}

const DAYS = Array.from({ length: 14 }, (_, i) => i + 2);

const HERO_PEOPLE: Array<{ name: string; sub: string; seq: string }> = [
  { name: 'Aarav', sub: 'Kora, all processes', seq: 'WWWOWWWWWWOWWW' },
  { name: 'Isha', sub: 'Nila, support', seq: 'WWHWWWOWWWWWWO' },
  { name: 'Dev', sub: 'Nila, NDR', seq: 'WWHWWWOWWWWWWO' },
  { name: 'Meera', sub: 'Vela, all processes', seq: 'WWHWOWWWWOWWWW' },
  { name: 'Sana', sub: 'Floater, also Kora', seq: 'WOWWWWWOWWWWCW' },
];

const VIEWS_DATA = [
  {
    name: 'Company',
    desc: 'The whole month for every person, grouped by pod. Gaps are marked on the date header so nothing hides inside a long grid.',
  },
  {
    name: 'Pod',
    desc: 'One pod lead’s team. See who is working, who is off, and which of their brands are thin.',
  },
  {
    name: 'Brand',
    desc: 'Daily coverage bars for each process, required against actual, with the people assigned.',
  },
  {
    name: 'Process',
    desc: 'Staffing and working pattern for one process, including shared processes with two or more people.',
  },
  {
    name: 'Employee',
    desc: 'A personal calendar: working days, offs, holidays, approved leave, and the decision log behind each.',
  },
];

const MINI_PATTERNS = [
  [3, 7, 1],
  [5, 2, 6],
  [9, 4, 3],
  [2, 8, 5],
  [6, 1, 9],
];

const TAPE_ROWS: Array<{
  label: string;
  req: string;
  cell: (i: number) => [number, string];
}> = [
  { label: 'Kora', req: '1 / 1', cell: () => [1, '1'] },
  {
    label: 'Nila support',
    req: '2 / 2',
    cell: (i) => (i === 6 || i === 13 || i === 2 ? [0, ''] : i === 9 ? [2, '1'] : [1, '2']),
  },
  {
    label: 'Vela retention',
    req: '1 / 1',
    cell: (i) => (i === 2 ? [0, ''] : i === 4 ? [3, '0'] : [1, '1']),
  },
];

export function LandingPage({
  onReplayIntro,
  onEnterApp,
  logoRevealed = true,
}: LandingPageProps) {
  const handleAppClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onEnterApp) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    onEnterApp();
  };
  const [gridState, setGridState] = useState<string[][]>(() => HERO_PEOPLE.map((p) => p.seq.split('')));
  const [flashCell, setFlashCell] = useState<string | null>(null);
  const [showBackups, setShowBackups] = useState(false);
  const [caption, setCaption] = useState(
    'Roster generated. Aarav’s offs on <b>5</b> and <b>12 Mar</b> are covered by Sana, who is also assigned to Kora.',
  );
  const [captionSw, setCaptionSw] = useState(false);

  const [tapeIn, setTapeIn] = useState(false);
  const tapeRef = useRef<HTMLDivElement>(null);

  const [activeViewIdx, setActiveViewIdx] = useState(0);
  const segRef = useRef<HTMLDivElement>(null);
  const [thumbStyle, setThumbStyle] = useState<{ width: number; x: number }>({ width: 88, x: 0 });

  const calRef = useRef<HTMLDivElement>(null);
  const [sweepWidth, setSweepWidth] = useState(330);

  // Hero animated loop
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alive = true;
    const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

    const say = (html: string) => {
      if (!alive) return;
      setCaptionSw(true);
      window.setTimeout(() => {
        if (!alive) return;
        setCaption(html);
        setCaptionSw(false);
      }, 220);
    };

    const setStatus = (r: number, i: number, s: string) => {
      if (!alive) return;
      setGridState((prev) => {
        const next = prev.map((row) => [...row]);
        next[r][i] = s;
        return next;
      });
      setFlashCell(`${r}-${i}-${Date.now()}`);
    };

    if (reduce) {
      const next = HERO_PEOPLE.map((p) => p.seq.split(''));
      next[0][7] = 'L';
      next[4][7] = 'W';
      next[4][8] = 'O';
      setGridState(next);
      setCaption('Fixed. Sana works 9 Mar and takes 10 Mar off. Kora is covered every day.');
      return;
    }

    const runLoop = async () => {
      while (alive) {
        setGridState(HERO_PEOPLE.map((p) => p.seq.split('')));
        setShowBackups(false);
        say('Roster generated. Aarav’s offs on <b>5</b> and <b>12 Mar</b> are covered by Sana, who is also assigned to Kora.');
        await sleep(4200);
        if (!alive) break;
        say('Leave approved for <b>Aarav</b> on <b>9 Mar</b>.');
        await sleep(1400);
        if (!alive) break;
        setStatus(0, 7, 'L');
        await sleep(900);
        if (!alive) break;
        say('<b>Error.</b> Kora has nobody on 9 Mar. Aarav is on leave and Sana has her weekly off. Kora has one person on the roster for all processes.');
        await sleep(3800);
        if (!alive) break;
        setShowBackups(true);
        say('Ranked backups. Anyone who would open a new gap is crossed out.');
        await sleep(3800);
        if (!alive) break;
        say('Applying backup 1.');
        setStatus(4, 7, 'W');
        await sleep(500);
        if (!alive) break;
        setStatus(4, 8, 'O');
        await sleep(700);
        if (!alive) break;
        say('Fixed. Sana works 9 Mar and takes 10 Mar off. Kora is covered every day and no new gap was created.');
        await sleep(5000);
      }
    };

    void runLoop();
    return () => {
      alive = false;
    };
  }, []);

  // Tape intersection observer
  useEffect(() => {
    const el = tapeRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setTapeIn(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Calendar sweep width
  useEffect(() => {
    const updateSweep = () => {
      const g = calRef.current?.querySelector('.g') as HTMLElement | null;
      if (g) setSweepWidth(Math.max(200, g.offsetWidth - 112));
    };
    updateSweep();
    window.addEventListener('resize', updateSweep);
    return () => window.removeEventListener('resize', updateSweep);
  }, []);

  // Segmented thumb position
  useEffect(() => {
    const updateThumb = () => {
      const seg = segRef.current;
      if (!seg) return;
      const buttons = seg.querySelectorAll('button');
      const btn = buttons[activeViewIdx] as HTMLElement | undefined;
      if (btn) {
        setThumbStyle({ width: btn.offsetWidth, x: btn.offsetLeft - 3 });
      }
    };
    updateThumb();
    document.fonts?.ready.then(updateThumb);
    window.addEventListener('resize', updateThumb);
    return () => window.removeEventListener('resize', updateThumb);
  }, [activeViewIdx]);

  const handleSelectView = (idx: number) => {
    setActiveViewIdx(idx);
  };

  const hasKoraGap = gridState[0][7] === 'L' && gridState[4][7] !== 'W';
  const koraCoverage = DAYS.map((_, i) => (i === 7 && hasKoraGap ? 0 : 1));
  const errorCount = koraCoverage.filter((v) => v < 1).length;
  const coveredCount = 14 - errorCount;

  const ishaSchedule = 'WWHWWWOWWWWWWO'.split('');
  const closedDays = [2, 6, 13];

  return (
    <motion.div
      className="covrd-landing-scroll"
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_OUT }}
    >
      <div className="covrd-landing">
        <div className="wrap">
          <nav>
            <a
              className={`logo ${logoRevealed ? 'is-revealed' : 'is-hidden'}`}
              href="#top"
              aria-label="COVRD home"
            >
              <i><b /><b /><b /><b /><b /><b /><b /><b /><b /></i>
              <span>COVRD</span>
            </a>
            <div className="links">
              <a href="#how">How it works</a>
              <a href="#cover">Coverage</a>
              <a href="#views">Views</a>
              <a href="#features">Features</a>
              <button
                type="button"
                onClick={onReplayIntro}
                style={{ color: 'var(--t2)', fontSize: 13 }}
              >
                Replay intro
              </button>
              <a className="btn p" href="/app" onClick={handleAppClick}>
                Open the live app
              </a>
            </div>
          </nav>

          <header className="hero" id="top">
            <div>
              <h1>A roster that never hides a gap.</h1>
              <p className="lead">
                Plan monthly schedules for 30+ people across 20+ brands. Every uncovered day is
                flagged, explained in plain English, and comes with a fix you can apply in one click.
              </p>
              <div className="cta">
                <a className="btn p" href="/app" onClick={handleAppClick}>
                  Open the live app
                </a>
                <a className="btn g" href="#how">
                  See how it works
                </a>
              </div>
              <div className="facts">
                <div><b className="m">34</b>specialists</div>
                <div><b className="m">5</b>pods</div>
                <div><b className="m">0</b>silent gaps</div>
              </div>
            </div>

            <div
              className="win"
              role="img"
              aria-label="Animated demo: leave is added for the only person on a brand, a coverage gap appears, and a backup is applied to close it."
            >
              <div className="bar m">
                <span>March 2026, draft · COVRD</span>
                <div className="sum">
                  <span>
                    errors{' '}
                    <span className="roll">
                      <span key={errorCount}>{errorCount}</span>
                    </span>
                  </span>
                  <span>
                    Kora covered{' '}
                    <span className="roll">
                      <span key={coveredCount}>{coveredCount}</span>
                    </span>
                    /14
                  </span>
                </div>
              </div>

              <div className="scroll">
                <div className="g">
                  <div />
                  {DAYS.map((d) => (
                    <div key={d} className="dh m">{d}</div>
                  ))}
                  {HERO_PEOPLE.map((person, r) => (
                    <div key={person.name} style={{ display: 'contents' }}>
                      <div className="nm">
                        {person.name}
                        <small>{person.sub}</small>
                      </div>
                      {gridState[r].map((s, i) => {
                        const isFlashing = flashCell?.startsWith(`${r}-${i}-`);
                        return (
                          <div
                            key={`${r}-${i}`}
                            className={`c m ${i === 6 ? 'sun' : ''} ${isFlashing ? 'fl' : ''}`}
                            data-s={s}
                            style={{ '--d': `${(r * 50 + i * 14) / 1000}s` } as CSSProperties}
                          >
                            <span>{s === 'W' ? '' : s}</span>
                          </div>
                        );
                      })}
                    </div>
                  ))}

                  <div className="tl">
                    <b>Kora</b>needs 1 a day
                  </div>
                  {koraCoverage.map((v, i) => (
                    <div
                      key={`t-${i}`}
                      className={`c tc m ${i === 6 ? 'sun' : ''} ${v < 1 ? 'gap' : ''}`}
                      style={{ '--d': `${(5 * 50 + i * 14 + 80) / 1000}s` } as CSSProperties}
                    >
                      {v}
                    </div>
                  ))}
                </div>
              </div>

              <div className={`bk ${showBackups ? 'on' : ''}`}>
                <div>
                  <ol>
                    <li>
                      <b>1</b>
                      <span><b>Sana</b> same brand. Move her off from 9 Mar to 10 Mar. No new gap.</span>
                    </li>
                    <li className="x">
                      <b>2</b>
                      <span>Meera same pod. Would leave Vela uncovered on 9 Mar.</span>
                    </li>
                  </ol>
                </div>
              </div>

              <div className={`cap ${captionSw ? 'sw' : ''}`} dangerouslySetInnerHTML={{ __html: caption }} />
            </div>
          </header>
        </div>

        <section id="how">
          <div className="wrap two">
            <div>
              <h2>A brand’s calendar and a person’s schedule are not the same thing.</h2>
              <p className="sub">
                A process says which days it must be staffed. An employee’s shift says which days they
                work. COVRD keeps them apart, then checks where they meet.
              </p>
              <div className="key">
                <span><i style={{ background: '#2A2A2D' }} />Must be staffed</span>
                <span><i style={{ background: 'var(--dots)', boxShadow: 'inset 0 0 0 1px var(--h)' }} />Process is closed</span>
              </div>
            </div>

            <div className="panel" ref={calRef} style={{ '--sw': `${sweepWidth}px` } as CSSProperties}>
              <div className="g">
                <div />
                {DAYS.map((d) => (
                  <div key={d} className="dh m">{d}</div>
                ))}

                <div className="nm">Nila support<small>calendar: off Sundays and holidays</small></div>
                {DAYS.map((_, i) => (
                  <div key={`cal0-${i}`} className={`c m ${closedDays.includes(i) ? 'nreq' : 'req'}`} style={{ animation: 'none' }}>
                    <span />
                  </div>
                ))}

                <div className="nm">Isha<small>her schedule</small></div>
                {DAYS.map((_, i) => (
                  <div key={`cal1-${i}`} className="c m" data-s={ishaSchedule[i]} style={{ animation: 'none' }}>
                    <span>{ishaSchedule[i]}</span>
                  </div>
                ))}

                <div className="nm">Result<small>required and working</small></div>
                {DAYS.map((_, i) => {
                  const isClosed = closedDays.includes(i);
                  return (
                    <div
                      key={`cal2-${i}`}
                      className={`c m ${isClosed ? 'nreq' : 'req'}`}
                      style={{
                        animation: 'none',
                        ...(isClosed ? {} : { background: '#B4B4B8', color: '#000' }),
                      }}
                    >
                      <span>{isClosed ? '' : '1'}</span>
                    </div>
                  );
                })}
              </div>
              <div className="sweep" />
            </div>
          </div>
        </section>

        <section id="cover">
          <div className="wrap">
            <h2>Coverage reads like a timetable.</h2>
            <p className="sub">
              One bar per day, with required against actual staff. Solid is covered, outlined is short,
              white is nobody at all.
            </p>
            <div className={`panel ${tapeIn ? 'in' : ''}`} ref={tapeRef} style={{ marginTop: 40, overflowX: 'auto' }}>
              {TAPE_ROWS.map((row) => (
                <div key={row.label} className="tp">
                  <div className="tl"><b>{row.label}</b></div>
                  {DAYS.map((_, i) => {
                    const [k, v] = row.cell(i);
                    const cls = k === 2 ? 'lo' : k === 3 ? 'z' : k === 0 ? 'n' : '';
                    return (
                      <div key={i} className="t">
                        <i className={cls} style={{ '--i': i } as CSSProperties}>{v}</i>
                      </div>
                    );
                  })}
                  <div className="rq m">{row.req}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="views">
          <div className="wrap">
            <h2>Five views, one source of truth.</h2>
            <div className="seg" role="tablist" ref={segRef}>
              <div
                className="thumb"
                style={{
                  width: thumbStyle.width,
                  transform: `translateX(${thumbStyle.x}px)`,
                }}
              />
              {VIEWS_DATA.map((v, idx) => (
                <button
                  key={v.name}
                  type="button"
                  role="tab"
                  aria-selected={activeViewIdx === idx}
                  onClick={() => handleSelectView(idx)}
                >
                  {v.name}
                </button>
              ))}
            </div>

            <div className="vw">
              <motion.div
                key={activeViewIdx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
              >
                <h3>{VIEWS_DATA[activeViewIdx].name}</h3>
                <p>{VIEWS_DATA[activeViewIdx].desc}</p>
              </motion.div>
              <div className="mini" aria-hidden="true">
                {['Aarav', 'Isha', 'Dev', 'Meera', 'Sana'].map((name, r) => (
                  <div key={name}>
                    <span>{name}</span>
                    {DAYS.map((_, i) => {
                      const k = (i * MINI_PATTERNS[activeViewIdx][r % 3] + r * (activeViewIdx + 2)) % 5 > 0;
                      return (
                        <i
                          key={i}
                          className={k ? 'k' : ''}
                          style={{ transitionDelay: `${r * 30 + i * 8}ms` }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="features">
          <div className="wrap">
            <h2>Built so you can explain every decision.</h2>
            <div className="fl2">
              <div className="f">
                <h3>Deterministic generation</h3>
                <p>Weekly offs go to the hardest-to-cover people first: one-person brands and 365-day owners. No one works more than 6 days in a row. Same input, same roster, every time.</p>
              </div>
              <div className="f">
                <h3>Instant revalidation</h3>
                <p>Press <code>W</code> <code>O</code> <code>L</code> <code>C</code> <code>H</code> or drag across cells. See the exact coverage change, with <code>Ctrl+Z</code> to undo.</p>
              </div>
              <div className="f">
                <h3>Simulate leave</h3>
                <p>Try an absence before approving it. Backups are ranked same brand, then same pod, then floaters, and never create a second gap.</p>
              </div>
              <div className="f">
                <h3>Why, on everything</h3>
                <p>Every cell and every issue has a Why popover that quotes the engine’s own decision log in plain sentences.</p>
              </div>
              <div className="f">
                <h3>Safe publishing</h3>
                <p>Rosters move from Draft to Pod approved to Published. Errors block publishing unless an owner explicitly overrides.</p>
              </div>
              <div className="f">
                <h3>Yours to configure</h3>
                <p>Add brands, processes, pods, holidays and rules from the Data screens. Press <code>Ctrl+K</code> to jump anywhere, and export to CSV.</p>
              </div>
            </div>
          </div>
        </section>

        <div className="wrap">
          <div className="end" style={{ borderTop: '1px solid var(--h)' }}>
            <h2>Give the only person on a brand a day off, and watch what happens.</h2>
            <div className="cta" style={{ marginTop: 32 }}>
              <a className="btn p" href="/app" onClick={handleAppClick}>
                Open the live app
              </a>
              <a
                className="btn g"
                href="https://github.com/virajthukrul0404-stack/Datastraw-Project"
                target="_blank"
                rel="noreferrer"
              >
                View the source on GitHub
              </a>
            </div>
          </div>
        </div>

        <footer className="wrap">
          <span>COVRD. Deterministic, explainable rostering for operations teams.</span>
          <button type="button" onClick={onReplayIntro} style={{ color: 'var(--t2)' }}>
            Replay intro video
          </button>
        </footer>
      </div>
    </motion.div>
  );
}
