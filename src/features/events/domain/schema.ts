import { z } from 'zod';

/**
 * Lenient contract for ONE event from GET /mobile-events.json.
 *
 * Policy (Task_solution.md §4.1):
 * - `null` / missing fields are accepted here and repaired or flagged in `normalise`.
 * - A field with the WRONG TYPE (e.g. `capacity: "12"`, `zone: "Paris"`) means the contract
 *   changed → that item is rejected and reported, the rest of the list still renders.
 * - An item without a usable `id` is rejected: we can't link, key or share it.
 */
const CountrySchema = z.object({ id: z.number(), name: z.string() });

const CitySchema = z.object({
  id: z.number(),
  name: z.string(),
  country: CountrySchema.nullish(),
});

const ZoneSchema = z.object({
  id: z.number(),
  name: z.string().nullish(),
  city: CitySchema.nullish(),
});

export const RawEventSchema = z.object({
  id: z.string().trim().min(1),
  type: z.string().nullish(),
  date: z.string().nullish(),
  zone: ZoneSchema.nullish(),
  booked: z.number().nullish(),
  capacity: z.number().nullish(),
  status: z.string().nullish(),
});

export type RawEvent = z.infer<typeof RawEventSchema>;
