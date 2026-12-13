import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const root = path.resolve(import.meta.dirname, "..");

const vite = await createServer({
  root,
  server: { middlewareMode: true, ws: false },
  appType: "custom",
  logLevel: "silent",
});

test.after(async () => {
  await vite.close();
});

const { default: FreshExperience } = await vite.ssrLoadModule(
  "/src/FreshExperience.tsx",
);
const { default: ProductIllustration } = await vite.ssrLoadModule(
  "/src/ProductIllustration.tsx",
);
const { default: IncidentIllustration } = await vite.ssrLoadModule(
  "/src/IncidentIllustration.tsx",
);
const { HERO_MODES, HERO_TEAM, analyzeHeroSchedule } = await vite.ssrLoadModule(
  "/src/hero-puzzle-data.ts",
);

test("TideMark connects the live homepage to the 30-person walkthrough, workbook, and product destinations", async () => {
  const { default: TideMark } = await vite.ssrLoadModule("/src/TideMark.tsx");
  const html = renderToStaticMarkup(React.createElement(TideMark));
  const main = fs.readFileSync(path.join(root, "src/main.tsx"), "utf8");
  const example = JSON.parse(
    fs.readFileSync(path.join(root, "src/front-desk-example.json"), "utf8"),
  );
  assert.match(main, /<TideMark \/>/);
  assert.match(html, /Thirty people on the desk\. Three weeks in your head\./);
  assert.match(html, /Daniel Reyes/);
  assert.match(html, /10 days worked in a row/);
  assert.match(html, /Week Quality report/);
  assert.match(html, /Download Excel schedule \(\.xlsx\)/);
  assert.match(html, /aria-label="Request a walkthrough"/);
  assert.match(html, /href="https:\/\/incident\.gettidemark\.com"/);
  assert.match(html, /<video[^>]+preload="none"/);
  assert.equal(example.weeks.length, 3);
  assert.ok(example.weeks.every((w: { roster: unknown[] }) => w.roster.length === 30));
  assert.equal(example.totals.covered_units, example.totals.required_units);
  assert.equal(example.totals.approved_honoured, example.totals.approved_requests);
  assert.equal(example.totals.hard_errors, 0);
  for (const file of ["next-week.mp4", "next-week.vtt", "next-week.jpg", "front-desk-three-weeks.xlsx"]) {
    assert.ok(fs.existsSync(path.join(root, "public/examples", file)));
  }
  assert.ok(fs.existsSync(path.join(root, "public/film/peak-arrivals.jpg")));
  for (const [, hash] of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(html.includes('id="' + hash + '"'), hash);
  }
});

test("package.json keeps build tools in devDependencies", () => {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(root, "package.json"), "utf8"),
  );
  assert.equal(pkg.dependencies.vite, undefined);
  assert.equal(pkg.dependencies.typescript, undefined);
  assert.equal(pkg.dependencies["@vitejs/plugin-react"], undefined);
  assert.ok(pkg.devDependencies.vite);
  assert.ok(pkg.devDependencies.typescript);
  assert.ok(pkg.devDependencies["@vitejs/plugin-react"]);
});

test("fresh.css enforces overflow guard, focus contrast, and zero dead legacy rules", () => {
  const css = fs.readFileSync(path.join(root, "src/fresh.css"), "utf8");
  assert.doesNotMatch(css, /@import\s+url/);
  assert.doesNotMatch(css, /transition:\s*all/i);
  assert.match(css, /overflow-x:\s*clip/);
  assert.match(css, /\[tabindex="0"\]:focus-visible/);
  assert.match(css, /background:\s*#9e6b16/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /@keyframes\s+fSlideInNext/);
  assert.match(css, /@keyframes\s+fSlideInPrev/);
  assert.doesNotMatch(
    css,
    /\.fPilot\b|\.fDesktopBreak\b|\.fLead\b|\.fContactNote\b|\.fStoryMark\b|\.piDemoLabel\b|\.piState\b|\.piTag\b/,
  );
});

test("FreshExperience.tsx uses semantic tablist/tab keyboard nav and Formspree env support", () => {
  const tsx = fs.readFileSync(
    path.join(root, "src/FreshExperience.tsx"),
    "utf8",
  );
  assert.match(tsx, /role="tablist"/);
  assert.match(tsx, /role="tab"/);
  assert.match(tsx, /role="tabpanel"/);
  assert.match(tsx, /onKeyDown=\{handleTabKeyDown\}/);
  assert.match(tsx, /Math\.abs\(dx\)\s*>=\s*40/);
  assert.match(tsx, /VITE_FORMSPREE_URL/);
  assert.match(tsx, /name="_gotcha"/);
  assert.doesNotMatch(tsx, /fPilot|fStoryMark/);
  assert.doesNotMatch(tsx, /Swipe to explore/);
});

test("ProductIllustration.tsx omits decorative badges and uses explicit button types", () => {
  const tsx = fs.readFileSync(
    path.join(root, "src/ProductIllustration.tsx"),
    "utf8",
  );
  assert.doesNotMatch(tsx, /piDemoLabel|piState|piTag/);
  assert.doesNotMatch(tsx, /arrivals \+ departures/);
  const buttons = tsx.match(/<button\b[^>]*>/g) ?? [];
  assert.ok(buttons.length > 0);
  for (const btn of buttons) {
    assert.match(btn, /type="button"/);
  }
});

test("IncidentIllustration.tsx omits decorative badges and uses explicit button types", () => {
  const tsx = fs.readFileSync(
    path.join(root, "src/IncidentIllustration.tsx"),
    "utf8",
  );
  assert.doesNotMatch(tsx, /piDemoLabel|piState|piTag|iiDemoLabel|iiBadge/);
  const buttons = tsx.match(/<button\b[^>]*>/g) ?? [];
  assert.ok(buttons.length > 0);
  for (const btn of buttons) {
    assert.match(btn, /type="button"/);
  }
});

test("FreshExperience SSR renders hero, tidal canvas, 5-person puzzle, tablist, story, form, and footer", () => {
  const html = renderToStaticMarkup(React.createElement(FreshExperience));
  assert.match(html, /<canvas class="fTidalCanvas" aria-hidden="true"><\/canvas>/);
  assert.match(html, /<h1>The rhythm <em>of a hotel./);
  assert.match(html, /<video[^>]+preload="none"[^>]+poster="\/dawn.jpg"/);
  assert.match(html, /aria-label="Play hotel film"/);
  assert.match(html, /href="#week"/);
  assert.match(html, /id="week"/);
  assert.match(html, /Can Morgan have/);
  for (const time of ["06:00", "15:00", "22:00"]) {
    assert.ok(html.includes(time));
  }
  assert.match(html, /Schedule score/);
  for (const label of ["Manual draft", "Balance shifts", "Morgan Sun off"]) {
    assert.match(html, new RegExp(`>${label}</button>`));
  }
  for (const person of HERO_TEAM) {
    assert.match(html, new RegExp(`>${person.name}</span>`));
  }
  assert.match(html, /id="f-tour-tab-0"[^>]*aria-selected="true"[^>]*tabindex="0"/);
  assert.match(html, /id="f-tour-tab-1"[^>]*aria-selected="false"[^>]*tabindex="-1"/);
  assert.match(html, /id="f-tour-panel"[^>]*role="tabpanel"[^>]*tabindex="0"/);
  assert.match(html, /<a href="#fshift">Shift<\/a>/);
  assert.match(html, /<a href="#fincident">Incident<\/a>/);
  assert.match(html, /<a href="#fstory">Our story<\/a>/);
  assert.match(html, /<h2>TideMark Shift<\/h2>/);
  assert.match(html, /aria-label="Choose a time of day"/);
  assert.match(html, /id="fincident"/);
  assert.match(html, /<h2>TideMark Incident<\/h2>/);
  assert.match(html, /href="https:\/\/incident\.gettidemark\.com"/);
  assert.match(html, /href="https:\/\/incident\.gettidemark\.com\/verify"/);
  assert.match(html, /id="f-incident-tab-0"[^>]*aria-selected="true"[^>]*tabindex="0"/);
  assert.match(html, /id="f-incident-tab-1"[^>]*aria-selected="false"[^>]*tabindex="-1"/);
  assert.match(html, /id="f-incident-panel"[^>]*role="tabpanel"[^>]*tabindex="0"/);
  assert.match(html, /\[PERSON_1\]/);
  assert.match(html, /\[PHONE_1\]/);
  assert.match(html, /From the other side of the desk\./);
  assert.match(html, /aria-label="Request a walkthrough"/);
  assert.match(
    html,
    /<footer class="fFooter fWidth"><a class="fBrand" href="#ftop" aria-label="TideMark home">/,
  );
  // Ensure .fSwipeControls > div no longer carries a duplicate aria-live="polite"
  assert.doesNotMatch(
    html,
    /<div class="fSwipeControls"[^>]*>.*?<div aria-live="polite"/,
  );
});

test("ProductIllustration SSR renders all 4 product views cleanly", () => {
  const expected = [
    { view: 0, heading: "The weekly schedule", text: "October 18–24 · Draft" },
    { view: 1, heading: "Staffing needs", text: "Busy-day rule · Front desk" },
    { view: 2, heading: "Time off &amp; preferences", text: "Illustrative time-off calendar, October 18 to 31" },
    { view: 3, heading: "Leave planner", text: "Example coverage check" },
  ];
  for (const item of expected) {
    const html = renderToStaticMarkup(
      React.createElement(ProductIllustration, { view: item.view }),
    );
    assert.match(html, new RegExp(`<h3>${item.heading}</h3>`));
    assert.match(html, new RegExp(item.text));
  }
});

test("IncidentIllustration SSR renders all 4 workflow views cleanly", () => {
  const expected = [
    {
      view: 0,
      heading: "Hide private details",
      checks: [/\[PERSON_1\]/, /\[PHONE_1\]/, /\[BUSINESS_1\]/, /Detected names stay on your device/],
    },
    {
      view: 1,
      heading: "BC checklists",
      checks: [/16 BC workplace &amp; hotel guides/, /unclear wording/, /Was a wet-floor sign up\?/],
    },
    {
      view: 2,
      heading: "Draft &amp; fact check",
      checks: [/Key details kept/, /Important refusals/],
    },
    {
      view: 3,
      heading: "PDF, Word &amp; QR seal",
      checks: [/PDF &amp; Word \(\.docx\)/, /Verified UTC/, /Restored locally in your browser/],
    },
  ];
  for (const item of expected) {
    const html = renderToStaticMarkup(
      React.createElement(IncidentIllustration, { view: item.view }),
    );
    assert.match(html, new RegExp(`<h3>${item.heading}</h3>`));
    for (const pattern of item.checks) {
      assert.match(html, pattern);
    }
  }
});

test("hero-puzzle-data schedules satisfy coverage, hard rules, and exact trade-off outcomes", () => {
  const manual = HERO_MODES.find((m: { id: string }) => m.id === "manual");
  const balanced = HERO_MODES.find((m: { id: string }) => m.id === "balanced");
  const request = HERO_MODES.find((m: { id: string }) => m.id === "request");
  assert.ok(manual && balanced && request);

  const manualStats = analyzeHeroSchedule(manual.grid);
  assert.equal(manualStats.coveredShifts, 24);
  assert.equal(manualStats.requiredShifts, 24);
  assert.equal(manualStats.hardRulesMet, true);
  assert.equal(manualStats.tightTurnarounds.length, 2);
  assert.equal(manualStats.consecutiveRestCount, 1);
  assert.equal(manualStats.shiftMismatches.length, 4);
  assert.equal(manualStats.morganSunOff, false);
  assert.equal(manualStats.scheduleScore, 63);
  assert.deepEqual(manualStats.employeeScores, [44, 19, 94, 76, 82]);

  const balancedStats = analyzeHeroSchedule(balanced.grid);
  assert.equal(balancedStats.coveredShifts, 24);
  assert.equal(balancedStats.requiredShifts, 24);
  assert.equal(balancedStats.hardRulesMet, true);
  assert.equal(balancedStats.tightTurnarounds.length, 0);
  assert.equal(balancedStats.consecutiveRestCount, 5);
  assert.equal(balancedStats.shiftMismatches.length, 0);
  assert.equal(balancedStats.morganSunOff, false);
  assert.equal(balancedStats.scheduleScore, 95);
  assert.deepEqual(balancedStats.employeeScores, [100, 75, 100, 100, 100]);

  const requestStats = analyzeHeroSchedule(request.grid);
  assert.equal(requestStats.coveredShifts, 24);
  assert.equal(requestStats.requiredShifts, 24);
  assert.equal(requestStats.hardRulesMet, true);
  assert.equal(requestStats.tightTurnarounds.length, 0);
  assert.equal(requestStats.consecutiveRestCount, 5);
  assert.equal(requestStats.shiftMismatches.length, 2);
  assert.equal(requestStats.scheduleScore, 98);
  assert.deepEqual(requestStats.employeeScores, [88, 100, 100, 100, 100]);
  assert.deepEqual(
    requestStats.shiftMismatches.map((m: { row: number; day: number; shift: string }) => [
      m.row,
      m.day,
      m.shift,
    ]),
    [
      [0, 2, "Mid"],
      [0, 3, "Mid"],
    ],
  );
  assert.equal(requestStats.morganSunOff, true);

  let diffManualToBalanced = 0;
  let diffBalancedToRequest = 0;
  for (let r = 0; r < HERO_TEAM.length; r++) {
    for (let d = 0; d < 7; d++) {
      if (manual.grid[r][d] !== balanced.grid[r][d]) diffManualToBalanced++;
      if (balanced.grid[r][d] !== request.grid[r][d]) diffBalancedToRequest++;
    }
  }
  assert.equal(diffManualToBalanced, 13);
  assert.equal(diffBalancedToRequest, 12);
});

test("Shift walkthrough matches both frozen synthetic cases",()=>{
 const {stages,weekly,monthly,changes}=JSON.parse(fs.readFileSync(path.join(root,"src/shift-examples.json"),"utf8"));
 const [draft,edit,plan]=stages;
 assert.ok(stages.every(grid=>grid.length===7 && grid.every(row=>row.length===7)));
 assert.equal(draft[0][0],"AM front desk");
 assert.equal(edit[0][0],"PM front desk");
 assert.equal(plan[0][0],"PM front desk");
 assert.equal(plan[0][1],"Off");
 assert.equal(plan.flat().filter((v,i)=>draft.flat()[i]!==v).length,6);
 for(let i=0;i<7;i++){
  assert.deepEqual(draft.map(row=>row[i]).sort(),plan.map(row=>row[i]).sort());
  assert.equal(draft[i].filter(v=>v==="Off").length,plan[i].filter(v=>v==="Off").length);
 }
 assert.deepEqual(weekly.map(row=>row.slice(0,4)),[[28,232,4,12],[27,232,4,13],[28,232,5,14]]);
 assert.deepEqual(monthly,[[208,1696,46,87,6,4,0],[208,1696,51,88,7,4,0]]);
 assert.equal(new Set(changes.map(c=>c.member)).size,6);
 assert.deepEqual([0,1,2,3].map(w=>changes.filter(c=>Math.floor((c.day-1)/7)===w).length),[4,9,0,4]);
});
