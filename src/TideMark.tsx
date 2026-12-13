import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import example from "./front-desk-example.json";
import "./tidemark.css";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const WEEK_TITLES = [
  "Last week · Mar 1 to 7",
  "This week · Mar 8 to 14",
  "Next week · Mar 15 to 21",
] as const;
const SHORT_DATES = [
  ["Mar 1", "Mar 2", "Mar 3", "Mar 4", "Mar 5", "Mar 6", "Mar 7"],
  ["Mar 8", "Mar 9", "Mar 10", "Mar 11", "Mar 12", "Mar 13", "Mar 14"],
  ["Mar 15", "Mar 16", "Mar 17", "Mar 18", "Mar 19", "Mar 20", "Mar 21"],
] as const;

interface Chapter {
  id: string;
  navLabel: string;
  title: string;
  copy: string;
  detail: string;
  photo: string;
  photoAlt: string;
  floorPlace: string;
  floorPulse: string;
  officeNote: string;
  focusDay: number;
}

const CHAPTERS: Chapter[] = [
  {
    id: "chapter-request",
    navLabel: "Sunday request",
    title: "Two ways to start in Excel. Same memory test.",
    copy: "Start with each person’s row or enter all the time off first. Either way, you still hold 30 people in your head: who worked Saturday night, who cannot work Friday afternoon, who prefers mornings, and how busy check-in will be.",
    detail:
      "Daniel Reyes asks for Sunday, Mar 8 off. His Friday and Saturday off next week are already approved.",
    photo: "/film/hotel-lobby.jpg",
    photoAlt: "Early morning light in the hotel lobby before check-in",
    floorPlace: "Front lobby · Sunday, Mar 8",
    floorPulse: "102 arrivals · 96 departures · 72% occupancy",
    officeNote: "10 approved time-off requests across three weeks · 30 team members",
    focusDay: 0,
  },
  {
    id: "chapter-streak",
    navLabel: "Three-week view",
    title: "Pair Sunday with Monday, and ten straight workdays light up.",
    copy: "On a single week’s tab, giving Daniel both Sunday and Monday off looks generous. Widen the view to three weeks and the hidden streak appears across the Sunday boundary.",
    detail:
      "Working Tuesday through Saturday this week and Sunday through Thursday next week creates 10 days worked in a row before his Friday break.",
    photo: "/film/front-desk.jpg",
    photoAlt: "A front desk agent standing beside a warm lamp at reception",
    floorPlace: "Front desk · Mar 8 to Mar 21",
    floorPulse: "40 hours each week · 10 days worked in a row",
    officeNote: "Draft warning: Tue Mar 10 to Thu Mar 19 exceeds the 5-day work limit",
    focusDay: 1,
  },
  {
    id: "chapter-saturday",
    navLabel: "Saturday cover",
    title: "Move the second day off to Saturday, and check-in needs cover.",
    copy: "Moving Daniel’s second day off from Monday to Saturday breaks the ten-day run into two normal five-day stretches. Look up at the lobby on Saturday afternoon and you see the catch.",
    detail:
      "Saturday climbs to 199 arrivals and 93% occupancy. Pulling Daniel off the 3 PM desk leaves peak check-in one agent short, and now you have to find who can cover.",
    photo: "/film/peak-arrivals.jpg",
    photoAlt: "Guests with luggage checking in at a busy front desk on Saturday afternoon",
    floorPlace: "Peak arrivals · Saturday, Mar 14 at 3:00 PM",
    floorPulse: "199 arrivals · 140 departures · 93% occupancy",
    officeNote: "Saturday 3 PM Front Desk: 5 of 6 covered · Need 1 qualified evening cover",
    focusDay: 6,
  },
  {
    id: "chapter-build",
    navLabel: "Build in Shift",
    title: "Give Shift your rules. Let it search the combinations.",
    copy: "Shift builds from your staffing needs, availability, approved time off, weekly hours, and rest rules. Instead of shuffling rows by hand, it searches across all 30 people and three weeks together.",
    detail:
      "Daniel keeps Sunday and Saturday off with his full 40 hours. Evening duty manager Kenji Takahashi steps onto Saturday’s 3 PM desk while Sofia Ramirez anchors duty management.",
    photo: "/film/peak-arrivals.jpg",
    photoAlt: "Three front desk agents welcoming Saturday arrivals at reception",
    floorPlace: "Front office · All 134 weekly shifts staffed",
    floorPulse: "Saturday 3 PM desk: 6 of 6 covered · 0 short turnarounds",
    officeNote: "402 of 402 shifts covered across three weeks · All 10 approved requests kept",
    focusDay: 6,
  },
  {
    id: "chapter-review",
    navLabel: "Review trade-offs",
    title: "Review the consequences before you publish.",
    copy: "Shift handles the search through combinations. You still decide what is fair and workable for your team. Before publishing, read the Quality report person by person.",
    detail:
      "Daniel’s split days off are flagged with a clear reason. Twenty-nine of thirty colleagues keep consecutive days off, and nobody works a late finish before an early start.",
    photo: "/film/manager-office.jpg",
    photoAlt: "A front office manager reviewing a schedule folder at her desk",
    floorPlace: "Back office · Manager review for Mar 8 to 14",
    floorPulse: "29 of 30 consecutive breaks · 1 deliberate split break",
    officeNote: "Ready for manager sign-off · Every compromise visible before publication",
    focusDay: 6,
  },
  {
    id: "chapter-excel",
    navLabel: "Excel handoff",
    title: "Open the Excel workbook your team actually uses.",
    copy: "When you are comfortable with the week, Shift exports the manager’s multi-week Excel workbook directly from the schedule you reviewed.",
    detail:
      "Role headcounts, shift start times, and daily occupancy, arrival, and departure rows line up by date, ready to share or print for the back desk.",
    photo: "/film/service-corridor.jpg",
    photoAlt: "A hotel colleague preparing fresh linens along a guest corridor",
    floorPlace: "Team handoff · front-desk-three-weeks.xlsx",
    floorPulse: "2 worksheets · 30 team members · Forecast rows included",
    officeNote: "Export generated directly from Shift’s schedule_export service",
    focusDay: 6,
  },
];

type QualityFilter = "key" | "split" | "covering" | "shiftPref";

function formatShiftTime(code: string, role: string): string {
  if (code === "OFF") return "Off";
  const time =
    code === "AM"
      ? "7 AM"
      : code === "MID"
        ? "11 AM"
        : code === "PM"
          ? "3 PM"
          : "11 PM";
  const tag =
    role === "duty manager"
      ? "MOD"
      : role === "concierge"
        ? "CONC"
        : role === "bell person"
          ? "BELL"
          : role === "night auditor"
            ? "AUDIT"
            : "FD";
  return `${time} ${tag}`;
}

function FrontDeskHeroFilm() {
  const filmRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = filmRef.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    if (!motion.matches && !connection?.saveData) {
      void video.play().catch(() => {});
    }
    const pause = () => video.pause();
    motion.addEventListener("change", pause);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) pause();
    });
    observer.observe(video);
    return () => {
      motion.removeEventListener("change", pause);
      observer.disconnect();
      pause();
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
          if (video.paused) void video.play().catch(() => {});
          else video.pause();
        }}
      >
        <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
        {playing ? "Pause film" : "Play film"}
      </button>
    </>
  );
}

function ExcelStartingView({
  excelStart,
  onSelect,
}: {
  excelStart: "person" | "requests";
  onSelect: (mode: "person" | "requests") => void;
}) {
  const w1 = example.weeks[1];
  const memoryRows = [6, 8, 9, 11, 14];

  return (
    <div className="stageView">
      <div className="stageHeaderRow">
        <p className="stageTitle">
          30-person front office · 21 days in play
        </p>
        <div
          className="segmentedControl"
          role="group"
          aria-label="Ways to start in Excel"
        >
          <button
            type="button"
            aria-pressed={excelStart === "person"}
            onClick={() => onSelect("person")}
          >
            Start row by row
          </button>
          <button
            type="button"
            aria-pressed={excelStart === "requests"}
            onClick={() => onSelect("requests")}
          >
            Enter requests first
          </button>
        </div>
      </div>

      <div className="teamMatrix" aria-hidden="true">
        {WEEK_TITLES.map((title, wi) => (
          <div key={title} className="matrixWeek">
            <span className="matrixWeekLabel">{title.split(" · ")[0]}</span>
            <div className="matrixCells">
              {example.weeks[wi].roster.flatMap((person) =>
                person.shifts.map((shift, d) => {
                  const isDaniel = person.id === 11;
                  const isReq =
                    (person.id === 11 &&
                      ((wi === 1 && d === 0) || (wi === 2 && d >= 5))) ||
                    (wi === 1 && person.id === 6 && (d === 3 || d === 4)) ||
                    (wi === 1 && person.id === 14 && d >= 5) ||
                    (wi === 1 && person.id === 24 && d <= 1) ||
                    (wi === 2 && person.id === 9 && d <= 1) ||
                    (wi === 0 && person.id === 12 && d >= 5);
                  const rowFocus =
                    excelStart === "person" && memoryRows.includes(person.id);
                  const reqFocus = excelStart === "requests" && isReq;
                  return (
                    <i
                      key={`${wi}-${person.id}-${d}`}
                      data-daniel={isDaniel}
                      data-request={isReq}
                      data-focus={rowFocus || reqFocus}
                      data-off={shift.code === "OFF"}
                    />
                  );
                }),
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="requestArriveGrid">
        <div className="requestNote primaryRequest">
          <span className="noteMeta">New request · Daniel Reyes (Front desk)</span>
          <strong>“Could I take Sunday, Mar 8 off?”</strong>
          <span>
            Worked Saturday, Mar 7 (3 PM to 11 PM) · Next week’s Friday and
            Saturday off (Mar 20 and 21) are already approved.
          </span>
        </div>
        <div className="requestNote memoryList">
          <span className="noteMeta">
            {excelStart === "person"
              ? "Row by row: keep recounting every column"
              : "Requests first: fill around locked dates"}
          </span>
          <ul>
            <li>Maya Patel cannot work Friday afternoon</li>
            <li>Noah Fujiwara and Harper Lin prefer 7 AM mornings</li>
            <li>Sora Kim has Friday and Saturday off this week ({w1.arrivals[6]} Sat arrivals)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function ThreeWeekDecisionView({
  splitToSaturday,
  onToggle,
}: {
  splitToSaturday: boolean;
  onToggle: (split: boolean) => void;
}) {
  return (
    <div className="stageView">
      <div className="stageHeaderRow">
        <p className="stageTitle">
          Daniel Reyes · Full-time front desk (40 hours a week)
        </p>
        <div
          className="segmentedControl"
          role="group"
          aria-label="Compare manual Excel drafts"
        >
          <button
            type="button"
            aria-pressed={!splitToSaturday}
            onClick={() => onToggle(false)}
          >
            Pair with Monday
          </button>
          <button
            type="button"
            aria-pressed={splitToSaturday}
            onClick={() => onToggle(true)}
          >
            Move break to Saturday
          </button>
        </div>
      </div>

      <div
        className="threeWeekStrip"
        aria-label="Daniel Reyes schedule across three weeks"
      >
        {WEEK_TITLES.map((title, wi) => (
          <div key={title} className="weekBlock">
            <div className="weekBlockHead">
              <span>{title}</span>
              <span>40h</span>
            </div>
            <ol className="dayStrip">
              {WEEKDAYS.map((day, d) => {
                const isApprovedReq =
                  (wi === 1 && d === 0) || (wi === 2 && d >= 5);
                const w0Shift = example.weeks[0].roster[10].shifts[d].code;
                let code = "PM";
                if (wi === 0) {
                  code = w0Shift;
                } else if (wi === 1) {
                  if (d === 0) code = "OFF";
                  else if (!splitToSaturday && d === 1) code = "OFF";
                  else if (splitToSaturday && d === 6) code = "OFF";
                  else code = "PM";
                } else {
                  code = d >= 5 ? "OFF" : "PM";
                }

                const isTenDayStreak =
                  !splitToSaturday &&
                  ((wi === 1 && d >= 2) || (wi === 2 && d <= 4));
                const streakNumber =
                  wi === 1 ? d - 1 : wi === 2 ? d + 6 : 0;
                const isSaturdayMove = splitToSaturday && wi === 1 && d === 6;
                const isLastSatAnchor = wi === 0 && d === 6;

                return (
                  <li
                    key={day}
                    style={{
                      animationDelay: isTenDayStreak
                        ? `${(streakNumber - 1) * 45}ms`
                        : "0ms",
                    }}
                    data-off={code === "OFF"}
                    data-request={isApprovedReq}
                    data-streak={isTenDayStreak}
                    data-moved={isSaturdayMove}
                    data-anchor={isLastSatAnchor}
                  >
                    <span className="dayName">{day}</span>
                    <span className="dayDate">{SHORT_DATES[wi][d]}</span>
                    <strong>{code === "OFF" ? "Off" : "3 PM"}</strong>
                    {isTenDayStreak && (
                      <small aria-label={`Day ${streakNumber} of 10`}>
                        Day {streakNumber}
                      </small>
                    )}
                    {isApprovedReq && (
                      <small>Req off</small>
                    )}
                    {isSaturdayMove && (
                      <small>Split off</small>
                    )}
                    {isLastSatAnchor && !isTenDayStreak && (
                      <small>Worked</small>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>

      {!splitToSaturday ? (
        <div className="consequenceCallout streakAlert" role="status">
          <strong>10 days worked in a row (Tue Mar 10 to Thu Mar 19)</strong>
          <p>
            Sunday and Monday off feel like a proper break until next week’s
            Friday and Saturday leave forces ten straight evening shifts across
            the week boundary.
          </p>
        </div>
      ) : (
        <div className="consequenceCallout coverGapAlert" role="status">
          <strong>
            Streak broken (5 days, Sat off, 5 days) · Now Saturday 3 PM is short
            1 agent
          </strong>
          <div className="candidateChecks">
            <div>
              <span>Maya Patel</span>
              <small>Works 7 AM Sat · Unavailable Fri PM</small>
            </div>
            <div>
              <span>Sora Kim</span>
              <small>Approved Fri and Sat time off</small>
            </div>
            <div>
              <span>Oliver Wong</span>
              <small>Already at 40h on 7 AM mornings</small>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ShiftSolvedView() {
  const w1 = example.weeks[1];
  const featuredIds = [11, 4, 3, 8];
  const rows = featuredIds.map(
    (id) => w1.roster.find((person) => person.id === id)!,
  );

  return (
    <div className="stageView">
      <div className="stageHeaderRow">
        <p className="stageTitle">
          Shift’s solved draft · Week of Mar 8 to 14 (134 shifts)
        </p>
        <span className="stageMetaText">402 / 402 three-week slots covered</span>
      </div>

      <div className="rulesDigest">
        <div>
          <strong>Staffing &amp; forecast</strong>
          <span>6 evening desk agents for Saturday’s 199 arrivals</span>
        </div>
        <div>
          <strong>Availability &amp; leave</strong>
          <span>All 10 approved requests &amp; Friday PM limits kept</span>
        </div>
        <div>
          <strong>Hours &amp; rest rules</strong>
          <span>40h full-time · Max 5 days in a row · 12h+ rest</span>
        </div>
      </div>

      <div className="tableScroll">
        <table className="rosterMiniTable">
          <caption>
            How Shift covers Saturday afternoon while keeping Daniel Reyes at 40
            hours and five days in a row
          </caption>
          <thead>
            <tr>
              <th scope="col">Colleague</th>
              {WEEKDAYS.map((day, d) => (
                <th scope="col" key={day} data-peak={d === 6}>
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((person) => (
              <tr key={person.id} data-protagonist={person.id === 11}>
                <th scope="row">
                  <strong>{person.name}</strong>
                  <small>{person.role}</small>
                </th>
                {person.shifts.map((shift, d) => {
                  const highlightChange =
                    (person.id === 11 && (d === 0 || d === 6)) ||
                    (person.id === 4 && (d === 5 || d === 6));
                  return (
                    <td
                      key={d}
                      data-off={shift.code === "OFF"}
                      data-changed={highlightChange}
                      data-peak={d === 6}
                    >
                      {formatShiftTime(shift.code, shift.role)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="stageFootnote">
        Kenji Takahashi (evening duty manager, qualified for front desk) covers
        Friday and Saturday 3 PM at the desk while Sofia Ramirez covers duty
        manager and keeps her Sunday and Monday break.
      </p>
    </div>
  );
}

function QualityReviewView() {
  const [filter, setFilter] = useState<QualityFilter>("key");
  const allNotes = example.qualityNotes;

  const keyNotes = [
    allNotes.find((n) => n.id === 11 && n.kind === "split"),
    allNotes.find((n) => n.id === 4 && n.kind === "covering"),
    allNotes.find((n) => n.id === 9 && n.kind === "shiftPref"),
    allNotes.find((n) => n.id === 21 && n.kind === "covering"),
  ].filter((n): n is (typeof allNotes)[number] => Boolean(n));

  const visibleNotes =
    filter === "key"
      ? keyNotes
      : allNotes.filter((n) => n.kind === filter).slice(0, 5);

  return (
    <div className="stageView">
      <div className="stageHeaderRow">
        <p className="stageTitle">
          Week Quality report · Mar 8 to 14
        </p>
        <div
          className="segmentedControl"
          role="group"
          aria-label="Filter quality report notes"
        >
          <button
            type="button"
            aria-pressed={filter === "key"}
            onClick={() => setFilter("key")}
          >
            Key notes
          </button>
          <button
            type="button"
            aria-pressed={filter === "split"}
            onClick={() => setFilter("split")}
          >
            Split breaks (1)
          </button>
          <button
            type="button"
            aria-pressed={filter === "covering"}
            onClick={() => setFilter("covering")}
          >
            Role cover
          </button>
          <button
            type="button"
            aria-pressed={filter === "shiftPref"}
            onClick={() => setFilter("shiftPref")}
          >
            Preferences
          </button>
        </div>
      </div>

      <ul className="qualityLedger" aria-live="polite">
        {visibleNotes.map((note) => (
          <li
            key={`${note.id}-${note.kind}`}
            data-highlight={note.id === 11}
          >
            <div className="qualityPersonRow">
              <strong>{note.name}</strong>
              <span>{note.role}</span>
            </div>
            <p className="qualityFact">{note.summary}</p>
            <p className="qualityReason">{note.context}</p>
          </li>
        ))}
      </ul>

      <div className="reviewDecisionBar">
        <span>29 of 30 colleagues keep consecutive days off</span>
        <span>0 late-to-early turnarounds</span>
      </div>
    </div>
  );
}

function ExcelHandoffMiniView() {
  const block = example.excelBlocks[1];
  const previewNames = new Set([
    "Day",
    "Date",
    "MANAGEMENT",
    "KENJI TAKAHASHI",
    "FRONT DESK",
    "MAYA PATEL",
    "DANIEL REYES",
    "FCST. OCCUPANCY",
    "FCST. ARRIVALS",
    "FCST. DEPARTURES",
  ]);
  const rows = block.rows.filter((r) => previewNames.has(r[0]));

  return (
    <div className="stageView">
      <div className="stageHeaderRow">
        <p className="stageTitle">
          Exported worksheet · {block.sheet} (Week of {block.weekDate})
        </p>
        <a className="inlineJumpLink" href="#workbook">
          Inspect full 30-row sheet ↓
        </a>
      </div>

      <div className="tableScroll">
        <table className="excelMiniTable">
          <caption>
            Excerpt from front-desk-three-weeks.xlsx showing dated shifts and
            bottom forecast rows
          </caption>
          <tbody>
            {rows.map((cells, idx) => {
              const label = cells[0];
              const isHeader = label === "Day" || label === "Date";
              const isGroup = label === "MANAGEMENT" || label === "FRONT DESK";
              const isForecast = label.startsWith("FCST.");
              const isDaniel = label === "DANIEL REYES";
              return (
                <tr
                  key={`${label}-${idx}`}
                  data-header={isHeader}
                  data-group={isGroup}
                  data-forecast={isForecast}
                  data-daniel={isDaniel}
                >
                  <th scope="row">{label}</th>
                  {cells.slice(1).map((val, cIdx) => (
                    <td key={cIdx} data-off={val === "OFF"}>
                      {val}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function HotelCrossSection({
  stage,
  excelStart,
  onExcelStart,
  splitToSaturday,
  onSplitToggle,
}: {
  stage: number;
  excelStart: "person" | "requests";
  onExcelStart: (mode: "person" | "requests") => void;
  splitToSaturday: boolean;
  onSplitToggle: (split: boolean) => void;
}) {
  const chapter = CHAPTERS[stage];
  const w1 = example.weeks[1];

  return (
    <div className="hotelCrossSection" data-stage={stage}>
      <div className="csPropertyFloor">
        <div className="csPhotoWindow">
          <img
            key={chapter.photo}
            src={chapter.photo}
            alt={chapter.photoAlt}
            loading="lazy"
          />
          <div className="csPropertyOverlay">
            <strong>{chapter.floorPlace}</strong>
            <span>{chapter.floorPulse}</span>
          </div>
        </div>
        <div
          className="csArrivalsBar"
          aria-label="Daily check-in arrivals for Mar 8 to 14"
        >
          {WEEKDAYS.map((day, d) => {
            const arr = w1.arrivals[d];
            const isPeak = d >= 4;
            const isActiveDay = chapter.focusDay === d;
            return (
              <div
                key={day}
                className="csArrivalDay"
                data-peak={isPeak}
                data-active={isActiveDay}
              >
                <span className="csArrivalCount">{arr}</span>
                <i
                  style={{
                    height: `${Math.round((arr / 210) * 28) + 6}px`,
                  }}
                />
                <span className="csArrivalName">{day}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="csDeskFloor">
        {stage === 0 && (
          <ExcelStartingView
            excelStart={excelStart}
            onSelect={onExcelStart}
          />
        )}
        {(stage === 1 || stage === 2) && (
          <ThreeWeekDecisionView
            splitToSaturday={splitToSaturday}
            onToggle={onSplitToggle}
          />
        )}
        {stage === 3 && <ShiftSolvedView />}
        {stage === 4 && <QualityReviewView />}
        {stage === 5 && <ExcelHandoffMiniView />}
      </div>

      <div className="csOfficeFloor">
        <span>Back office</span>
        <strong>{chapter.officeNote}</strong>
      </div>
    </div>
  );
}

function ScrollStory() {
  const [stage, setStage] = useState(0);
  const [excelStart, setExcelStart] = useState<"person" | "requests">("person");
  const [manualSplitOverride, setManualSplitOverride] = useState<
    boolean | null
  >(null);
  const sequenceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = sequenceRef.current;
    if (!container) return;
    const articles = Array.from(container.querySelectorAll("article"));
    const desktopQuery = window.matchMedia(
      "(min-width: 980px) and (min-height: 680px)",
    );
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!desktopQuery.matches) return;
      const trigger = window.innerHeight * 0.52;
      let active = 0;
      for (let i = 0; i < articles.length; i++) {
        if (articles[i].getBoundingClientRect().top <= trigger) {
          active = i;
        }
      }
      setStage((prev) => {
        if (prev !== active && (active === 1 || active === 2)) {
          setManualSplitOverride(null);
        }
        return active;
      });
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    desktopQuery.addEventListener("change", onScroll);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      desktopQuery.removeEventListener("change", onScroll);
    };
  }, []);

  const effectiveSplit =
    manualSplitOverride !== null ? manualSplitOverride : stage >= 2;

  return (
    <section
      className="storySection"
      id="fshift"
      aria-labelledby="story-heading"
    >
      <div className="wrap storyIntro" id="workflow">
        <h2 id="story-heading">
          One Sunday off can move the whole front desk.
        </h2>
        <p>
          Follow one scheduling decision across a 30-person front office team,
          from the moment a time-off request arrives to the Excel workbook
          shared with the desk.
        </p>
      </div>

      <div className="wrap storySequence" ref={sequenceRef}>
        <div className="storyChapters">
          {CHAPTERS.map((chapter, index) => {
            const inlineSplit =
              index === 1
                ? manualSplitOverride ?? false
                : index === 2
                  ? manualSplitOverride ?? true
                  : true;
            return (
              <article
                key={chapter.id}
                id={chapter.id}
                className="storyBeat"
                data-active={stage === index}
              >
                <h3>{chapter.title}</h3>
                <p>{chapter.copy}</p>
                <p className="beatHighlight">{chapter.detail}</p>
                {index === 5 && (
                  <a className="btnPrimary btnForest" href="#workbook">
                    Open the three-week workbook{" "}
                    <span aria-hidden="true">↓</span>
                  </a>
                )}
                <div className="inlineCrossSection">
                  <HotelCrossSection
                    stage={index}
                    excelStart={excelStart}
                    onExcelStart={setExcelStart}
                    splitToSaturday={inlineSplit}
                    onSplitToggle={setManualSplitOverride}
                  />
                </div>
              </article>
            );
          })}
        </div>

        <div className="stickyStageColumn">
          <nav className="stageProgress" aria-label="Story chapters">
            {CHAPTERS.map((chapter, index) => (
              <a
                key={chapter.id}
                href={`#${chapter.id}`}
                data-active={stage === index}
                aria-current={stage === index ? "step" : undefined}
              >
                {chapter.navLabel}
              </a>
            ))}
          </nav>
          <HotelCrossSection
            stage={stage}
            excelStart={excelStart}
            onExcelStart={setExcelStart}
            splitToSaturday={effectiveSplit}
            onSplitToggle={setManualSplitOverride}
          />
        </div>
      </div>
    </section>
  );
}

function WorkbookDownloadButton() {
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  async function handleDownload() {
    setStatus("loading");
    try {
      const response = await fetch("/examples/front-desk-three-weeks.xlsx");
      if (!response.ok) throw new Error("Workbook unavailable");
      const blob = new Blob([await response.arrayBuffer()], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "front-desk-three-weeks.xlsx";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="workbookActionCluster">
      <button
        type="button"
        className="btnPrimary btnForest"
        onClick={handleDownload}
        aria-busy={status === "loading"}
      >
        {status === "loading"
          ? "Preparing Excel schedule…"
          : "Download Excel schedule (.xlsx)"}{" "}
        <span aria-hidden="true">↓</span>
      </button>
      {status === "error" && (
        <p className="downloadError" role="alert">
          Automatic download failed.{" "}
          <a href="/examples/front-desk-three-weeks.xlsx" download>
            Download front-desk-three-weeks.xlsx directly
          </a>
          .
        </p>
      )}
    </div>
  );
}

function WorkbookSection() {
  const [weekIdx, setWeekIdx] = useState(1);
  const [rowScope, setRowScope] = useState<"all" | "focus">("all");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const block = example.excelBlocks[weekIdx];
  const focusSet = new Set([
    "Day",
    "Date",
    "MANAGEMENT",
    "SOFIA RAMIREZ",
    "KENJI TAKAHASHI",
    "FRONT DESK",
    "HARPER LIN",
    "OLIVER WONG",
    "MAYA PATEL",
    "NOAH FUJIWARA",
    "DANIEL REYES",
    "SORA KIM",
    "NIGHT AUDIT",
    "RILEY DECKER",
    "FCST. OCCUPANCY",
    "FCST. ARRIVALS",
    "FCST. DEPARTURES",
    "DEMAND PRESSURE",
  ]);

  const rows =
    rowScope === "all"
      ? block.rows.filter(
          (r) => r[0] !== "GROUP PICKUP" && r[0] !== "PICKUP TOTAL" && r[0] !== "CRUISE SHIPS",
        )
      : block.rows.filter((r) => focusSet.has(r[0]));

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % WEEK_TITLES.length;
    else if (event.key === "ArrowLeft")
      next = (index - 1 + WEEK_TITLES.length) % WEEK_TITLES.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = WEEK_TITLES.length - 1;
    else return;
    event.preventDefault();
    setWeekIdx(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <section
      className="workbookSection"
      id="workbook"
      aria-labelledby="workbook-heading"
    >
      <div className="wrap">
        <div className="workbookIntro">
          <h2 id="workbook-heading">
            The actual Excel workbook generated by Shift.
          </h2>
          <p>
            Inspect every row across all three weeks before downloading the
            file. Role counts, shift times, and the daily forecast rows below
            come straight from Shift’s workbook exporter.
          </p>
        </div>

        <div className="workbookToolbar">
          <div
            className="workbookTabs"
            role="tablist"
            aria-label="Workbook week"
          >
            {WEEK_TITLES.map((title, i) => (
              <button
                key={title}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={`wb-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={weekIdx === i}
                aria-controls="wb-panel"
                tabIndex={weekIdx === i ? 0 : -1}
                onClick={() => setWeekIdx(i)}
                onKeyDown={(e) => handleTabKeyDown(e, i)}
              >
                {title}
              </button>
            ))}
          </div>

          <div
            className="segmentedControl"
            role="group"
            aria-label="Workbook rows shown"
          >
            <button
              type="button"
              aria-pressed={rowScope === "all"}
              onClick={() => setRowScope("all")}
            >
              All 30 colleagues
            </button>
            <button
              type="button"
              aria-pressed={rowScope === "focus"}
              onClick={() => setRowScope("focus")}
            >
              Story rows &amp; forecast
            </button>
          </div>
        </div>

        <div
          id="wb-panel"
          role="tabpanel"
          aria-labelledby={`wb-tab-${weekIdx}`}
          className="excelSheetFrame"
        >
          <div className="excelChromeBar">
            <strong>front-desk-three-weeks.xlsx</strong>
            <span>
              Worksheet: {block.sheet} · Week starting {block.weekDate} ·
              Reconstructed 30-person front office (fictional names)
            </span>
          </div>

          <div className="excelTableViewport" tabIndex={0}>
            <table className="excelFullTable">
              <caption>
                Shift Excel export for week starting {block.weekDate}
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="excelRowNum" aria-label="Row">
                    #
                  </th>
                  {rows[0]?.map((heading, colIdx) => (
                    <th key={colIdx} scope="col">
                      <div>{heading}</div>
                      {rows[1] && (
                        <small>{rows[1][colIdx]}</small>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(2).map((cells, idx) => {
                  const first = cells[0];
                  const isGroup = [
                    "MANAGEMENT",
                    "CONCIERGE",
                    "FRONT DESK",
                    "NIGHT AUDIT",
                    "BELL TEAM",
                  ].includes(first);
                  const isForecast =
                    first.startsWith("FCST.") || first === "DEMAND PRESSURE";
                  const isDaniel = first === "DANIEL REYES";
                  const isKenji =
                    weekIdx === 1 && first === "KENJI TAKAHASHI";

                  return (
                    <tr
                      key={`${first}-${idx}`}
                      data-group={isGroup}
                      data-forecast={isForecast}
                      data-daniel={isDaniel}
                      data-cover={isKenji}
                    >
                      <td className="excelRowNum">{idx + 3}</td>
                      <th scope="row">{first}</th>
                      {cells.slice(1).map((cell, cIdx) => {
                        const isDanielBreak =
                          isDaniel &&
                          ((weekIdx === 1 && (cIdx === 0 || cIdx === 6)) ||
                            (weekIdx === 2 && cIdx >= 5));
                        const isKenjiSat =
                          isKenji && (cIdx === 5 || cIdx === 6);
                        return (
                          <td
                            key={cIdx}
                            data-off={cell === "OFF"}
                            data-highlight={isDanielBreak || isKenjiSat}
                          >
                            {cell}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <footer className="workbookActionDock">
          <div className="workbookDockSummary">
            <strong>Ready to open in Excel or Numbers</strong>
            <span>
              Includes dated shifts for all 30 colleagues across Mar 1 to Mar
              21, role headcount totals, and occupancy, arrival, and departure
              forecast rows.
            </span>
          </div>
          <WorkbookDownloadButton />
        </footer>

        <div className="deeperEvidence">
          <details className="evidenceDetails">
            <summary>
              How this 30-person reconstruction was validated and solved in
              Shift
            </summary>
            <div className="evidenceBody">
              <p>
                To protect staff privacy from the founder’s hotel, this
                three-week department uses fictional colleague names and
                forecast figures modelled directly on a working 30-person front
                office. Every assignment in the table and downloadable{" "}
                <code>.xlsx</code> file was solved by Shift’s Google OR-Tools
                CP-SAT scheduling model and exported through Shift’s manager
                workbook builder.
              </p>
              <p>
                Shift supports two ways to plan across multiple weeks. The
                standard four-week build solves one week at a time and carries
                Saturday shifts and working streaks forward into Sunday. An
                optional multi-week planning workspace searches across weeks
                together when an upcoming approved break, like Daniel Reyes’s
                Friday and Saturday leave in week three, shapes where this
                week’s days off should land.
              </p>
              <dl className="evidenceMetrics">
                <div>
                  <dt>
                    {example.totals.covered_units} /{" "}
                    {example.totals.required_units}
                  </dt>
                  <dd>Shifts covered across three weeks</dd>
                </div>
                <div>
                  <dt>
                    {example.totals.labour_hours.toLocaleString("en-US")}h
                  </dt>
                  <dd>Scheduled hours across 30 staff</dd>
                </div>
                <div>
                  <dt>
                    {example.totals.consecutive_breaks} /{" "}
                    {example.totals.eligible_people}
                  </dt>
                  <dd>Person-weeks with consecutive days off</dd>
                </div>
                <div>
                  <dt>{example.totals.turnarounds}</dt>
                  <dd>Short turnarounds or hard rule conflicts</dd>
                </div>
              </dl>
            </div>
          </details>

          <details className="evidenceDetails">
            <summary>
              Watch an additional 87-second narrated four-week example
            </summary>
            <div className="evidenceBody">
              <p>
                In this separate fictional 15-person test, granting a Sunday
                morning request would create six working days in a row unless
                two morning shifts swap in the preceding week.
              </p>
              <video
                id="film-title"
                className="secondaryFilm"
                controls
                playsInline
                preload="none"
                poster="/examples/next-week.jpg"
                src="/examples/next-week.mp4"
                aria-label="Can you say yes next week?"
              >
                <track
                  kind="captions"
                  src="/examples/next-week.vtt"
                  srcLang="en"
                  label="English"
                  default
                />
              </video>
              <p className="finePrint">
                87-second narrated case · Fictional 15-person roster ·
                Multi-week planning workspace changed 17 assignments across six
                colleagues while keeping 208 staffing slots and 1,696 scheduled
                hours unchanged.
              </p>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}

function IncidentSection() {
  return (
    <section
      className="incidentSection"
      id="fincident"
      aria-labelledby="incident-heading"
    >
      <img
        src="/film/service-corridor.jpg"
        alt="A hotel team member folding clean towels on a corridor cart"
        loading="lazy"
      />
      <div className="wrap incidentContent">
        <h2 id="incident-heading">Give the next shift the full story.</h2>
        <p>
          Alongside Shift, TideMark Incident turns rough shift notes into a
          clear handover report while details are still fresh. Private names and
          phone numbers are masked locally in your browser before drafting, and
          you review every fact before exporting.
        </p>
        <a
          className="btnPrimary btnLight"
          href="https://incident.gettidemark.com"
        >
          Open TideMark Incident <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}

function FounderSection() {
  return (
    <section
      className="founderSection"
      id="fstory"
      aria-labelledby="founder-heading"
    >
      <div className="wrap founderGrid">
        <figure className="founderPortrait">
          <img
            src="/oguzhan-gur.jpg"
            alt="Oguzhan Gur, founder of TideMark"
            loading="lazy"
          />
        </figure>
        <div className="founderCopy">
          <h2 id="founder-heading">
            Built after six months of running it at my own desk.
          </h2>
          <p>
            I work in hotel operations in British Columbia. I built Shift
            because I was tired of trying to hold thirty schedules in my head
            while working in Excel, wondering whether moving one day off had
            quietly created a long work run next week or left Friday afternoon
            short.
          </p>
          <p>
            I have used Shift in my own operation for more than six months. The
            hardest part of scheduling was never typing the shifts. It was
            knowing when to stop searching for a fairer arrangement. Shift takes
            on that search, shows me the trade-offs person by person, and leaves
            the final decision with me.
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

  useEffect(() => {
    if (status === "sent" || status === "error") {
      feedbackRef.current?.focus({ preventScroll: true });
    }
  }, [status]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      className="contactSection"
      id="fcontact"
      aria-labelledby="contact-heading"
    >
      <div className="wrap contactGrid">
        <div className="contactIntro">
          <h2 id="contact-heading">
            Show me how this would work for my team.
          </h2>
          <p>
            Tell me how many people you schedule and what makes a week tricky at
            your hotel. Bring an anonymized roster if you like, and I will walk
            through it with you personally.
          </p>
          <p className="contactDirectNote">
            Goes straight to Oguzhan in British Columbia. No automated sales
            sequences.
          </p>
        </div>

        <div className="contactFormCard">
          {status === "sent" ? (
            <div
              ref={feedbackRef}
              tabIndex={-1}
              role="status"
              className="formConfirmation"
            >
              <h3>Request received. I will follow up personally.</h3>
              <p>
                Thank you for reaching out. I will reply to the email you shared
                to arrange a walkthrough around your team’s schedule.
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
                  defaultValue="TideMark Shift"
                >
                  <option value="TideMark Shift">TideMark Shift</option>
                  <option value="TideMark Incident">TideMark Incident</option>
                  <option value="Both products">Both products</option>
                </select>
              </div>

              <div className="fieldGroup">
                <label htmlFor="contact-goal">
                  Tell me about your team or a tricky week{" "}
                  <span className="optionalTag">(optional)</span>
                </label>
                <textarea
                  id="contact-goal"
                  name="setup_goal"
                  rows={3}
                />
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

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div id="top" className="tmSite">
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
            <a href="#workbook">Workbook</a>
            <a href="#fincident">Incident</a>
            <a href="#fstory">Founder</a>
          </nav>
          <a className="tmNavCta" href="#fcontact">
            Book a walkthrough
          </a>
        </div>
      </header>

      <main id="main">
        <section className="heroOpening" aria-labelledby="hero-heading">
          <FrontDeskHeroFilm />
          <div className="wrap heroContent">
            <h1 id="hero-heading">
              Thirty people on the desk. Three weeks in your head.
            </h1>
            <p>
              Built by a front office manager who grew tired of holding an
              entire hotel schedule in mind while working in Excel.
            </p>
            <a className="btnPrimary btnLight" href="#fshift">
              Follow one Sunday request <span aria-hidden="true">↓</span>
            </a>
          </div>
        </section>

        <ScrollStory />
        <WorkbookSection />
        <IncidentSection />
        <FounderSection />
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
