export type ScheduleFrequency =
  | { mode: "INTERVAL"; intervalValue: number; intervalUnit: "SECOND" | "MINUTE" | "HOUR"; dailyTime: "00:00" }
  | { mode: "DAILY"; intervalValue: 1; intervalUnit: "MINUTE"; dailyTime: string }
  | { mode: "KEEP"; intervalValue: 1; intervalUnit: "MINUTE"; dailyTime: "00:00" };

const intervalPatterns = [
  { pattern: /^\*\/(\d+) \* \* \* \* \*$/, intervalUnit: "SECOND" as const },
  { pattern: /^0 \*\/(\d+) \* \* \* \*$/, intervalUnit: "MINUTE" as const },
  { pattern: /^0 0 \*\/(\d+) \* \* \*$/, intervalUnit: "HOUR" as const }
];

export function parseScheduleFrequency(cron: string): ScheduleFrequency {
  const normalized = cron.trim().replace(/\s+/g, " ");
  for (const { pattern, intervalUnit } of intervalPatterns) {
    const match = normalized.match(pattern);
    if (match) {
      const intervalValue = Number(match[1]);
      const maximum = intervalUnit === "HOUR" ? 23 : 59;
      if (intervalValue < 1 || intervalValue > maximum) continue;
      return {
        mode: "INTERVAL",
        intervalValue,
        intervalUnit,
        dailyTime: "00:00"
      };
    }
  }

  const daily = normalized.match(/^0 (\d{1,2}) (\d{1,2}) \* \* \*$/);
  if (daily) {
    const minute = Number(daily[1]);
    const hour = Number(daily[2]);
    if (minute <= 59 && hour <= 23) {
      return {
        mode: "DAILY",
        intervalValue: 1,
        intervalUnit: "MINUTE",
        dailyTime: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
      };
    }
  }

  return { mode: "KEEP", intervalValue: 1, intervalUnit: "MINUTE", dailyTime: "00:00" };
}

export function buildScheduleCron(frequency: ScheduleFrequency, originalCron: string) {
  if (frequency.mode === "KEEP") return originalCron;
  if (frequency.mode === "DAILY") {
    const [hour, minute] = frequency.dailyTime.split(":").map(Number);
    return `0 ${minute} ${hour} * * *`;
  }
  if (frequency.intervalUnit === "SECOND") return `*/${frequency.intervalValue} * * * * *`;
  if (frequency.intervalUnit === "MINUTE") return `0 */${frequency.intervalValue} * * * *`;
  return `0 0 */${frequency.intervalValue} * * *`;
}
