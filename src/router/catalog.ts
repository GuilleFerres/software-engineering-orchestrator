// Snapshot of `orchestrator_capabilities` (T3). It is external data we do not control,
// so unknown fields are stripped, not rejected. It never authorizes anything: the
// effective policy does. It only says what T3 can run and which options a model has.
import { z } from "zod";

export const OptionValue = z.union([z.string(), z.boolean()]);
export type OptionValue = z.infer<typeof OptionValue>;

export const CatalogModel = z.object({
  id: z.string().min(1),
  options: z.array(z.object({ id: z.string().min(1), values: z.array(OptionValue) })).optional(),
});
export type CatalogModel = z.infer<typeof CatalogModel>;

export const CatalogProvider = z.object({
  providerInstanceId: z.string().min(1),
  driverKind: z.string().min(1),
  models: z.array(CatalogModel),
  canRunChildTask: z.boolean(),
});

export const Catalog = z.object({ providers: z.array(CatalogProvider) });
export type Catalog = z.infer<typeof Catalog>;
