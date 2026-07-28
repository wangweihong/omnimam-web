import { describe, expect, it } from "vitest";

import { buildScheduleCron, parseScheduleFrequency } from "./task-schedule-frequency";

describe("task schedule frequency", () => {
  it.each([
    ["*/30 * * * * *", { mode: "INTERVAL", intervalValue: 30, intervalUnit: "SECOND", dailyTime: "00:00" }],
    ["0 */15 * * * *", { mode: "INTERVAL", intervalValue: 15, intervalUnit: "MINUTE", dailyTime: "00:00" }],
    ["0 0 */6 * * *", { mode: "INTERVAL", intervalValue: 6, intervalUnit: "HOUR", dailyTime: "00:00" }],
    ["0 30 3 * * *", { mode: "DAILY", intervalValue: 1, intervalUnit: "MINUTE", dailyTime: "03:30" }]
  ])("parses supported cron %s", (cron, expected) => {
    expect(parseScheduleFrequency(cron)).toEqual(expected);
  });

  it("keeps unsupported cron without exposing or rewriting it", () => {
    const original = "0 0 9 * * 1-5";
    const frequency = parseScheduleFrequency(original);

    expect(frequency.mode).toBe("KEEP");
    expect(buildScheduleCron(frequency, original)).toBe(original);
  });

  it.each(["*/0 * * * * *", "0 */60 * * * *", "0 0 */24 * * *"])("keeps cron with an unsupported interval: %s", (original) => {
    expect(parseScheduleFrequency(original).mode).toBe("KEEP");
  });

  it.each([
    [{ mode: "INTERVAL", intervalValue: 20, intervalUnit: "SECOND", dailyTime: "00:00" } as const, "*/20 * * * * *"],
    [{ mode: "INTERVAL", intervalValue: 10, intervalUnit: "MINUTE", dailyTime: "00:00" } as const, "0 */10 * * * *"],
    [{ mode: "INTERVAL", intervalValue: 4, intervalUnit: "HOUR", dailyTime: "00:00" } as const, "0 0 */4 * * *"],
    [{ mode: "DAILY", intervalValue: 1, intervalUnit: "MINUTE", dailyTime: "03:05" } as const, "0 5 3 * * *"]
  ])("builds a six-part cron from %o", (frequency, expected) => {
    expect(buildScheduleCron(frequency, "original")).toBe(expected);
  });
});
