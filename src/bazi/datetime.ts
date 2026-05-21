import {
  computeFourPillars,
  computeMajorLuck,
  localToUtc,
  wallClockToSolarTime,
  type FourPillars,
  type MajorLuckResult,
} from "@4n6h4x0r/stem-branch";
import type { BirthInput } from "../types/birth-input.js";
import type { NormalizedBirthInput } from "./resolve-birth-place.js";

/**
 * stem-branch encodes true solar wall-clock in the UTC fields of the Date
 * returned by wallClockToSolarTime. computeFourPillars uses local get*()
 * methods, so we rebuild a local Date with those wall-clock components to
 * get consistent pillars on any server timezone.
 */
export function trueSolarToPillarDate(trueSolarTime: Date): Date {
  return new Date(
    trueSolarTime.getUTCFullYear(),
    trueSolarTime.getUTCMonth(),
    trueSolarTime.getUTCDate(),
    trueSolarTime.getUTCHours(),
    trueSolarTime.getUTCMinutes(),
    trueSolarTime.getUTCSeconds(),
  );
}

export function computeFourPillarsForBirth(trueSolarTime: Date): FourPillars {
  return computeFourPillars(trueSolarToPillarDate(trueSolarTime));
}

export function computeMajorLuckForBirth(
  trueSolarTime: Date,
  gender: BirthInput["gender"],
): MajorLuckResult {
  return computeMajorLuck(trueSolarToPillarDate(trueSolarTime), gender);
}

export interface ResolvedBirthDateTime {
  localIso: string;
  utcDate: Date;
  trueSolarDate: Date;
  pillarDate: Date;
  timezone: string;
  longitude: number;
}

export function resolveBirthDateTime(input: NormalizedBirthInput): ResolvedBirthDateTime {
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

  const pillarDate = trueSolarToPillarDate(solar.trueSolarTime);

  return {
    localIso: `${input.birthDate}T${input.birthTime}:00`,
    utcDate,
    trueSolarDate: solar.trueSolarTime,
    pillarDate,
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
