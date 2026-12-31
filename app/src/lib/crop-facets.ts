/**
 * The season and life-cycle vocabularies, apart from the variety browse
 * that defined them, so the crop finder doesn't ship the whole browse
 * layer. browse.ts re-exports them.
 */
export const SEASON_PARAMS = { cool: "cool_season_hardy_annual", warm: "warm_season_tender_annual" } as const;
export type SeasonParam = keyof typeof SEASON_PARAMS;

export const LIFE_CYCLE_PARAMS = ["annual", "biennial", "perennial"] as const;
export type LifeCycleParam = (typeof LIFE_CYCLE_PARAMS)[number];
export const LIFE_CYCLE_LABELS: Record<LifeCycleParam, string> = { annual: "Annual", biennial: "Biennial", perennial: "Perennial" };
