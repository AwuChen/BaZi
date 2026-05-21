import { z } from "zod";

const CityRefSchema = z.object({
  nameEn: z.string().min(1),
  name: z.string().optional(),
});

export const BirthInputSchema = z
  .object({
    birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
    birthTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm (24h)"),
    gender: z.enum(["male", "female"]),
    /** City where you were born — longitude, latitude, timezone derived from this */
    birthPlace: CityRefSchema.optional(),
    /** Legacy/manual override — prefer birthPlace */
    timezone: z.string().min(1).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    name: z.string().optional(),
    /** Hometown for residency predictions — defaults to birthPlace */
    hometown: CityRefSchema.optional(),
  })
  .refine(
    (data) =>
      Boolean(data.birthPlace?.nameEn || data.hometown?.nameEn) ||
      (data.longitude !== undefined && Boolean(data.timezone)),
    {
      message: "Provide birthPlace (city name) or both longitude and timezone",
    },
  );

export type BirthInput = z.infer<typeof BirthInputSchema>;

export type TargetAgeSpec =
  | { mode: "years_ahead"; years: number }
  | { mode: "absolute"; age: number };

export const DEFAULT_TARGET_AGE: TargetAgeSpec = {
  mode: "years_ahead",
  years: 40,
};
