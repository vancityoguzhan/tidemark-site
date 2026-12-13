import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type TouchEvent,
} from "react";
import "./tidemark.css";

interface ExecutivePillar {
  id: string;
  label: string;
  headline: string;
  copy: string;
}

const SHIFT_PILLARS: ExecutivePillar[] = [
  {
    id: "shift-what",
    label: "What it does",
    headline: "Turns complex hotel rosters into workable weeks.",
    copy: "Brings staffing needs, qualifications, approved time off, and daily hotel demand into one workspace so managers stop holding the entire schedule in their head.",
  },
  {
    id: "shift-how",
    label: "How it works",
    headline: "Searches the combinations. Leaves judgment to you.",
    copy: "Mathematical scheduling tests combinations against your coverage, hours, and rest rules, then surfaces any remaining trade-offs clearly before you publish.",
  },
  {
    id: "shift-result",
    label: "What it delivers",
    headline: "Balanced schedules, ready to share with the team.",
    copy: "Managers review with clarity, keep key assignments protected across changes, and export clean Excel schedules and team views without manual reformatting.",
  },
];

const INCIDENT_PILLARS: ExecutivePillar[] = [
  {
    id: "incident-what",
    label: "What it does",
    headline: "Turns rough shift notes into clear operational records.",
    copy: "Captures what happened on shift and structures fragmented notes into a factual report for leadership and the incoming team.",
  },
  {
    id: "incident-how",
    label: "How it works",
    headline: "Privacy-first drafting guided by hospitality checklists.",
    copy: "Masks personal names and contact details locally in your browser before drafting, prompts for missing facts, and keeps every line under your review.",
  },
  {
    id: "incident-result",
    label: "What it delivers",
    headline: "Consistent handovers ready to sign off and export.",
    copy: "Produces clean PDF and editable Word documents with private details restored only on your device, giving the next manager the complete picture.",
  },
];

const SHIFT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const SHIFT_ROSTER_MOTION: Array<{
  role: string;
  hours: string;
  cells: Array<"AM" | "PM" | "MID" | "GY" | "OFF">;
}> = [
  { role: "Management", hours: "40h", cells: ["OFF", "AM", "AM", "AM", "AM", "AM", "OFF"] },
  { role: "Front Desk · AM", hours: "40h", cells: ["AM", "AM", "OFF", "OFF", "AM", "AM", "AM"] },
  { role: "Front Desk · PM", hours: "40h", cells: ["PM", "PM", "PM", "OFF", "OFF", "PM", "PM"] },
  { role: "Guest Services", hours: "40h", cells: ["MID", "OFF", "OFF", "MID", "MID", "MID", "MID"] },
  { role: "Night Audit", hours: "40h", cells: ["GY", "GY", "GY", "GY", "GY", "OFF", "OFF"] },
];

const SHIFT_FORECAST_BARS = [
  { day: "Sun", occ: 68, peak: false },
  { day: "Mon", occ: 72, peak: false },
  { day: "Tue", occ: 76, peak: false },
  { day: "Wed", occ: 81, peak: false },
  { day: "Thu", occ: 86, peak: true },
  { day: "Fri", occ: 92, peak: true },
  { day: "Sat", occ: 94, peak: true },
];

function useInViewOnce<T extends HTMLElement>(threshold = 0.16) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

function FrontDeskHeroFilm() {
  const filmRef = useRef<HTMLVideoElement>(null);
  const userPausedRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = filmRef.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    const canAutoplay = () => !motion.matches && !connection?.saveData;

    if (canAutoplay()) {
      void video.play().catch(() => {});
    }
    const handleMotionChange = () => {
      if (motion.matches) video.pause();
    };
    motion.addEventListener("change", handleMotionChange);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          video.pause();
        } else if (!userPausedRef.current && canAutoplay() && video.paused) {
          void video.play().catch(() => {});
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(video);
    return () => {
      motion.removeEventListener("change", handleMotionChange);
      observer.disconnect();
      video.pause();
    };
  }, []);

  return (
    <>
      <video
        ref={filmRef}
        className="heroVideo"
        muted
        loop
        playsInline
        preload="none"
        src="/film/front-desk.mp4"
        poster="/film/front-desk.jpg"
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <button
        className="heroFilmControl"
        type="button"
        onClick={() => {
          const video = filmRef.current;
          if (!video) return;
          if (video.paused) {
            userPausedRef.current = false;
            void video.play().catch(() => {});
          } else {
            userPausedRef.current = true;
            video.pause();
          }
        }}
      >
        <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
        {playing ? "Pause film" : "Play film"}
      </button>
    </>
  );
}

function ShiftMotionGraphic({
  activeIdx,
  inView,
  onSwipe,
}: {
  activeIdx: number;
  inView: boolean;
  onSwipe: (dir: 1 | -1) => void;
}) {
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (!touchStart.current) return;
    const touch = event.changedTouches[0];
    if (!touch) {
      touchStart.current = null;
      return;
    }
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      onSwipe(dx < 0 ? 1 : -1);
    }
  }

  return (
    <div
      className="uiCanvas shiftUiCanvas"
      data-inview={inView}
      aria-hidden="true"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="shiftChrome">
        <div className="shiftBrandMark">
          <span className="shiftWaveIcon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 8c4-3.5 14-3.5 18 0M3 13c4-3.5 14-3.5 18 0M3 18c4-3.5 14-3.5 18 0"
                stroke="#182741"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <strong>TideMark</strong>
          <span className="shiftDivider">|</span>
          <span>Shift</span>
        </div>
        <div className="shiftChromeRight">
          <span className="shiftDeptLabel">Front Desk</span>
          <span className="shiftStateDot" data-state={activeIdx}>
            {activeIdx === 0
              ? "Weekly schedule"
              : activeIdx === 1
                ? "Rules & search"
                : "Ready to share"}
          </span>
        </div>
      </div>

      <div className="shiftBody" key={activeIdx}>
        {activeIdx === 0 && (
          <div className="shiftViewRoster">
            <div className="shiftSummaryStrip">
              <span>Coverage aligned</span>
              <span>Consecutive rest</span>
              <span>Weekly hours balanced</span>
            </div>
            <div className="shiftGridHead">
              <span>Role group</span>
              {SHIFT_DAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
              <span>Hours</span>
            </div>
            <div className="shiftGridRows">
              {SHIFT_ROSTER_MOTION.map((row, rIdx) => (
                <div
                  key={row.role}
                  className="shiftGridRow"
                  style={{ animationDelay: `${rIdx * 55}ms` }}
                >
                  <span className="shiftRowRole">{row.role}</span>
                  {row.cells.map((code, cIdx) => (
                    <span
                      key={cIdx}
                      className="shiftChip"
                      data-code={code}
                      style={{
                        animationDelay: `${rIdx * 45 + cIdx * 28}ms`,
                      }}
                    >
                      {code === "OFF" ? "Off" : code}
                    </span>
                  ))}
                  <span className="shiftRowHours">{row.hours}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeIdx === 1 && (
          <div className="shiftViewEngine">
            <div className="engineFlow">
              <div className="engineInputs">
                <div className="engineCard" style={{ animationDelay: "0ms" }}>
                  <strong>Staffing needs</strong>
                  <span>Role targets by shift and day</span>
                </div>
                <div className="engineCard" style={{ animationDelay: "70ms" }}>
                  <strong>Availability &amp; time off</strong>
                  <span>Approved leave, limits, preferences</span>
                </div>
                <div className="engineCard" style={{ animationDelay: "140ms" }}>
                  <strong>Hours &amp; rest rules</strong>
                  <span>Weekly targets, turnaround, streaks</span>
                </div>
              </div>

              <div className="engineCore">
                <div className="engineNode">
                  <span className="enginePulse" />
                  <strong>Combination search</strong>
                  <span>Evaluates rules &amp; priorities</span>
                </div>
              </div>

              <div className="engineOutputs">
                <div className="engineResultCard" style={{ animationDelay: "160ms" }}>
                  <strong>Coverage check</strong>
                  <span>Open gaps surfaced immediately</span>
                </div>
                <div className="engineResultCard" style={{ animationDelay: "230ms" }}>
                  <strong>Trade-off review</strong>
                  <span>Split breaks &amp; preferences flagged</span>
                </div>
                <div className="engineResultCard" style={{ animationDelay: "300ms" }}>
                  <strong>Manager sign-off</strong>
                  <span>Pin key shifts before publishing</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeIdx === 2 && (
          <div className="shiftViewDeliver">
            <div className="forecastPanel">
              <div className="forecastHead">
                <strong>Hotel activity &amp; forecast</strong>
                <span>Occupancy &amp; arrivals aligned to coverage</span>
              </div>
              <div className="forecastBars">
                {SHIFT_FORECAST_BARS.map((bar, i) => (
                  <div key={bar.day} className="forecastCol">
                    <span className="forecastVal">{bar.occ}%</span>
                    <div className="forecastTrack">
                      <span
                        className="forecastFill"
                        data-peak={bar.peak}
                        style={{
                          height: `${bar.occ}%`,
                          animationDelay: `${i * 55}ms`,
                        }}
                      />
                    </div>
                    <span className="forecastDay">{bar.day}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="deliverStrip">
              <div className="deliverItem" style={{ animationDelay: "120ms" }}>
                <strong>Excel workbook</strong>
                <span>Dated shifts, role counts, forecast rows</span>
              </div>
              <div className="deliverItem" style={{ animationDelay: "200ms" }}>
                <strong>Team view</strong>
                <span>Clear personal schedules &amp; calendar feed</span>
              </div>
              <div className="deliverItem" style={{ animationDelay: "280ms" }}>
                <strong>Protected drafts</strong>
                <span>Keep key assignments across rebuilds</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function IncidentMotionGraphic({
  activeIdx,
  inView,
  onSwipe,
}: {
  activeIdx: number;
  inView: boolean;
  onSwipe: (dir: 1 | -1) => void;
}) {
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const steps = [
    "1 Notes & privacy",
    "2 Checklist",
    "3 Draft & review",
    "4 Export",
  ];
  const activeStep = activeIdx === 0 ? 0 : activeIdx === 1 ? 1 : 3;

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (!touchStart.current) return;
    const touch = event.changedTouches[0];
    if (!touch) {
      touchStart.current = null;
      return;
    }
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      onSwipe(dx < 0 ? 1 : -1);
    }
  }

  return (
    <div
      className="uiCanvas incidentUiCanvas"
      data-inview={inView}
      aria-hidden="true"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="incidentChrome">
        <div className="incidentBrandMark">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 8c4-3.5 14-3.5 18 0M3 13c4-3.5 14-3.5 18 0M3 18c4-3.5 14-3.5 18 0"
              stroke="#e7bc7d"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <strong>TideMark</strong>
          <span>Incident</span>
        </div>
        <span className="incidentPrivacyPill">
          <i /> Private · Runs in your browser
        </span>
      </div>

      <div className="incidentStepBar">
        {steps.map((label, i) => (
          <span
            key={label}
            data-current={i === activeStep}
            data-done={i < activeStep}
          >
            {label}
          </span>
        ))}
      </div>

      <div className="incidentBody" key={activeIdx}>
        {activeIdx === 0 && (
          <div className="incidentTransform">
            <div className="incidentCard">
              <span className="incCardTitle">Shift notes or voice dictation</span>
              <div className="noteLines">
                <i style={{ width: "92%", animationDelay: "0ms" }} />
                <i style={{ width: "78%", animationDelay: "70ms" }} />
                <i style={{ width: "86%", animationDelay: "140ms" }} />
                <i style={{ width: "64%", animationDelay: "210ms" }} />
              </div>
            </div>

            <div className="incidentArrow" aria-hidden="true">
              →
            </div>

            <div className="incidentCard incidentStructured">
              <span className="incCardTitle">Structured incident record</span>
              <div className="structuredRows">
                <div style={{ animationDelay: "120ms" }}>
                  <strong>Timeline</strong>
                  <span>Sequence ordered clearly</span>
                </div>
                <div style={{ animationDelay: "190ms" }}>
                  <strong>Facts vs. reports</strong>
                  <span>Observed details separated</span>
                </div>
                <div style={{ animationDelay: "260ms" }}>
                  <strong>Actions taken</strong>
                  <span>Ready for leadership review</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeIdx === 1 && (
          <div className="incidentPrivacyStage">
            <div className="incidentCard">
              <span className="incCardTitle">Protected on-device preview</span>
              <div className="maskPreviewLines">
                <p>
                  Reported by <mark>[PERSON_1]</mark> at front desk.
                </p>
                <p>
                  Contact noted as <mark>[PHONE_1]</mark> for follow-up.
                </p>
                <p>
                  Property details <mark>[PROPERTY_1]</mark> kept local.
                </p>
              </div>
              <span className="incSubNote">
                Personal details stay on your device before drafting.
              </span>
            </div>

            <div className="incidentCard">
              <span className="incCardTitle">Hospitality checklist</span>
              <ul className="checklistMotion">
                <li style={{ animationDelay: "80ms" }}>
                  <span>✓</span> Exact time and location confirmed
                </li>
                <li style={{ animationDelay: "160ms" }}>
                  <span>✓</span> Immediate response documented
                </li>
                <li style={{ animationDelay: "240ms" }}>
                  <span>?</span> Follow-up prompt for missing detail
                </li>
              </ul>
            </div>
          </div>
        )}

        {activeIdx === 2 && (
          <div className="incidentExportStage">
            <div className="incidentDocSheet">
              <div className="docHeaderBar">
                <strong>Property Letterhead</strong>
                <span>Reviewed &amp; signed off</span>
              </div>
              <div className="docLines">
                <i style={{ width: "42%" }} />
                <i style={{ width: "95%" }} />
                <i style={{ width: "88%" }} />
                <i style={{ width: "74%" }} />
              </div>
              <div className="docRestoreNote">
                Masked details restored locally on your device upon export.
              </div>
            </div>

            <div className="exportFormatRow">
              <div className="exportCard" style={{ animationDelay: "120ms" }}>
                <strong>PDF report</strong>
                <span>Print-ready handover copy</span>
              </div>
              <div className="exportCard" style={{ animationDelay: "200ms" }}>
                <strong>Word (.docx)</strong>
                <span>Editable operational archive</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ShiftOverview() {
  const [activeIdx, setActiveIdx] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const { ref: sectionRef, visible } = useInViewOnce<HTMLElement>(0.14);

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let next = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      next = (index + 1) % SHIFT_PILLARS.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      next = (index - 1 + SHIFT_PILLARS.length) % SHIFT_PILLARS.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = SHIFT_PILLARS.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    setActiveIdx(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <section
      ref={sectionRef}
      className="shiftSection revealSection"
      data-visible={visible}
      id="fshift"
      aria-labelledby="shift-heading"
    >
      <div className="wrap">
        <div className="sectionIntroSplit revealItem">
          <h2 id="shift-heading">TideMark Shift</h2>
          <p>
            Staff scheduling built for hotel departments. Balance coverage,
            availability, time off, and rest rules without rebuilding the week
            in spreadsheets.
          </p>
        </div>

        <div className="productShowcase">
          <div
            className="pillarTabList revealItem"
            role="tablist"
            aria-label="TideMark Shift overview"
          >
            {SHIFT_PILLARS.map((pillar, i) => (
              <button
                key={pillar.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={pillar.id}
                type="button"
                role="tab"
                className="pillarTab darkTab"
                aria-selected={activeIdx === i}
                aria-controls="shift-motion-panel"
                tabIndex={activeIdx === i ? 0 : -1}
                onClick={() => setActiveIdx(i)}
                onKeyDown={(e) => handleTabKeyDown(e, i)}
              >
                <span className="pillarMeta">{pillar.label}</span>
                <strong>{pillar.headline}</strong>
                <span className="pillarCopy">{pillar.copy}</span>
              </button>
            ))}
          </div>

          <div
            id="shift-motion-panel"
            role="tabpanel"
            aria-labelledby={SHIFT_PILLARS[activeIdx].id}
            className="productStage revealStage"
          >
            <ShiftMotionGraphic
              activeIdx={activeIdx}
              inView={visible}
              onSwipe={(dir) =>
                setActiveIdx(
                  (prev) => (prev + dir + SHIFT_PILLARS.length) % SHIFT_PILLARS.length,
                )
              }
            />
          </div>
        </div>

        <div className="sectionActionRow revealItem">
          <a className="btnPrimary btnLight" href="#fcontact">
            Request a Shift walkthrough <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

function PropertyInterlude() {
  return (
    <figure className="propertyInterlude">
      <img
        src="/film/peak-arrivals.jpg"
        alt="Front desk colleagues welcoming arriving guests in a sunlit coastal hotel lobby"
        width={1280}
        height={720}
        loading="lazy"
        decoding="async"
      />
      <figcaption>
        <div className="wrap">
          Built for the decisions that happen before guests reach the desk.
        </div>
      </figcaption>
    </figure>
  );
}

function IncidentOverview() {
  const [activeIdx, setActiveIdx] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const { ref: sectionRef, visible } = useInViewOnce<HTMLElement>(0.14);

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let next = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      next = (index + 1) % INCIDENT_PILLARS.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      next = (index - 1 + INCIDENT_PILLARS.length) % INCIDENT_PILLARS.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = INCIDENT_PILLARS.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    setActiveIdx(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <section
      ref={sectionRef}
      className="incidentSection revealSection"
      data-visible={visible}
      id="fincident"
      aria-labelledby="incident-heading"
    >
      <div className="wrap">
        <div className="sectionIntroSplit revealItem">
          <h2 id="incident-heading">TideMark Incident</h2>
          <p>
            Structured incident reporting for hotel teams. Turn rough shift
            notes into clear, privacy-safe handovers while details are still
            fresh.
          </p>
        </div>

        <div className="productShowcase">
          <div
            className="pillarTabList revealItem"
            role="tablist"
            aria-label="TideMark Incident overview"
          >
            {INCIDENT_PILLARS.map((pillar, i) => (
              <button
                key={pillar.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={pillar.id}
                type="button"
                role="tab"
                className="pillarTab lightTab"
                aria-selected={activeIdx === i}
                aria-controls="incident-motion-panel"
                tabIndex={activeIdx === i ? 0 : -1}
                onClick={() => setActiveIdx(i)}
                onKeyDown={(e) => handleTabKeyDown(e, i)}
              >
                <span className="pillarMetaLight">{pillar.label}</span>
                <strong>{pillar.headline}</strong>
                <span className="pillarCopyLight">{pillar.copy}</span>
              </button>
            ))}
          </div>

          <div
            id="incident-motion-panel"
            role="tabpanel"
            aria-labelledby={INCIDENT_PILLARS[activeIdx].id}
            className="productStage revealStage"
          >
            <IncidentMotionGraphic
              activeIdx={activeIdx}
              inView={visible}
              onSwipe={(dir) =>
                setActiveIdx(
                  (prev) =>
                    (prev + dir + INCIDENT_PILLARS.length) % INCIDENT_PILLARS.length,
                )
              }
            />
          </div>
        </div>

        <div className="sectionActionRow revealItem">
          <a
            className="btnPrimary btnForest"
            href="https://incident.gettidemark.com"
          >
            Open TideMark Incident <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  );
}

function FounderNote() {
  const { ref: sectionRef, visible } = useInViewOnce<HTMLElement>(0.18);

  return (
    <section
      ref={sectionRef}
      className="founderSection revealSection"
      data-visible={visible}
      id="fstory"
      aria-labelledby="founder-heading"
    >
      <div className="wrap founderGrid">
        <figure className="founderPortrait revealStage">
          <img
            src="/oguzhan-gur.jpg"
            alt="Oguzhan Gur, founder of TideMark"
            width={768}
            height={1024}
            loading="lazy"
            decoding="async"
          />
        </figure>
        <div className="founderCopy revealItem">
          <h2 id="founder-heading">Built from hotel operations.</h2>
          <p>
            TideMark is created by Oguzhan Gur in British Columbia. Shift has
            run in live hotel operations for more than six months, built to
            remove repetitive mental workload while keeping every operational
            decision with the manager.
          </p>
          <a
            className="founderLink"
            href="https://www.linkedin.com/in/oguzhangur"
            target="_blank"
            rel="noopener noreferrer"
          >
            Oguzhan Gur · Founder on LinkedIn <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  );
}

function ContactSection() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const feedbackRef = useRef<HTMLDivElement>(null);
  const { ref: sectionRef, visible } = useInViewOnce<HTMLElement>(0.16);

  useEffect(() => {
    if (status === "sent" || status === "error") {
      feedbackRef.current?.focus({ preventScroll: true });
    }
  }, [status]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const body = new FormData(event.currentTarget);
    setStatus("sending");
    try {
      const response = await fetch(
        import.meta.env.VITE_FORMSPREE_URL ?? "https://formspree.io/f/xlgadqyd",
        {
          method: "POST",
          body,
          headers: { Accept: "application/json" },
        },
      );
      setStatus(response.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section
      ref={sectionRef}
      className="contactSection revealSection"
      data-visible={visible}
      id="fcontact"
      aria-labelledby="contact-heading"
    >
      <div className="wrap contactGrid">
        <div className="contactIntro revealItem">
          <h2 id="contact-heading">See how TideMark fits your property.</h2>
          <p>
            Share your team size and which tool you want to explore. I will
            follow up personally to arrange a brief walkthrough.
          </p>
          <p className="contactDirectNote">
            Goes straight to Oguzhan in British Columbia. No automated sales
            sequences.
          </p>
        </div>

        <div className="contactFormCard revealStage">
          {status === "sent" ? (
            <div
              ref={feedbackRef}
              tabIndex={-1}
              role="status"
              className="formConfirmation"
            >
              <h3>Request received. I will be in touch soon.</h3>
              <p>
                Thank you for reaching out. I will reply to the email you shared
                to arrange a brief walkthrough.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} aria-label="Request a walkthrough">
              <input
                type="hidden"
                name="_subject"
                value="TideMark walkthrough request"
              />
              <input
                type="text"
                name="_gotcha"
                tabIndex={-1}
                autoComplete="off"
                hidden
              />

              <div className="fieldGroup">
                <label htmlFor="contact-name">Your name</label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                />
              </div>

              <div className="fieldGroup">
                <label htmlFor="contact-email">Work email</label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                />
              </div>

              <div className="fieldGroup">
                <label htmlFor="contact-interest">Product focus</label>
                <select
                  id="contact-interest"
                  name="interest"
                  defaultValue="Both products"
                >
                  <option value="Both products">Both products</option>
                  <option value="TideMark Shift">TideMark Shift</option>
                  <option value="TideMark Incident">TideMark Incident</option>
                </select>
              </div>

              <div className="fieldGroup">
                <label htmlFor="contact-goal">
                  About your property{" "}
                  <span className="optionalTag">(optional)</span>
                </label>
                <textarea id="contact-goal" name="setup_goal" rows={3} />
              </div>

              <button
                type="submit"
                className="btnPrimary btnForest btnFull"
                aria-busy={status === "sending"}
              >
                {status === "sending"
                  ? "Sending request…"
                  : "Request a walkthrough"}
              </button>

              {status === "error" && (
                <div
                  ref={feedbackRef}
                  role="alert"
                  tabIndex={-1}
                  className="formErrorAlert"
                >
                  Your message could not be sent right now, and your entries are
                  still here. Please try again or{" "}
                  <a
                    href="https://www.linkedin.com/in/oguzhangur"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    message Oguzhan on LinkedIn
                  </a>
                  .
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export default function TideMark() {
  const [scrolled, setScrolled] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    if (meta) {
      meta.content = scrolled ? "#f5f3ec" : "#0c1d1f";
    }
  }, [scrolled]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    let observer: IntersectionObserver | null = null;
    if (sentinel && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => setScrolled(!entry.isIntersecting),
        { threshold: 0 },
      );
      observer.observe(sentinel);
    }

    const nativeScrollTimeline =
      typeof CSS !== "undefined" &&
      CSS.supports("animation-timeline", "scroll()");

    if (nativeScrollTimeline && observer) {
      return () => observer?.disconnect();
    }

    let maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (!observer) setScrolled(y > 36);
      if (!nativeScrollTimeline && progressRef.current) {
        const ratio = Math.min(1, Math.max(0, y / maxScroll));
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    const onResize = () => {
      maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      onScroll();
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      observer?.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div id="top" className="tmSite">
      <div ref={sentinelRef} className="scrollSentinel" aria-hidden="true" />
      <a className="skipLink" href="#main">
        Skip to content
      </a>

      <header className="tmHeader" data-scrolled={scrolled}>
        <div className="wrap tmHeaderInner">
          <a className="tmWordmark" href="#top">
            TideMark
          </a>
          <nav aria-label="Main navigation">
            <a href="#fshift">Shift</a>
            <a href="#fincident">Incident</a>
            <a href="#fstory">Founder</a>
          </nav>
          <a className="tmNavCta" href="#fcontact">
            Book a walkthrough
          </a>
        </div>
        <div className="scrollProgressTrack" aria-hidden="true">
          <div ref={progressRef} className="scrollProgressFill" />
        </div>
      </header>

      <main id="main">
        <section className="heroOpening" aria-labelledby="hero-heading">
          <FrontDeskHeroFilm />
          <div className="wrap heroContent">
            <h1 id="hero-heading">
              Operational software for the people who run hotels.
            </h1>
            <p>
              Two focused tools built from hotel operations: TideMark Shift for
              team scheduling, and TideMark Incident for clear shift reporting.
            </p>
            <a className="btnPrimary btnLight" href="#fshift">
              Explore the products <span aria-hidden="true">↓</span>
            </a>
          </div>
        </section>

        <ShiftOverview />
        <PropertyInterlude />
        <IncidentOverview />
        <FounderNote />
        <ContactSection />
      </main>

      <footer className="tmFooter">
        <div className="wrap tmFooterInner">
          <a className="tmWordmark" href="#top">
            TideMark
          </a>
          <span>British Columbia, Canada</span>
          <a href="/photography/credits.txt">Visual credits</a>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
