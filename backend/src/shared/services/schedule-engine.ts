/**
 * Shared immunization schedule engine.
 *
 * This is the single source of truth for "when is each dose due, and what is its
 * status for a given child". Every consumer — the schedule-compute endpoint, the
 * immunization card, the reminder generator, and the analytics defaulter report —
 * runs the same pure function so they can never disagree.
 *
 * Pure (no DB / no network): callers fetch the child's DOB, the schedule rules,
 * and the child's vaccine records, then pass them in. This keeps the clinical
 * logic testable and consistent.
 *
 * Dose-spacing rule (G7): a dose's due date is the LATER of
 *   - age-based:      date_of_birth + recommended_age_days
 *   - interval-based: previous_dose.administered_on + minimum_interval_days
 * so e.g. "dose 2 must be ≥28 days after dose 1 was actually given" is honoured.
 */

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export type EngineRule = {
  vaccine_id: string;
  dose_number: number;
  recommended_age_days: number;
  minimum_interval_days: number;
  grace_period_days: number;
  is_mandatory: boolean;
};

export type EngineRecord = {
  vaccine_id: string;
  dose_number: number;
  administered_on: string; // YYYY-MM-DD
};

export type DoseStatus = "given" | "due" | "upcoming";

export type EngineDose = {
  vaccine_id: string;
  dose_number: number;
  recommended_age_days: number;
  minimum_interval_days: number;
  grace_period_days: number;
  is_mandatory: boolean;
  due_date: string; // YYYY-MM-DD
  status: DoseStatus;
  is_overdue: boolean;
  given_on: string | null;
};

export type ScheduleSummary = {
  total_given: number;
  total_due: number;
  total_upcoming: number;
  total_overdue: number;
  mandatory_total: number;
  mandatory_given: number;
  completion_percentage: number; // 0..100, based on mandatory doses
  fully_vaccinated: boolean;
};

// --- Date helpers (all UTC-midnight to avoid timezone drift) ---

/** Parse a YYYY-MM-DD (or ISO) string to a UTC-midnight Date. */
function parseDate(value: string): Date {
  const datePart = value.length >= 10 ? value.slice(0, 10) : value;
  return new Date(`${datePart}T00:00:00.000Z`);
}

function toUtcMidnight(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function addDays(d: Date, days: number): Date {
  const r = new Date(d);
  r.setUTCDate(r.getUTCDate() + days);
  return r;
}

function ymd(d: Date): string {
  return d.toISOString().split("T")[0]!;
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / MS_PER_DAY);
}

export function ruleKey(vaccineId: string, doseNumber: number): string {
  return `${vaccineId}:d${doseNumber}`;
}

// --- Core computation ---

export type ComputeScheduleInput = {
  dateOfBirth: string;
  rules: EngineRule[];
  records: EngineRecord[];
  /** Evaluation date; defaults to today (UTC). */
  asOf?: Date;
};

/**
 * Compute the full schedule for one child. Returns one entry per rule, ordered
 * by recommended age then dose number.
 */
export function computeScheduleForChild(input: ComputeScheduleInput): EngineDose[] {
  const dob = parseDate(input.dateOfBirth);
  const today = toUtcMidnight(input.asOf ?? new Date());

  // vaccine:dose -> administered_on
  const givenMap = new Map<string, string>();
  for (const r of input.records) {
    givenMap.set(ruleKey(r.vaccine_id, r.dose_number), r.administered_on);
  }

  const sortedRules = [...input.rules].sort(
    (a, b) =>
      a.recommended_age_days - b.recommended_age_days ||
      a.dose_number - b.dose_number,
  );

  const result: EngineDose[] = [];

  for (const rule of sortedRules) {
    const key = ruleKey(rule.vaccine_id, rule.dose_number);
    const givenOn = givenMap.get(key) ?? null;

    // Age-based due date.
    let dueDate = addDays(dob, rule.recommended_age_days);

    // Interval-based due date relative to the previous dose actually given (G7).
    if (rule.dose_number > 1 && rule.minimum_interval_days > 0) {
      const prevGiven = givenMap.get(ruleKey(rule.vaccine_id, rule.dose_number - 1));
      if (prevGiven) {
        const intervalDue = addDays(parseDate(prevGiven), rule.minimum_interval_days);
        if (intervalDue.getTime() > dueDate.getTime()) {
          dueDate = intervalDue;
        }
      }
    }

    let status: DoseStatus;
    if (givenOn) {
      status = "given";
    } else if (today.getTime() >= dueDate.getTime()) {
      status = "due";
    } else {
      status = "upcoming";
    }

    const overdueThreshold = addDays(dueDate, rule.grace_period_days);
    const isOverdue = status === "due" && today.getTime() > overdueThreshold.getTime();

    result.push({
      vaccine_id: rule.vaccine_id,
      dose_number: rule.dose_number,
      recommended_age_days: rule.recommended_age_days,
      minimum_interval_days: rule.minimum_interval_days,
      grace_period_days: rule.grace_period_days,
      is_mandatory: rule.is_mandatory,
      due_date: ymd(dueDate),
      status,
      is_overdue: isOverdue,
      given_on: givenOn,
    });
  }

  return result;
}

/** Aggregate counts + mandatory-based completion for a computed schedule. */
export function summarizeSchedule(doses: EngineDose[]): ScheduleSummary {
  let given = 0;
  let due = 0;
  let upcoming = 0;
  let overdue = 0;
  let mandatoryTotal = 0;
  let mandatoryGiven = 0;

  for (const d of doses) {
    if (d.status === "given") given++;
    else if (d.status === "due") due++;
    else upcoming++;

    if (d.is_overdue) overdue++;

    if (d.is_mandatory) {
      mandatoryTotal++;
      if (d.status === "given") mandatoryGiven++;
    }
  }

  const completion =
    mandatoryTotal > 0
      ? Math.round((mandatoryGiven / mandatoryTotal) * 100 * 100) / 100
      : 0;

  return {
    total_given: given,
    total_due: due,
    total_upcoming: upcoming,
    total_overdue: overdue,
    mandatory_total: mandatoryTotal,
    mandatory_given: mandatoryGiven,
    completion_percentage: completion,
    fully_vaccinated: mandatoryTotal > 0 && mandatoryGiven === mandatoryTotal,
  };
}

// --- Set-based helpers (for cheap aggregate coverage, no date math) ---

/** Keys (vaccine:dose) for the mandatory rules only. */
export function mandatoryRuleKeys(
  rules: { vaccine_id: string; dose_number: number; is_mandatory: boolean }[],
): string[] {
  return rules
    .filter((r) => r.is_mandatory)
    .map((r) => ruleKey(r.vaccine_id, r.dose_number));
}

/** True when every mandatory dose has a matching record. */
export function isFullyVaccinated(
  mandatoryKeys: string[],
  givenKeys: Set<string>,
): boolean {
  if (mandatoryKeys.length === 0) return false;
  return mandatoryKeys.every((k) => givenKeys.has(k));
}
