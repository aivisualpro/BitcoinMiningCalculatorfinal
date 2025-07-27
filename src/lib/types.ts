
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
}).refine(data => {
    if (data.dateRange?.from && data.dateRange?.to) {
        return data.dateRange.to >= data.dateRange.from;
    }
    return true;
}, {
    message: "End date cannot be earlier than start date.",
    path: ["dateRange"],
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
  currentValue: number;
}

export interface CalculationResult {
  dailyResults: DailyResult[];
  totals: CalculationTotals;
  source: 'cache' | 'api' | 'mixed';
}

export interface RealtimeCalculationResult {
    btcPerHour: number;
    btcPerDay: number;
    revenuePerDay: number;
    profitPerDay: number;
    electricityCostPerDay: number;
    poolFeePerDay: number;
}

export interface CurrentData {
  price: number;
  price24hChange: number;
  price24hChangePercent: number;
  difficulty: number;
  lastUpdated: string;
}
