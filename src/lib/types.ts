import { z } from "zod";

export const calculationSchema = z.object({
  hashRate: z.coerce.number().positive({ message: "Hash rate must be positive." }),
  hashRateUnit: z.string(),
  powerConsumption: z.coerce.number().min(0, { message: "Power consumption must be non-negative." }),
  powerCost: z.coerce.number().min(0, { message: "Power cost cannot be negative." }),
  poolFee: z.coerce.number().min(0).max(100, { message: "Pool fee must be between 0 and 100." }),
  hardwareCost: z.coerce.number().min(0, { message: "Hardware cost cannot be negative." }).optional(),
  // Date range is no longer needed for the new UI, but we keep it in the base schema for potential future use.
  dateRange: z.object({
    from: z.date().optional(),
    to: z.date().optional(),
  }).optional(),
});

export type CalculationFormInput = z.infer<typeof calculationSchema>;

// Kept for historical calculator if ever needed again.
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

// New type for the realtime profitability calculator
export interface RealtimeCalculationResult {
    btcPerHour: number;
    btcPerDay: number;
    revenuePerDay: number;
    profitPerDay: number;
    electricityCostPerDay: number;
    poolFeePerDay: number;
}
