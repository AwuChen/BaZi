import { z } from "zod";

export const BirthInputSchema = z.object({
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  birthTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm (24h)"),
  timezone: z.string().min(1),
  /** Longitude in degrees east. Used for true solar time correction. */
  longitude: z.number().min(-180).max(180),
  gender: z.enum(["male", "female"]),
  /** Optional display name for chat personalization */
  name: z.string().optional(),
  /** Birth latitude — improves hometown inference when hometown not set */
  latitude: z.number().min(-90).max(90).optional(),
  /** Hometown for residency predictions (stay vs abroad) */
  hometown: z
    .object({
      nameEn: z.string().min(1),
      name: z.string().optional(),
    })
    .optional(),
});

export type BirthInput = z.infer<typeof BirthInputSchema>;

export type TargetAgeSpec =
  | { mode: "years_ahead"; years: number }
  | { mode: "absolute"; age: number };

export const DEFAULT_TARGET_AGE: TargetAgeSpec = {
  mode: "years_ahead",
  years: 40,
};
