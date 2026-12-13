import { useState } from "react";

function SealQr() {
  return (
    <svg
      className="iiQrSvg"
      viewBox="0 0 21 21"
      width="42"
      height="42"
      aria-hidden="true"
    >
      <rect width="21" height="21" rx="2" fill="#ffffff" />
      <path
        fill="#161513"
        d="M1 1h7v7H1V1zm1 1v5h5V2H2zm1.5 1.5h2v2h-2v-2zM13 1h7v7h-7V1zm1 1v5h5V2h-5zm1.5 1.5h2v2h-2v-2zM1 13h7v7H1v-7zm1 1v5h5v-5H2zm1.5 1.5h2v2h-2v-2zM9 2h2v2H9V2zm1 3h2v2h-2V5zM9 8h2v2H9V8zm3 1h2v2h-2V9zm3-1h2v2h-2V8zm3 2h2v2h-2v-2zm-9 2h2v2H9v-2zm3 1h2v2h-2v-2zm3-1h2v2h-2v-2zm-6 3h2v2H9v-2zm3 2h2v2h-2v-2zm3-2h3v2h-3v-2zm3 3h2v2h-2v-2zm-3 1h2v2h-2v-2z"
      />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="m5 10 3 3 7-7"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function IncidentIllustration({ view }: { view: number }) {
  const [maskProperty, setMaskProperty] = useState(true);
  const [showScrubbed, setShowScrubbed] = useState(true);
  const [playbook, setPlaybook] = useState<"slip" | "worksafebc">("slip");
  const [signAnswered, setSignAnswered] = useState(false);
  const [simulateDrift, setSimulateDrift] = useState(false);
  const [useLetterhead, setUseLetterhead] = useState(true);

  const titles = [
    "Hide private details",
    "BC checklists",
    "Draft & fact check",
    "PDF, Word & QR seal",
  ];

  const subtitles = [
    "Step 1 · Detected names stay on your device",
    "Step 2 · 16 BC workplace & hotel guides · Flags gaps",
    "Step 3 · Typed, dictated, or BC sample notes checked",
    "Step 4 · Restored locally in your browser · QR seal",
  ];

  return (
    <figure className="iiFigure">
      <div className="iiStage">
        <div className="iiAppBar">
          <span className="iiWordmark">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect
                x="3.5"
                y="3.5"
                width="17"
                height="17"
                rx="3.5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M7.5 9h9M7.5 12.5h6M7.5 16h4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            TideMark Incident
          </span>
          <span>Runs in your browser</span>
        </div>

        <div className="iiCanvas">
          <div className="iiHeading">
            <div>
              <h3>{titles[view]}</h3>
              <p>{subtitles[view]}</p>
            </div>
          </div>

          {view === 0 && (
            <>
              <div
                className="iiToggle"
                role="group"
                aria-label="Preview note mode"
              >
                <button
                  type="button"
                  aria-pressed={showScrubbed}
                  onClick={() => setShowScrubbed(true)}
                >
                  Safe version
                </button>
                <button
                  type="button"
                  aria-pressed={!showScrubbed}
                  onClick={() => setShowScrubbed(false)}
                >
                  Original note
                </button>
              </div>

              <div className="iiNoteBox" aria-live="polite">
                {showScrubbed ? (
                  <p>
                    “Guest <span className="iiToken">[PERSON_1]</span> slipped
                    near the pool entrance at{" "}
                    {maskProperty ? (
                      <span className="iiToken">[BUSINESS_1]</span>
                    ) : (
                      "Harbourview Hotel"
                    )}{" "}
                    at 8:15 pm, declined an ambulance, and gave{" "}
                    <span className="iiToken">[PHONE_1]</span>.”
                  </p>
                ) : (
                  <p>
                    “Guest Sarah Patel slipped near the pool entrance at
                    Harbourview Hotel at 8:15 pm, declined an ambulance, and
                    gave 604-555-0192.”
                  </p>
                )}
              </div>

              <table className="iiTable">
                <caption className="fSr">
                  Private details saved only on your device before your report
                  is drafted.
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Placeholder</th>
                    <th scope="col">Original detail</th>
                    <th scope="col">Where it stays</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <span className="iiToken">[PERSON_1]</span>
                    </td>
                    <td>Sarah Patel</td>
                    <td>On this device</td>
                  </tr>
                  <tr>
                    <td>
                      <span className="iiToken">[PHONE_1]</span>
                    </td>
                    <td>604-555-0192</td>
                    <td>On this device</td>
                  </tr>
                  {maskProperty && (
                    <tr>
                      <td>
                        <span className="iiToken">[BUSINESS_1]</span>
                      </td>
                      <td>Harbourview Hotel</td>
                      <td>On this device</td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="iiInsight" aria-live="polite">
                <Check />
                <p>
                  <strong>Detected names stay on your device.</strong>{" "}
                  Review every placeholder before drafting.{" "}
                  {maskProperty
                    ? "Your property name stays hidden, too."
                    : "Tap below to hide your property name as well."}
                </p>
              </div>

              <button
                type="button"
                className="iiAction"
                aria-pressed={maskProperty}
                onClick={() => setMaskProperty(!maskProperty)}
              >
                {maskProperty ? "Show hotel name" : "Hide hotel name"}
              </button>
            </>
          )}

          {view === 1 && (
            <>
              <div
                className="iiToggle"
                role="group"
                aria-label="Compare BC playbooks"
              >
                <button
                  type="button"
                  aria-pressed={playbook === "slip"}
                  onClick={() => setPlaybook("slip")}
                >
                  Guest slip &amp; fall
                </button>
                <button
                  type="button"
                  aria-pressed={playbook === "worksafebc"}
                  onClick={() => setPlaybook("worksafebc")}
                >
                  Staff injury (WorkSafeBC)
                </button>
              </div>

              {playbook === "slip" ? (
                <>
                  <div className="iiConfirmed">
                    <span>
                      <strong>Time:</strong> 8:15 pm
                    </span>
                    <span>
                      <strong>Location:</strong> Pool entrance
                    </span>
                    <span>
                      <strong>Medical help:</strong> Declined ambulance
                    </span>
                  </div>

                  <ul className="iiChecklist">
                    <li>
                      <strong>Was a wet-floor sign up?</strong>
                      <span
                        className={
                          signAnswered ? "iiStatusDone" : "iiStatusOpen"
                        }
                      >
                        {signAnswered ? "Answered: No sign up" : "Still needed"}
                      </span>
                    </li>
                    <li>
                      <strong>What was done right away?</strong>
                      <span className="iiStatusDone">
                        Area dried and caution cones placed
                      </span>
                    </li>
                  </ul>

                  <div className="iiInsight" aria-live="polite">
                    <Check />
                    <p>
                      <strong>Flags unclear wording &amp; missing facts.</strong>{" "}
                      It reads what you already typed and asks only for gaps or
                      conflicts before drafting.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="iiAction"
                    aria-pressed={signAnswered}
                    onClick={() => setSignAnswered(!signAnswered)}
                  >
                    {signAnswered
                      ? "Reset answer"
                      : "Mark sign question answered"}
                  </button>
                </>
              ) : (
                <>
                  <div className="iiConfirmed">
                    <span>
                      <strong>Person:</strong> Staff member
                    </span>
                    <span>
                      <strong>First aid log:</strong> Started
                    </span>
                  </div>

                  <ul className="iiChecklist">
                    <li>
                      <strong>First-aid attendant and care given</strong>
                      <span className="iiStatusOpen">Needed</span>
                    </li>
                    <li>
                      <strong>
                        Missed shifts or lighter duties after today
                      </strong>
                      <span className="iiStatusOpen">Needed</span>
                    </li>
                    <li>
                      <strong>
                        WorkSafeBC Form 7 three-day reporting check
                      </strong>
                      <span className="iiStatusGuided">Guided check</span>
                    </li>
                  </ul>

                  <div className="iiInsight" aria-live="polite">
                    <Check />
                    <p>
                      <strong>Picks the right BC guide automatically.</strong>{" "}
                      Covers 16 BC workplace &amp; hotel guides, bringing up
                      WorkSafeBC Form 7 details for staff injuries.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="iiAction"
                    onClick={() => setPlaybook("slip")}
                  >
                    View guest slip &amp; fall checklist
                  </button>
                </>
              )}
            </>
          )}

          {view === 2 && (
            <>
              <div className="iiNoteBox" aria-live="polite">
                {!simulateDrift ? (
                  <p>
                    At approximately 8:15 pm,{" "}
                    <span className="iiToken">[PERSON_1]</span> slipped near the
                    pool entrance at{" "}
                    <span className="iiToken">[BUSINESS_1]</span>.{" "}
                    <span className="iiToken">[PERSON_1]</span> declined an
                    ambulance at the scene and provided{" "}
                    <span className="iiToken">[PHONE_1]</span> for follow-up.
                  </p>
                ) : (
                  <p>
                    At approximately 8:15 pm,{" "}
                    <span className="iiToken">[PERSON_1]</span> slipped near the
                    pool entrance at{" "}
                    <span className="iiToken">[BUSINESS_1]</span>.{" "}
                    <span className="iiToken">[PERSON_1]</span> provided{" "}
                    <span className="iiToken">[PHONE_1]</span> for follow-up.
                  </p>
                )}
              </div>

              <dl className="iiLedger" aria-live="polite">
                <div>
                  <dt>Key details kept</dt>
                  <dd data-tone={simulateDrift ? "warn" : "ok"}>
                    {simulateDrift ? "3 of 4" : "4 of 4"}
                  </dd>
                </div>
                <div>
                  <dt>Important refusals</dt>
                  <dd data-tone={simulateDrift ? "warn" : "ok"}>
                    {simulateDrift ? "Dropped" : "Kept"}
                  </dd>
                </div>
                <div>
                  <dt>Made-up details</dt>
                  <dd data-tone="ok">0</dd>
                </div>
                <div>
                  <dt>Ready to save</dt>
                  <dd data-tone={simulateDrift ? "warn" : "ok"}>
                    {simulateDrift ? "Review needed" : "Yes"}
                  </dd>
                </div>
              </dl>

              {simulateDrift && (
                <p className="iiWarn" role="status">
                  A refusal from your notes is missing (declining an ambulance).
                  Review the draft before saving.
                </p>
              )}

              <div className="iiInsight" aria-live="polite">
                <Check />
                <p>
                  <strong>Every draft is cross-checked against your notes.</strong>{" "}
                  If a detail is dropped, added, or reworded, it is flagged
                  before saving.
                </p>
              </div>

              <button
                type="button"
                className="iiAction"
                aria-pressed={simulateDrift}
                onClick={() => setSimulateDrift(!simulateDrift)}
              >
                {simulateDrift ? "Show clean draft" : "Test a missing detail"}
              </button>
            </>
          )}

          {view === 3 && (
            <>
              <div className="iiSheet" aria-live="polite">
                <div className="iiSheetHead">
                  <strong>
                    {useLetterhead
                      ? "Harbourview Hotel · Vancouver, BC"
                      : "Standard Incident Report"}
                  </strong>
                  <span>Report #2026-104</span>
                </div>
                <p>
                  At approximately 8:15 pm,{" "}
                  <span className="iiRestored">Sarah Patel</span> slipped near
                  the pool entrance.{" "}
                  <span className="iiRestored">Sarah Patel</span> declined an
                  ambulance at the scene and provided{" "}
                  <span className="iiRestored">604-555-0192</span> for
                  follow-up.
                </p>
                <div className="iiSheetFooter">
                  <div className="iiSheetMeta">
                    <span>
                      <strong>Format:</strong> PDF &amp; Word (.docx)
                    </span>
                    <span>
                      <strong>Storage:</strong> Browser only (0 server saves)
                    </span>
                    <span>
                      <strong>Verify:</strong> incident.gettidemark.com/verify
                    </span>
                  </div>
                  <div className="iiSealBlock">
                    <SealQr />
                    <div className="iiSealText">
                      <strong>Verified UTC</strong>
                      <span>2026-11-26 04:15Z</span>
                      <span className="iiSealHash">8f3a…c91e · 0 edits</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="iiInsight" aria-live="polite">
                <Check />
                <p>
                  <strong>Restored locally in your browser.</strong> Your
                  letterhead and UTC verification seal are applied for PDF or
                  Word (.docx), with tamper checks at /verify.
                </p>
              </div>

              <button
                type="button"
                className="iiAction"
                aria-pressed={useLetterhead}
                onClick={() => setUseLetterhead(!useLetterhead)}
              >
                {useLetterhead
                  ? "Hide hotel letterhead"
                  : "Show hotel letterhead"}
              </button>
            </>
          )}
        </div>
      </div>
      <figcaption>Interactive preview with sample hotel notes.</figcaption>
    </figure>
  );
}
