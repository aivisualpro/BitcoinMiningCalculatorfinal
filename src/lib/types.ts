import { z } from "zod";
import { addDays } from "date-fns";

export const calculationSchema = z.object({
  hashRate: z.coerce.number().positive({ message: "Hash rate must be positive." }),
  hashRateUnit: z.string(),
  powerConsumption: z.coerce.number().positive({ message: "Power consumption must be positive." }),
  powerCost: z.coerce.number().min(0, { message: "Power cost cannot be negative." }),
  poolFee: z.coerce.number().min(0).max(100, { message: "Pool fee must be between 0 and 100." }),
  hardwareCost: z.coerce.number().min(0, { message: "Hardware cost cannot be negative." }).optional(),
  dateRange: z.object({
    from: z.date({required_error: "A start date is required."}),
    to: z.date().optional(),
  }),
}).refine(data => {
    if (data.dateRange.to) {
        return data.dateRange.to >= data.dateRange.from;
    }
    return true;
}, {
    message: "End date must be after start date.",
    path: ["dateRange"],
}).refine(data => {
    const toDate = data.dateRange.to || data.dateRange.from;
    const diffTime = Math.abs(toDate.getTime() - data.dateRange.from.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 365;
}, {
    message: "Date range cannot be longer than one year.",
    path: ["dateRange"]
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
