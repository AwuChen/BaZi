import {
  localToUtc,
  wallClockToSolarTime,
} from "@4n6h4x0r/stem-branch";
import type { BirthInput } from "../types/birth-input.js";

export interface ResolvedBirthDateTime {
  localIso: string;
  utcDate: Date;
  trueSolarDate: Date;
  timezone: string;
  longitude: number;
}

export function resolveBirthDateTime(input: BirthInput): ResolvedBirthDateTime {
  const [year, month, day] = input.birthDate.split("-").map(Number);
  const [hour, minute] = input.birthTime.split(":").map(Number);

  const utcDate = localToUtc(
    year,
    month,
    day,
    hour,
    minute,
    input.timezone,
  );

  const solar = wallClockToSolarTime(
    year,
    month,
    day,
    hour,
    minute,
    input.timezone,
    input.longitude,
  );

  return {
    localIso: `${input.birthDate}T${input.birthTime}:00`,
    utcDate,
    trueSolarDate: solar.trueSolarTime,
    timezone: input.timezone,
    longitude: input.longitude,
  };
}

export function calculateAge(birthDate: Date, referenceDate = new Date()): number {
  let age = referenceDate.getFullYear() - birthDate.getFullYear();
  const monthDiff = referenceDate.getMonth() - birthDate.getMonth();
  const dayDiff = referenceDate.getDate() - birthDate.getDate();

  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
    age -= 1;
  }

  return age;
}

export function resolveTargetAge(
  birthDate: Date,
  spec: import("../types/birth-input.js").TargetAgeSpec,
): number {
  const currentAge = calculateAge(birthDate);

  if (spec.mode === "absolute") {
    return spec.age;
  }

  return currentAge + spec.years;
}

export function targetCalendarYear(birthDate: Date, targetAge: number): number {
  return birthDate.getFullYear() + targetAge;
}
