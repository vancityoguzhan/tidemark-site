import { useEffect, useRef, useState } from "react";
import "./house.css";
import example from "./shift-examples.json";
import exportPreview from "./shift-export-preview.json";

function Arrow({ back = false }) {
  return (
    <svg
      width="26"
      height="18"
      viewBox="0 0 26 18"
      fill="none"
      aria-hidden="true"
      style={{ rotate: back ? "180deg" : "0deg" }}
    >
      <path d="M1 9h23M16 1l8 8-8 8" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function Wordmark() {
  return (
    <a className="signature" href="#top" aria-label="TideMark home">
      TideMark
    </a>
  );
}

const workflow = [
  { title: "One request can undo a week’s work.", label: "Excel roster", text: "A front desk colleague asks to work Sunday evening. Change their shift in Excel and nobody covers their Sunday morning shift. They would also finish late on Sunday and start early on Monday." },
  { title: "Tell Shift what your hotel needs.", label: "Staffing needs", text: "Enter how many people you need on each shift, who can work, approved time off and the minimum time between shifts. Add Sunday evening as a request. In this example, everyone needs to keep the same weekly hours." },
  { title: "Review the new schedule.", label: "Review", text: "Shift rearranges six assignments. The colleague gets Sunday evening, all 28 assignments are covered and everyone keeps the same hours. You review the draft before sharing it with the team." },
  { title: "Download the roster in Excel.", label: "Export", text: "Download the Excel file directly from this example. Shift created it from the same sample schedule you just reviewed." },
];

function WorkflowFrame({ stage }: { stage: number }) {
  const grid = example.stages[stage === 0 ? 1 : 2];
  return <div className="openingFrame" data-step={stage}>
    <div className="openingSheet" key={stage}>
      <div className="folio"><span>Front desk · Mar 1–7</span>{workflow[stage].label}</div>
      {stage === 1 ? <dl className="constraintList">
        <div><dt>Staffing</dt><dd>How many people you need on each shift</dd></div>
        <div><dt>Weekly hours</dt><dd>Keep everyone’s weekly hours the same</dd></div>
        <div><dt>Availability and rest</dt><dd>Respect approved time off, who can do each job and time between shifts</dd></div>
        <div><dt>Shift request</dt><dd>Member 01 · Sunday evening</dd></div>
      </dl> : <table className="rota">
        <caption>{stage === 3 ? "First rows of the exported workbook" : "Recorded roster for seven fictional employees"}</caption>
        <thead><tr><th scope="col">Team</th>{days.map(day => <th key={day} scope="col">{day}</th>)}</tr></thead>
        <tbody>{stage === 3 ? exportPreview.slice(0, 3).map(([name,...cells]) =>
          <tr key={name}><th scope="row">{name}</th>{cells.map((cell, i) => <td key={i}>{cell}</td>)}</tr>
        ) : grid.map((row, r) => (
          <tr key={r}><th scope="row">{String(r + 1).padStart(2, "0")}</th>{row.map((shift, d) => (
            <td key={d} title={shift} data-off={shift === "Off"} data-changed={shift !== example.stages[0][r][d]}>
              {shift === "Training AM" ? "TR" : shift.split(" ")[0]}{shift.includes("supervisor") ? "*" : ""}
            </td>
          ))}</tr>
        ))}</tbody>
      </table>}
      {stage !== 1 && <div className="openingSummary">{stage === 0 ? "1 assignment uncovered · Too little rest" : stage === 2 ? "All 28 assignments covered · 232 hours · Rest rules met" : "Schedule worksheet · .xlsx"}</div>}
    </div>
  </div>;
}

function Cover() {
  const [stage, setStage] = useState(0);
  const sequence = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chapters = Array.from(sequence.current!.querySelectorAll("article"));
    let frame = 0;
    function update() {
      frame = 0;
      const trigger = window.innerHeight * 0.57;
      const index = [...chapters].reverse().findIndex(chapter => chapter.getBoundingClientRect().top <= trigger);
      setStage(index < 0 ? 0 : chapters.length - 1 - index);
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <section className="productOpening" aria-label="From Excel to a finished roster">
      <header>
        <Wordmark />
        <nav aria-label="Main">
          <a href="#fshift">Shift</a>
          <a href="#fincident">Incident</a>
          <a href="#fstory">Our story</a>
        </nav>
        <a className="book" href="#fcontact">Let’s talk <Arrow /></a>
      </header>
      <div className="openingCopy workflowIntro">
        <div>
          <div className="eyebrow">TideMark Shift · Hotel scheduling</div>
          <h1>Stop rebuilding <em>the roster.</em></h1>
          <p>See how one front desk request moves from a spreadsheet problem to a schedule your team can use.</p>
          <a className="explore" href="#workflow"><Arrow /> Follow the roster</a>
        </div>
        <img src="/photography/door.webp" alt="Concierges at a hotel entrance" fetchPriority="high" />
      </div>
      <div className="workflow" id="workflow" ref={sequence} data-scene={stage}>
        <div className="workflowBackdrop" aria-hidden="true"><div/><div/><div/><div/></div>
        <div className="workflowDisplay" aria-hidden="true">
          <div className="hotelSection">
            <div className="hotelFloor hotelFloorPhoto">
              <img src="/photography/cart.webp" alt="" loading="lazy" />
              <span>Guest floor <small>Arrivals and service</small></span>
            </div>
            <div className="hotelFloor hotelFloorDesk">
              <span>Front desk <small>{workflow[stage].label}</small></span>
              <div className="workflowRail">{workflow.map(({label}, i) => <span key={label} data-active={stage === i}>{label}</span>)}</div>
              <WorkflowFrame stage={stage} />
            </div>
            <div className="hotelFloor hotelFloorOffice"><span>Back office <small>{stage === 3 ? "Excel file ready" : "Manager reviews the schedule"}</small></span></div>
          </div>
        </div>
        <div className="workflowChapters">
          {workflow.map(({label,title,text}, i) => <article key={label}>
            <span className="eyebrow">{label}</span>
            <h2>{title}</h2>
            <p>{text}</p>
            <div className="workflowInline"><WorkflowFrame stage={i} /></div>
            <p className="workflowResult">{["1 assignment uncovered · Too little rest between shifts", "", "All 28 assignments covered · 232 hours · Rest rules met", ""][i]}</p>
            {i === 3 && <a className="openingNext" href="/examples/front-desk-sample.xlsx" download>Download the Excel schedule <Arrow /></a>}
            {i === 3 && <p className="workflowFilmLink"><a href="#film-title">Watch the narrated four-week case ↓</a></p>}
          </article>)}
        </div>
      </div>
    </section>
  );
}

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const steps = [
  {
    label: "Draft",
    action: "Try Sunday PM",
    note: "Member 01 wants Sunday evening. They currently work Sunday morning and supervise Monday morning.",
  },
  {
    label: "Single edit",
    action: "See Shift’s alternative",
    note: "Changing Sunday alone leaves the morning desk short. Sunday evening also ends too close to Monday’s early start for Member 01.",
  },
  {
    label: "Alternative",
    action: "Reset the draft",
    note: "Members 01 and 02 trade Sunday shifts. Member 02 takes Monday’s supervisor shift. Member 01 covers Thursday morning instead, giving Member 02 Wednesday and Thursday off.",
  },
];
const measures = [
  "Staffing slots filled",
  "Scheduled hours",
  "Consecutive breaks",
  "Preferred shifts",
  "Pending days off granted",
  "Approved requests kept",
  "Hard rule violations",
];
function Comparison({ values }: { values: number[][] }) {
  return (
    <table className="comparison">
      <thead>
        <tr>
          <th scope="col">Measure</th>
          <th scope="col">Draft</th>
          <th scope="col">New plan</th>
        </tr>
      </thead>
      <tbody>
        {measures.map((name, i) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{values[0][i].toLocaleString("en-CA")}</td>
            <td>{values[1][i].toLocaleString("en-CA")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Week() {
  const [stage, setStage] = useState(0);
  const grid = example.stages[stage];
  const totals = example.weekly[stage];
  return (
    <div className="paper example" id="week">
      <div className="folio">
        <span>1–7 March 2026</span> Synthetic example
      </div>
      <h3>“Could I work Sunday evening?”</h3>
      <div role="group" aria-label="Compare schedules" className="pages">
        {steps.map(({ label }, i) => (
          <button
            type="button"
            key={label}
            aria-pressed={i === stage}
            onClick={() => setStage(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <table className="rota" data-stage={stage}>
        <caption>
          {steps[stage].label} for seven team members. Highlighted cells differ
          from the draft.
        </caption>
        <thead>
          <tr>
            <th scope="col">Team</th>
            {days.map((day) => (
              <th scope="col" key={day}>
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.map((row, r) => (
            <tr key={r}>
              <th scope="row">0{r + 1}</th>
              {row.map((shift, d) => {
                const changed = shift !== example.stages[0][r][d];
                const text =
                  shift === "Training AM"
                    ? "TR"
                    : shift === "GY night audit"
                      ? "NT"
                      : shift.split(" ")[0];
                return (
                  <td
                    key={d}
                    data-changed={changed}
                    data-off={shift === "Off"}
                    data-focus={stage < 2 && r === 0 && d < 2}
                    aria-label={shift + (changed ? ", changed" : "")}
                    title={shift}
                  >
                    <span key={shift}>
                      {text}
                      {shift.includes("supervisor") ? "*" : ""}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="legend">
        AM / PM · Desk &nbsp; * Supervisor &nbsp; NT · Night audit &nbsp; TR ·
        AM training
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div className="counts">
          <strong>{totals[0]}/28 staffed</strong>
          <span>{totals[1]} hours</span>
          <span>
            {totals[6]} rule {totals[6] === 1 ? "conflict" : "conflicts"}
          </span>
        </div>
        <p className="weekNote">{steps[stage].note}</p>
      </div>
      <button
        className="action"
        type="button"
        onClick={() => setStage((stage + 1) % steps.length)}
      >
        {steps[stage].action}
        <Arrow back={stage === 2} />
      </button>
      <details>
        <summary>Compare the two workable schedules</summary>
        <p>
          Six assignments change across two people. Both keep their 40 hours.
          The other five schedules stay exactly the same.
        </p>
        <Comparison values={[example.weekly[0], example.weekly[2]]} />
        <p>
          A break counts when a person has consecutive days off. This
          walkthrough replays a recorded test with fictional staff.
        </p>
      </details>
    </div>
  );
}

function FourWeeks() {
  return (
    <section className="film" aria-labelledby="film-title">
      <div>
        <span className="eyebrow">Four-week scheduling example</span>
        <h2 id="film-title">
          Why Sunday <em>starts on Wednesday.</em>
        </h2>
        <p>
          Member 11 wants Sunday morning. They already work Tuesday through
          Saturday. Adding Sunday would mean six days in a row.
        </p>
        <p>
          With the first week locked, Shift couldn’t grant the request while
          keeping coverage and everyone’s weekly hours fixed. Trading Monday and
          Wednesday mornings with Member 05 opened a day of rest.
        </p>
      </div>
      <div>
        <video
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
        <p className="fine">
          1 min 27 sec · Synthetic scheduling example with Higgsfield-generated office footage. This test used an
          optional planning workspace that searches all four weeks together. A
          standard four-week build may plan one week at a time.
        </p>
      </div>
      <details>
        <summary>See all 17 changes and the trade-offs</summary>
        <div className="evidence">
          <div>
            <h3>Same staffing. Five more breaks.</h3>
            <p>
              Six of 15 schedules changed. Every person kept the same hours each
              week. Week 3 stayed untouched.
            </p>
            <Comparison values={example.monthly} />
            <p>
              Member 10 lost one preferred shift. Member 15 got Monday off but
              picked up an extra overnight they didn’t prefer.
            </p>
          </div>
          <table className="comparison changes">
            <caption>March 2026 · GY means overnight</caption>
            <thead>
              <tr>
                <th>Day</th>
                <th>Member</th>
                <th>Draft</th>
                <th>New plan</th>
              </tr>
            </thead>
            <tbody>
              {example.changes.map((c) => (
                <tr key={c.day + "-" + c.member}>
                  <td>{c.day}</td>
                  <td>{String(c.member).padStart(2, "0")}</td>
                  <td>{c.before}</td>
                  <td>{c.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

function Shift() {
  return (
    <>
      <section className="chapter shift" id="fshift">
        <div className="chapterIntro">
          <span className="eyebrow">01 &nbsp; / &nbsp; Scheduling</span>
          <h2>
            TideMark <em>Shift</em>
          </h2>
          <p>
            Tell Shift who can work and how many people you need. It searches
            for a schedule, then shows you where requests and coverage compete.
          </p>
          <ol className="process">
            <li>
              <strong>Set staffing needs.</strong> Enter headcounts by date,
              shift and role. A busy check-in might call for a second desk agent
              alongside the supervisor.
            </li>
            <li>
              <strong>Separate rules from requests.</strong> Record
              qualifications, availability, approved leave and rest limits. A
              requested evening shift is a preference. Approved leave blocks an
              assignment.
            </li>
            <li>
              <strong>Build the draft.</strong> Choose a week or four weeks.
              Shift tests combinations against your rules and staffing needs.
              You choose whether to prioritise consecutive days off or protect
              preferred shifts.
            </li>
            <li>
              <strong>Review and publish.</strong> Check uncovered shifts and
              open the Quality report to see each person’s hours, split days off
              and missed preferences. Adjust the draft, keep key assignments in
              place during a rebuild. Publish when ready or export the roster as an Excel workbook.
            </li>
          </ol>
          <p className="timingNote"><strong>0.58 seconds</strong> was the median time to build a draft in five local tests with a fictional team of 15. Review and Excel export happen afterward.</p>
          <details className="priorities">
            <summary>How does Shift choose between two workable weeks?</summary>
            <p>
              Imagine two drafts cover the same shifts and give everyone the
              same hours. In one, a desk agent gets their preferred mornings. In
              the other, they work an evening but get two days off together.
            </p>
            <p>
              With <strong>Strong consecutive breaks</strong>, the Standard
              builder works on coverage and weekly hours first, then consecutive
              days off, then preferences. With{" "}
              <strong>Protect preferences</strong>, it protects preference
              matches before improving breaks.
            </p>
            <p>
              If two people could get the break, Shift can look back at four to
              eight weeks of published schedules and favour someone who has
              repeatedly had split days off.
            </p>
          </details>
          <a className="lineLink" href="#fcontact">
            Request a walkthrough <Arrow />
          </a>
        </div>
        <Week />
      </section>
      <FourWeeks />
    </>
  );
}

const report = [
  {
    title: "Shift notes",
    body: "18:10 — Guest called about water near the east lifts. Called engineering. Sam put a sign out. Floor dry at 18:32.",
  },
  {
    title: "Privacy preview",
    body: "Sam → [PERSON_1]. Review the names and contact details Incident detected in your browser. Mask anything it missed before sending the notes for AI analysis.",
    answer: "[PERSON_1] put a sign out.",
  },
  {
    title: "Follow-up",
    body: "Who confirmed the floor was dry at 18:32?",
    answer: "I checked it myself on the way back to the front desk.",
  },
  {
    title: "Draft report",
    body: "At 18:10, a guest reported water near the east lifts. I contacted Engineering, and Sam placed a sign in the area. At 18:32, I confirmed that the floor was dry.",
  },
];

function Incident() {
  const [step, setStep] = useState(0);
  return (
    <section className="chapter incident" id="fincident">
      <div className="chapterIntro">
        <span className="eyebrow">02 &nbsp; / &nbsp; Reporting</span>
        <h2>
          TideMark <em>Incident</em>
        </h2>
        <p>
          Type or dictate what happened. Incident helps you separate what
          someone reported from what you saw yourself.
        </p>
        <ol className="process">
          <li>
            <strong>Review the privacy preview.</strong> Check the masked notes
            before they go to the AI. You can hide additional details yourself.
          </li>
          <li>
            <strong>Fill in missing facts.</strong> Incident selects a BC
            checklist and asks for details missing from the notes. In this
            example, who checked the floor?
          </li>
          <li>
            <strong>Check the draft.</strong> Compare the report with your notes
            and answers. Review flagged discrepancies and correct any errors.
          </li>
          <li>
            <strong>Export your copy.</strong> Your browser restores the masked
            details locally. Add your letterhead and export a PDF or editable
            Word document.
          </li>
        </ol>
        <a
          className="lineLink"
          href="https://incident.gettidemark.com"
          target="_blank"
          rel="noreferrer"
        >
          Open Incident for free <Arrow />
        </a>
      </div>
      <div className="paper">
        <div className="folio">
          <span>East lifts</span>Sample incident
        </div>
        <div className="pages" role="group" aria-label="Report stages">
          {["Notes", "Privacy", "Checklist", "Report"].map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={i === step}
              onClick={() => setStep(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="page" aria-live="polite" aria-atomic="true">
          <div key={step}>
            <h3>{report[step].title}</h3>
            <p>{report[step].body}</p>
            {report[step].answer && (
              <blockquote>{report[step].answer}</blockquote>
            )}
          </div>
        </div>
        <button
          className="action"
          type="button"
          onClick={() => setStep((step + 1) % report.length)}
        >
          {
            [
              "Review private details",
              "Check missing details",
              "Read the draft",
              "Back to notes",
            ][step]
          }{" "}
          <Arrow back={step === report.length - 1} />
        </button>
        <a
          className="verify"
          href="https://incident.gettidemark.com/verify"
          target="_blank"
          rel="noreferrer"
        >
          Verify an existing report ↗
        </a>
      </div>
    </section>
  );
}

function Contact() {
  const formSuccessRef = useRef<HTMLDivElement>(null);
  const formErrorRef = useRef<HTMLParagraphElement>(null);
  const [formState, setFormState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  useEffect(() => {
    if (formState === "sent") {
      formSuccessRef.current?.focus();
    } else if (formState === "error") {
      formErrorRef.current?.focus();
    }
  }, [formState]);
  const formspreeUrl =
    import.meta.env?.VITE_FORMSPREE_URL ?? "https://formspree.io/f/xlgadqyd";
  async function sendRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setFormState("sending");
    try {
      const response = await fetch(formspreeUrl, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Request failed");
      setFormState("sent");
    } catch {
      setFormState("error");
    }
  }
  return (
    <section className="contact" id="fcontact">
      <div>
        <span className="eyebrow">Personal walkthrough</span>
        <h2>
          Tell me about <em>your hotel.</em>
        </h2>
        <p>
          Bring a scheduling challenge or a question about incident reports.
          I’ll follow up personally.
        </p>
      </div>
      <form onSubmit={sendRequest} aria-label="Request a walkthrough">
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
        {formState === "sent" ? (
          <div
            className="fFormSuccess"
            role="status"
            ref={formSuccessRef}
            tabIndex={-1}
          >
            <h3>Request received. I’ll be in touch soon.</h3>
            <p>
              Thanks for reaching out. I’ll reply to the email you shared to
              arrange a walkthrough.
            </p>
          </div>
        ) : (
          <>
            <div className="fFormRow">
              <label>
                Your name
                <input name="name" autoComplete="name" required />
              </label>
              <label>
                Work email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
            </div>
            <label>
              I’m interested in
              <select name="interest" defaultValue="TideMark Shift">
                <option>TideMark Shift</option>
                <option>TideMark Incident</option>
                <option>Both products</option>
              </select>
            </label>
            <label>
              A little about your property <span>(optional)</span>
              <textarea
                name="setup_goal"
                rows={3}
                placeholder="Your team size, your scheduling challenges, or how you handle incident reports today."
              />
            </label>
            <button
              className="fButton"
              type="submit"
              disabled={formState === "sending"}
            >
              {formState === "sending"
                ? "Sending request…"
                : "Request a walkthrough"}
              <Arrow />
            </button>
            {formState === "error" && (
              <p
                className="fFormError"
                role="alert"
                ref={formErrorRef}
                tabIndex={-1}
              >
                Your request couldn’t be sent. Your details are still here.
                Please try again, or contact Oguzhan on{" "}
                <a href="https://www.linkedin.com/in/oguzhangur">LinkedIn</a>.
              </p>
            )}
            <p className="fFormNote">
              Goes straight to Oguzhan. No marketing emails.
            </p>
          </>
        )}
      </form>
    </section>
  );
}

function Interlude({
  src,
  alt,
  children,
}: {
  src: string;
  alt: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="interlude">
      <img src={"/photography/" + src + ".jpg"} alt={alt} loading="lazy" />
      <figcaption>{children}</figcaption>
    </figure>
  );
}

export default function House() {
  return (
    <div id="top">
      <a className="skip" href="#fshift">
        Skip to products
      </a>
      <Cover />
      <main>
        <Shift />
        <Interlude
          src="service"
          alt="A member of staff preparing a dining room before service"
        >
          <span>Before the doors open,</span>{" "}
          <em>the team is already at work.</em>
        </Interlude>
        <Incident />
        <section id="fstory" className="story">
          <div>
            <img
              src="/photography/corridor.webp"
              alt="A housekeeping cart in a hotel corridor"
              loading="lazy"
            />
          </div>
          <div>
            <span className="eyebrow">A note from the founder</span>
            <h2>
              On the other side <em>of the desk.</em>
            </h2>
            <p>
              I work in hotel operations in British Columbia. I built TideMark
              because I know how much work goes into the decisions guests rarely
              see.
            </p>
            <p>
              When someone asks for Sunday evening, I want to know who can cover
              the desk and what it means for their week. When a guest reports a
              problem, I want the next manager to know exactly what we did.
            </p>
            <a
              className="lineLink"
              href="https://www.linkedin.com/in/oguzhangur"
              rel="noreferrer"
              target="_blank"
            >
              Oguzhan Gur, founder <Arrow />
            </a>
          </div>
        </section>
        <Contact />
      </main>
      <footer>
        <Wordmark />
        <span>British Columbia, Canada</span>
        <a href="/photography/credits.txt">Photography</a>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}
