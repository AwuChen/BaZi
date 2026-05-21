import { searchCities, type CityTimezone } from "@4n6h4x0r/stem-branch";
import type { BirthInput } from "../types/birth-input.js";

export interface ResolvedBirthPlace {
  name: string;
  nameEn: string;
  longitude: number;
  latitude: number;
  timezone: string;
  region: CityTimezone["region"];
}

export function findCity(query: string): CityTimezone | undefined {
  const trimmed = query.trim();
  if (!trimmed) {
    return undefined;
  }

  const matches = searchCities(trimmed);
  if (matches.length === 0) {
    return undefined;
  }

  const exact = matches.find(
    (city) =>
      city.nameEn.toLowerCase() === trimmed.toLowerCase() ||
      city.name === trimmed,
  );

  return exact ?? matches[0];
}

export function cityToResolvedPlace(city: CityTimezone): ResolvedBirthPlace {
  return {
    name: city.name,
    nameEn: city.nameEn,
    longitude: city.longitude,
    latitude: city.latitude,
    timezone: city.timezoneId,
    region: city.region,
  };
}

export interface NormalizedBirthInput extends BirthInput {
  longitude: number;
  latitude: number;
  timezone: string;
  birthPlaceResolved: ResolvedBirthPlace;
  hometownResolved: ResolvedBirthPlace;
}

export function normalizeBirthInput(input: BirthInput): NormalizedBirthInput {
  const birthQuery =
    input.birthPlace?.nameEn ??
    input.birthPlace?.name ??
    input.hometown?.nameEn ??
    input.hometown?.name;

  if (!birthQuery && (input.longitude === undefined || !input.timezone)) {
    throw new Error(
      "Birthplace city is required — we derive longitude, latitude, and timezone from it.",
    );
  }

  let birthPlaceResolved: ResolvedBirthPlace;

  if (input.birthPlace?.nameEn || input.birthPlace?.name) {
    const city = findCity(input.birthPlace.nameEn ?? input.birthPlace.name ?? "");
    if (!city) {
      throw new Error(`Unknown birthplace: ${input.birthPlace.nameEn ?? input.birthPlace.name}`);
    }
    birthPlaceResolved = cityToResolvedPlace(city);
  } else if (birthQuery) {
    const city = findCity(birthQuery);
    if (!city) {
      throw new Error(`Unknown birthplace: ${birthQuery}`);
    }
    birthPlaceResolved = cityToResolvedPlace(city);
  } else {
    birthPlaceResolved = {
      name: "Custom",
      nameEn: "Custom",
      longitude: input.longitude!,
      latitude: input.latitude ?? 0,
      timezone: input.timezone!,
      region: "eastasia",
    };
  }

  const hometownQuery = input.hometown?.nameEn ?? input.hometown?.name;
  let hometownResolved = birthPlaceResolved;

  if (hometownQuery) {
    const city = findCity(hometownQuery);
    if (city) {
      hometownResolved = cityToResolvedPlace(city);
    }
  }

  return {
    ...input,
    longitude: birthPlaceResolved.longitude,
    latitude: birthPlaceResolved.latitude,
    timezone: birthPlaceResolved.timezone,
    birthPlace: {
      nameEn: birthPlaceResolved.nameEn,
      name: birthPlaceResolved.name,
    },
    hometown: {
      nameEn: hometownResolved.nameEn,
      name: hometownResolved.name,
    },
    birthPlaceResolved,
    hometownResolved,
  };
}
