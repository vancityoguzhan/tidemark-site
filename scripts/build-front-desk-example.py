"""Run from Shift's checkout with its Python environment. Pass the TideMark site path.

Builds a founder-validated 30-person Front Office reconstruction across three weeks
(Mar 1–21, 2026), solves it with Shift's multi-week CP-SAT model, verifies zero hard
rule violations and 100% coverage, and exports both the real manager Excel workbook
and the JSON data consumed by the TideMark website.
"""
from __future__ import annotations

import json
import sys
from dataclasses import asdict
from datetime import date, timedelta
from pathlib import Path

import openpyxl
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from benchmarks.solver.quality import evaluate
from src.database import Base, DBDepartment, DBEmployee, DBForecast
from src.models import Employee
from src.scheduling.catalog import ShiftSpec
from src.scheduling.decision_model import DecisionModel
from src.scheduling.decision_roster import json_safe
from src.scheduling.decision_search import SearchControl, search
from src.services.schedule_export import _build_multiweek_manager_schedule_workbook

site = Path(sys.argv[1]).resolve()
START = date(2026, 3, 1)
WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

CATALOG = [
    asdict(spec)
    for spec in [
        ShiftSpec("am", "AM", 0, 8, "07:00", "15:00"),
        ShiftSpec("pm", "PM", 1, 8, "15:00", "23:00"),
        ShiftSpec("gy", "GY", 2, 8, "23:00", "07:00", True),
        ShiftSpec("mid", "MID", 3, 8, "11:00", "19:00"),
    ]
]
ROLES = ["duty manager", "front desk", "concierge", "bell person", "night auditor"]

# (id, name, role, secondary_role, kind, min_h, max_h, pref_days, pref_shift, fixed_off, avail, dept_group, note)
STAFF = [
    # Management / Duty Managers (5 FT = 25 shifts)
    (1,  "Claire Moreau",    "duty manager", "front desk",  "full_time", 40, 40, 5, "morning_pref",   "5,6", None, "management",  "Prefers mornings"),
    (2,  "Marcus Reid",      "duty manager", "front desk",  "full_time", 40, 40, 5, "morning_pref",   "2,3", None, "management",  "Prefers mornings · Covers desk"),
    (3,  "Sofia Ramirez",    "duty manager", "front desk",  "full_time", 40, 40, 5, "afternoon_pref", "0,1", None, "management",  "Prefers evenings · Covers desk"),
    (4,  "Kenji Takahashi",  "duty manager", "front desk",  "full_time", 40, 40, 5, "afternoon_pref", "3,4", None, "management",  "Prefers evenings · Covers desk"),
    (5,  "Hannah Lindqvist", "duty manager", "front desk",  "full_time", 40, 40, 5, "morning_pref",   "1,2", None, "management",  "Prefers mornings · Covers desk"),

    # Front Desk Agents (15: 11 FT, 2 PT, 2 Casual)
    (6,  "Harper Lin",       "front desk",   None,          "full_time", 40, 40, 5, "morning_pref",   "0,6", None, "front_desk",  "Prefers mornings"),
    (7,  "Oliver Wong",      "front desk",   None,          "full_time", 40, 40, 5, "morning_pref",   "1,2", None, "front_desk",  "Prefers mornings"),
    (8,  "Maya Patel",       "front desk",   None,          "full_time", 40, 40, 5, "morning_pref",   "3,4", {"5": ["AM"]}, "front_desk", "Unavailable Friday afternoon"),
    (9,  "Noah Fujiwara",    "front desk",   None,          "full_time", 40, 40, 5, "morning_pref",   "2,3", None, "front_desk",  "Prefers mornings"),
    (10, "Chloe Bennett",    "front desk",   None,          "full_time", 40, 40, 5, "mid_pref",       "0,1", None, "front_desk",  "Prefers middays"),
    (11, "Daniel Reyes",     "front desk",   None,          "full_time", 40, 40, 5, "afternoon_pref", "1,2", None, "front_desk",  "Requested Sun Mar 8 & Fri–Sat Mar 20–21 off"),
    (12, "Amara Okafor",     "front desk",   None,          "full_time", 40, 40, 5, "afternoon_pref", "4,5", None, "front_desk",  "Prefers evenings"),
    (13, "Lucas Weber",      "front desk",   None,          "full_time", 40, 40, 5, "afternoon_pref", "2,3", None, "front_desk",  "Prefers evenings"),
    (14, "Sora Kim",         "front desk",   None,          "full_time", 40, 40, 5, "morning_pref",   "4,5", None, "front_desk",  "Prefers mornings"),
    (15, "Mateo Alvarez",    "front desk",   None,          "full_time", 40, 40, 5, "afternoon_pref", "0,1", None, "front_desk",  "Prefers evenings"),
    (16, "Nadia Haddad",     "front desk",   None,          "full_time", 40, 40, 5, "mid_pref",       "3,4", None, "front_desk",  "Prefers middays"),
    (17, "Liam O'Connor",    "front desk",   None,          "part_time", 24, 24, 3, "afternoon_pref", "1,2", {"4": "off"}, "front_desk", "Part-time · Unavailable Thursdays"),
    (18, "Zoe Campbell",     "front desk",   None,          "part_time", 24, 24, 3, "morning_pref",   "2,3", {"5": ["AM"]}, "front_desk", "Part-time · Unavailable Friday afternoon"),
    (19, "Ethan Park",       "front desk",   None,          "casual",     8, 24, None, "afternoon_pref", "1,2", {"1": "off", "2": "off"}, "front_desk", "Casual · Weekend & evening cover"),
    (20, "Mei Chen",         "front desk",   None,          "casual",     8, 24, None, "mid_pref",       "2,3", {"2": "off", "3": "off"}, "front_desk", "Casual · Peak check-in cover"),

    # Concierge (3)
    (21, "Elena Kowalski",   "concierge",    "front desk",  "full_time", 40, 40, 5, "morning_pref",   "0,1", None, "concierge",   "Concierge · Covers front desk"),
    (22, "Julian Vance",     "concierge",    "bell person", "full_time", 40, 40, 5, "afternoon_pref", "2,3", None, "concierge",   "Concierge · Covers bell desk"),
    (23, "Camille Laurent",  "concierge",    "front desk",  "part_time", 16, 24, None, "afternoon_pref", "1,2", None, "concierge",   "Part-time concierge · Covers front desk"),

    # Bell / Guest Services (3)
    (24, "Finn Callahan",    "bell person",  "concierge",   "full_time", 40, 40, 5, "morning_pref",   "3,4", None, "bell_team",   "Bell desk · Mornings"),
    (25, "Hugo Beltran",     "bell person",  "concierge",   "full_time", 40, 40, 5, "afternoon_pref", "0,1", None, "bell_team",   "Bell desk · Evenings"),
    (26, "Samir Joshi",      "bell person",  None,          "full_time", 40, 40, 5, "afternoon_pref", "2,3", None, "bell_team",   "Bell desk · Evenings"),

    # Night Audit (4)
    (27, "Riley Decker",     "night auditor", None,         "full_time", 40, 40, 5, "night_pref",     "0,1", None, "night_audit", "Night audit · Full-time"),
    (28, "Isla MacLeod",     "night auditor", None,         "full_time", 40, 40, 5, "night_pref",     "2,3", None, "night_audit", "Night audit · Full-time"),
    (29, "Ravi Gupta",       "night auditor", None,         "part_time", 24, 24, 3, "night_pref",     "3,4", None, "night_audit", "Night audit · Part-time"),
    (30, "Tessa Novak",      "night auditor", None,         "part_time", 24, 24, 3, "night_pref",     "1,2", None, "night_audit", "Night audit · Weekend relief"),
]

STAFF_META = {
    row[0]: dict(
        id=row[0],
        name=row[1],
        role=row[2],
        secondaryRole=row[3],
        employment=row[4],
        minHours=row[5],
        maxHours=row[6],
        prefShift=row[8],
        group=row[11],
        note=row[12],
    )
    for row in STAFF
}

employees = [
    Employee(
        id=eid,
        name=name,
        role=role,
        secondary_role=sec,
        employee_type=kind,
        min_hours_per_week=min_h,
        max_hours_per_week=max_h,
        preferred_work_days_per_week=pdays,
        preferred_shift=pshift,
        fixed_off_days=foff,
        availability_by_day=json.dumps(avail) if avail else None,
        max_consecutive_days=5,
        seniority_override=eid,
        flexible_start=False,
    )
    for eid, name, role, sec, kind, min_h, max_h, pdays, pshift, foff, avail, _dgrp, _note in STAFF
]

predecessor = {
    str(p.id): dict(
        consecutive_days=2 if p.id in {3, 6, 12, 21, 25} else 0,
        last_day_date=str(START - timedelta(days=1)),
        last_day_worked=(p.id in {3, 6, 12, 21, 25}),
        last_work_date=str(START - timedelta(days=1)) if (p.id in {3, 6, 12, 21, 25}) else None,
        last_shift_type="PM" if (p.id in {3, 6, 12, 21, 25}) else None,
        last_shift_catalog=CATALOG[1] if (p.id in {3, 6, 12, 21, 25}) else None,
    )
    for p in employees
}

DAILY_TEMPLATE = [
    {"0": {"duty manager": 1, "front desk": 4, "concierge": 1, "bell person": 1},
     "1": {"duty manager": 1, "front desk": 4, "concierge": 1, "bell person": 1},
     "2": {"night auditor": 2},
     "3": {"front desk": 2}},
    {"0": {"duty manager": 1, "front desk": 4, "concierge": 1, "bell person": 1},
     "1": {"duty manager": 1, "front desk": 4, "concierge": 1, "bell person": 1},
     "2": {"night auditor": 2},
     "3": {"front desk": 1}},
    {"0": {"duty manager": 1, "front desk": 4, "concierge": 1, "bell person": 1},
     "1": {"duty manager": 1, "front desk": 4, "bell person": 1},
     "2": {"night auditor": 2},
     "3": {"front desk": 1}},
    {"0": {"duty manager": 1, "front desk": 4, "concierge": 1, "bell person": 1},
     "1": {"duty manager": 1, "front desk": 4, "bell person": 1},
     "2": {"night auditor": 2},
     "3": {"front desk": 2}},
    {"0": {"duty manager": 2, "front desk": 4, "concierge": 1, "bell person": 1},
     "1": {"duty manager": 1, "front desk": 5, "concierge": 1, "bell person": 1},
     "2": {"night auditor": 2},
     "3": {"front desk": 2}},
    {"0": {"duty manager": 2, "front desk": 5, "concierge": 1, "bell person": 1},
     "1": {"duty manager": 1, "front desk": 5, "concierge": 1, "bell person": 2},
     "2": {"night auditor": 3},
     "3": {"front desk": 2}},
    {"0": {"duty manager": 2, "front desk": 5, "concierge": 1, "bell person": 1},
     "1": {"duty manager": 1, "front desk": 6, "concierge": 1, "bell person": 1},
     "2": {"night auditor": 3},
     "3": {"front desk": 2}},
]

WEEK_REQUESTS = [
    [
        dict(id=900, employee_id=12, request_type="pref_days_off", status="approved", start_date="2026-03-06", end_date="2026-03-07", label="Amara Okafor · Fri–Sat off"),
        dict(id=901, employee_id=7,  request_type="pref_days_off", status="approved", start_date="2026-03-01", end_date="2026-03-02", label="Oliver Wong · Sun–Mon off"),
        dict(id=902, employee_id=21, request_type="pref_days_off", status="approved", start_date="2026-03-01", end_date="2026-03-02", label="Elena Kowalski · Sun–Mon off"),
    ],
    [
        dict(id=903, employee_id=11, request_type="pref_days_off", status="approved", start_date="2026-03-08", end_date="2026-03-08", label="Daniel Reyes · Sun Mar 8 off"),
        dict(id=904, employee_id=6,  request_type="pref_days_off", status="approved", start_date="2026-03-11", end_date="2026-03-12", label="Harper Lin · Wed–Thu off"),
        dict(id=905, employee_id=14, request_type="pref_days_off", status="approved", start_date="2026-03-13", end_date="2026-03-14", label="Sora Kim · Fri–Sat off"),
        dict(id=906, employee_id=24, request_type="pref_days_off", status="approved", start_date="2026-03-08", end_date="2026-03-09", label="Finn Callahan · Sun–Mon off"),
    ],
    [
        dict(id=907, employee_id=11, request_type="pref_days_off", status="approved", start_date="2026-03-20", end_date="2026-03-21", label="Daniel Reyes · Fri–Sat Mar 20–21 off"),
        dict(id=908, employee_id=9,  request_type="pref_days_off", status="approved", start_date="2026-03-15", end_date="2026-03-16", label="Noah Fujiwara · Sun–Mon off"),
        dict(id=909, employee_id=22, request_type="pref_days_off", status="approved", start_date="2026-03-20", end_date="2026-03-21", label="Julian Vance · Fri–Sat off"),
    ],
]

weeks = []
for w in range(3):
    start = START + timedelta(weeks=w)
    reqs = {str(start + timedelta(days=d)): DAILY_TEMPLATE[d] for d in range(7)}
    clean_requests = [{k: v for k, v in r.items() if k != "label"} for r in WEEK_REQUESTS[w]]
    pins = (
        [dict(employee_id=11, day_idx=6, shift="PM", role="front desk", is_training=False)]
        if w == 0
        else []
    )
    weeks.append(
        dict(
            week_start=str(start),
            employees=json_safe(employees),
            baseline={},
            fixed=False,
            requests=clean_requests,
            training_plan=[],
            training_cells=[],
            pinned_cells=pins,
            solve_kwargs=dict(
                num_days=7,
                num_shifts_per_day=len(CATALOG),
                shift_catalog=CATALOG,
                roles=ROLES,
                staffing_requirements=reqs,
                preference_rules=[],
                approved_requests=clean_requests,
                sim_overrides=[],
                role_sharing_rules=[],
                day_scoped_training_employee_ids=[],
            ),
        )
    )

bundle = dict(
    start_week=str(START),
    predecessor=predecessor,
    history={"three_day_breaks": True},
    weeks=weeks,
)
model = DecisionModel(bundle, "aggressive")
result = search(model, 5.0, SearchControl(), False)
rosters = result["rosters"]
assert len(rosters) == 3, result["status"]
quality = evaluate(bundle, rosters)
assert not quality["hard_errors"], quality["hard_errors"]
assert quality["totals"]["covered_units"] == quality["totals"]["required_units"], quality["totals"]
assert quality["totals"]["approved_honoured"] == quality["totals"]["approved_requests"], quality["totals"]

forecast = [
    [(96, 88, 0.71), (104, 94, 0.74), (112, 102, 0.77), (124, 110, 0.81), (174, 118, 0.86), (186, 126, 0.90), (192, 134, 0.92)],
    [(102, 96, 0.72), (108, 100, 0.75), (116, 108, 0.78), (128, 114, 0.82), (184, 122, 0.87), (194, 132, 0.91), (199, 140, 0.93)],
    [(106, 104, 0.73), (114, 108, 0.76), (122, 114, 0.79), (134, 120, 0.83), (190, 128, 0.88), (201, 138, 0.92), (206, 146, 0.94)],
]

# Export real multi-week manager Excel workbook from Shift's exporter
engine = create_engine("sqlite://")
Base.metadata.create_all(engine)
xlsx_path = site / "public/examples/front-desk-three-weeks.xlsx"
with Session(engine) as db:
    dept = DBDepartment(slug="front_desk", name="Front Desk", sort_order=1, is_active=True)
    db.add(dept)
    db.flush()
    for order, row in enumerate(STAFF, start=1):
        eid, name, role, sec, kind, min_h, max_h, _pdays, pshift, foff, avail, dgrp, _note = row
        db.add(
            DBEmployee(
                id=eid,
                name=name.upper(),
                role=role,
                secondary_role=sec,
                fixed_off_days=foff,
                preferred_shift=pshift,
                department_group=dgrp,
                department_id=dept.id,
                is_active=True,
                max_hours_per_week=float(max_h),
                min_hours_per_week=float(min_h),
                employee_type=kind,
                display_order=order,
                availability_by_day=json.dumps(avail) if avail else None,
            )
        )
    payloads = []
    for i, (week, roster) in enumerate(zip(bundle["weeks"], rosters, strict=True)):
        start = date.fromisoformat(week["week_start"])
        # Ensure employee names in roster rows match uppercase export convention
        for r in roster["table"]:
            r["name"] = STAFF_META[r["id"]]["name"].upper()
            r["role"] = STAFF_META[r["id"]]["role"]
            r["department_group"] = STAFF_META[r["id"]]["group"]
        payloads.append((start, roster))
        for day, (arrivals, departures, occupancy) in enumerate(forecast[i]):
            db.add(
                DBForecast(
                    date=start + timedelta(days=day),
                    arrivals=arrivals,
                    departures=departures,
                    occupancy_pct=occupancy,
                )
            )
    db.flush()
    workbook = _build_multiweek_manager_schedule_workbook(payloads, db)
    workbook.save(xlsx_path)

# Parse the generated Excel workbook so the website's live workbook preview matches the downloadable .xlsx cell-for-cell
wb = openpyxl.load_workbook(xlsx_path)
excel_sheets = []
for sname in wb.sheetnames:
    ws = wb[sname]
    # Mar 1 - Mar 14 has two side-by-side 8-col blocks (cols 1..8 and cols 10..17); Mar 15 - Mar 21 has cols 1..8
    blocks = [(1, 8)] + ([(10, 17)] if ws.max_column >= 17 else [])
    for c_start, c_end in blocks:
        rows_out = []
        for r in range(1, ws.max_row + 1):
            vals = [ws.cell(r, c).value for c in range(c_start, c_end + 1)]
            if any(v is not None for v in vals):
                rows_out.append(["" if v is None else str(v) for v in vals])
        if rows_out:
            excel_sheets.append(
                dict(
                    sheet=sname,
                    weekDate=rows_out[1][1] if len(rows_out) > 1 else "",
                    rows=rows_out,
                )
            )


def public_roster(roster):
    out = []
    for row in sorted(roster["table"], key=lambda r: r["id"]):
        meta = STAFF_META[row["id"]]
        shifts = [dict(code=s["type"], role=s["role"]) for s in row["shifts"]]
        hours = sum(8 for s in shifts if s["code"] != "OFF")
        out.append(
            dict(
                id=row["id"],
                name=meta["name"],
                role=meta["role"],
                group=meta["group"],
                employment=meta["employment"],
                prefShift=meta["prefShift"],
                note=meta["note"],
                hours=hours,
                shifts=shifts,
            )
        )
    return out


# Build authentic Quality Report trade-off items for Week 1 (Mar 8–14) directly from solved roster
PREF_HUMAN = {
    "morning_pref": "mornings (7 AM)",
    "afternoon_pref": "evenings (3 PM)",
    "mid_pref": "middays (11 AM)",
    "night_pref": "overnights (11 PM)",
}
PREF_CODE = {
    "morning_pref": "AM",
    "afternoon_pref": "PM",
    "mid_pref": "MID",
    "night_pref": "GY",
}

w1_roster = public_roster(rosters[1])
quality_notes = []
for person in w1_roster:
    codes = [s["code"] for s in person["shifts"]]
    off_days = [i for i, c in enumerate(codes) if c == "OFF"]
    has_pair = any(off_days[idx + 1] == off_days[idx] + 1 for idx in range(len(off_days) - 1))
    # Check previous Sat OFF for Sun OFF wrap-around
    w0_sat_off = rosters[0]["table"] and next(r for r in rosters[0]["table"] if r["id"] == person["id"])["shifts"][6]["type"] == "OFF"
    w2_sun_off = rosters[2]["table"] and next(r for r in rosters[2]["table"] if r["id"] == person["id"])["shifts"][0]["type"] == "OFF"
    if len(off_days) >= 2 and not has_pair and not (0 in off_days and w0_sat_off) and not (6 in off_days and w2_sun_off):
        quality_notes.append(
            dict(
                id=person["id"],
                name=person["name"],
                role=person["role"],
                kind="split",
                days=[WEEKDAYS[d] for d in off_days],
                summary=f"Days off are split between {' and '.join(WEEKDAYS[d] for d in off_days)}.",
                context=(
                    "Avoids a 10-day work streak into next week’s approved Friday–Saturday break while keeping 40 hours."
                    if person["id"] == 11
                    else "Placed around team coverage and approved requests."
                ),
            )
        )
    expected_code = PREF_CODE[person["prefShift"]]
    mismatched_days = [i for i, s in enumerate(person["shifts"]) if s["code"] != "OFF" and s["code"] != expected_code]
    if mismatched_days:
        got_codes = sorted({person["shifts"][i]["code"] for i in mismatched_days})
        quality_notes.append(
            dict(
                id=person["id"],
                name=person["name"],
                role=person["role"],
                kind="shiftPref",
                days=[WEEKDAYS[d] for d in mismatched_days],
                summary=f"Prefers {PREF_HUMAN[person['prefShift']]} · scheduled {', '.join(got_codes)} on {', '.join(WEEKDAYS[d] for d in mismatched_days)}.",
                context="Covers peak desk demand without short turnarounds or overtime.",
            )
        )
    stretched_days = [i for i, s in enumerate(person["shifts"]) if s["code"] != "OFF" and s["role"] != person["role"]]
    if stretched_days:
        covered_role = person["shifts"][stretched_days[0]]["role"]
        quality_notes.append(
            dict(
                id=person["id"],
                name=person["name"],
                role=person["role"],
                kind="covering",
                days=[WEEKDAYS[d] for d in stretched_days],
                summary=f"Covers {covered_role} on {', '.join(WEEKDAYS[d] for d in stretched_days)}.",
                context=f"Qualified secondary role ({person['role']} → {covered_role}) during busy check-in days.",
            )
        )

public = dict(
    protagonistId=11,
    protagonistName="Daniel Reyes",
    weeks=[
        dict(
            start=week["week_start"],
            roster=public_roster(roster),
            arrivals=[v[0] for v in forecast[i]],
            departures=[v[1] for v in forecast[i]],
            occupancy=[round(v[2] * 100, 1) for v in forecast[i]],
            requests=len(WEEK_REQUESTS[i]),
            requestLabels=[r["label"] for r in WEEK_REQUESTS[i]],
        )
        for i, (week, roster) in enumerate(zip(bundle["weeks"], rosters, strict=True))
    ],
    qualityNotes=quality_notes,
    excelBlocks=excel_sheets,
    totals={
        k: quality["totals"][k]
        for k in (
            "covered_units",
            "required_units",
            "labour_hours",
            "approved_honoured",
            "approved_requests",
            "consecutive_breaks",
            "eligible_people",
            "turnarounds",
            "hard_errors",
        )
    },
)

assert all(len(week["roster"]) == 30 for week in public["weeks"])
daniel_weeks = [[s["code"] for s in week["roster"][10]["shifts"]] for week in public["weeks"]]
assert daniel_weeks[0][6] == "PM", daniel_weeks[0]
assert daniel_weeks[1] == ["OFF", "PM", "PM", "PM", "PM", "PM", "OFF"], daniel_weeks[1]
assert daniel_weeks[2] == ["PM", "PM", "PM", "PM", "PM", "OFF", "OFF"], daniel_weeks[2]

(site / "src/front-desk-example.json").write_text(json.dumps(public, indent=2) + "\n")
print("Saved workbook & JSON successfully!")
print("Totals:", public["totals"])
print("Daniel 3 weeks:", daniel_weeks)
print("Quality notes count (Week 1):", len(quality_notes))
for note in quality_notes[:8]:
    print(" ", note["kind"], "|", note["name"], "|", note["summary"])
print("Excel blocks:", [(b["sheet"], b["weekDate"], len(b["rows"])) for b in excel_sheets])
