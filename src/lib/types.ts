import { z } from "zod";

export const calculationSchema = z.object({
  hashRate: z.coerce.number().positive({ message: "Hash rate must be positive." }),
  hashRateUnit: z.string(),
  powerConsumption: z.coerce.number().min(0, { message: "Power consumption must be non-negative." }),
  powerCost: z.coerce.number().min(0, { message: "Power cost cannot be negative." }),
  poolFee: z.coerce.number().min(0).max(100, { message: "Pool fee must be between 0 and 100." }),
  hardwareCost: z.coerce.number().min(0, { message: "Hardware cost cannot be negative." }).optional(),
  dateRange: z.object({
    from: z.date().optional(),
    to: z.date().optional(),
  }).optional(),
  yearlyDateRange: z.object({
    from: z.number().optional(),
    to: z.number().optional(),
  }).optional(),
}).refine(data => {
    if (data.yearlyDateRange?.from && data.yearlyDateRange?.to && data.yearlyDateRange.from > data.yearlyDateRange.to) {
        return false;
    }
    return true;
}, {
    message: "Start year cannot be after end year.",
    path: ["yearlyDateRange"],
});

export type CalculationFormInput = z.infer<typeof calculationSchema>;

export interface DailyResult {
  date: string;
  price: number;
  difficulty: number;
  btcMined: number;
  revenue: number;
  powerCost: number;
  poolFeeCost: number;
  profit: number;
}

export interface CalculationTotals {
  totalBtcMined: number;
  totalRevenue: number;
  totalPowerCost: number;
  totalPoolFeeCost: number;
  totalProfit: number;
  hardwareCost: number;
  netProfit: number;
  days: number;
}

export interface CalculationResult {
  dailyResults: DailyResult[];
  totals: CalculationTotals;
}

export interface RealtimeCalculationResult {
    btcPerHour: number;
    btcPerDay: number;
    revenuePerDay: number;
    profitPerDay: number;
    electricityCostPerDay: number;
    poolFeePerDay: number;
}

export interface YearlyResult {
  year: number;
  btcMined: number;
  revenue: number;
  powerCost: number;
  poolFeeCost: number;
  profit: number;
}

export interface YearlyCalculationResult {
  yearlyResults: YearlyResult[];
  totalProfit: number;
  hardwareCost: number;
  netProfit: number;
}
