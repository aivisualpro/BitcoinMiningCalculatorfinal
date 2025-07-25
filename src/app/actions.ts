"use server";

import { fetchHistoricalData } from "@/ai/flows/fetch-historical-data";
import type { CalculationFormInput, CalculationResult, DailyResult, CalculationTotals } from "@/lib/types";
import { format } from "date-fns";

function getBlockReward(date: Date): number {
  const d = new Date(date);
  if (d < new Date("2012-11-28T00:00:00Z")) return 50.0;
  if (d < new Date("2016-07-09T00:00:00Z")) return 25.0;
  if (d < new Date("2020-05-11T00:00:00Z")) return 12.5;
  if (d < new Date("2024-04-20T00:00:00Z")) return 6.25;
  return 3.125; // After 4th halving
}

const BLOCKS_PER_DAY = 144; // 24 hours * 6 blocks/hour

function convertHashRateToTh(hashRate: number, unit: string): number {
    switch (unit) {
      case 'GH/s':
        return hashRate / 1000;
      case 'TH/s':
        return hashRate;
      case 'PH/s':
        return hashRate * 1000;
      case 'EH/s':
        return hashRate * 1000000;
      default:
        return hashRate; // Assume TH/s if unit is unknown
    }
}

export async function calculateProfitability(
  input: CalculationFormInput
): Promise<{ data?: CalculationResult; error?: string }> {
  try {
    const { hashRate, hashRateUnit, powerConsumption, powerCost, poolFee, hardwareCost, dateRange } = input;
    const startDate = format(dateRange.from, 'yyyy-MM-dd');
    const endDate = format(dateRange.to || dateRange.from, 'yyyy-MM-dd');

    const historicalData = await fetchHistoricalData({ startDate, endDate });

    if (!historicalData || historicalData.length === 0) {
      return { error: "Could not fetch historical data for the selected date range. Please try a different range." };
    }

    const dailyResults: DailyResult[] = [];
    let totalProfit = 0;

    const powerConsumptionKW = powerConsumption / 1000;
    const dailyPowerCost = powerConsumptionKW * 24 * powerCost;
    const hashRateTh = convertHashRateToTh(hashRate, hashRateUnit);

    for (const dayData of historicalData) {
      const { date, price, difficulty } = dayData;
      
      const networkHashrate = (difficulty * 2 ** 32) / 600; // H/s
      const networkHashrateTHs = networkHashrate / 1e12; // TH/s

      const userShare = hashRateTh / networkHashrateTHs;
      const blockReward = getBlockReward(new Date(date));

      const dailyBtcMined = userShare * BLOCKS_PER_DAY * blockReward;
      const dailyRevenue = dailyBtcMined * price;
      const dailyPoolFeeCost = dailyRevenue * (poolFee / 100);
      const dailyProfit = dailyRevenue - dailyPowerCost - dailyPoolFeeCost;

      dailyResults.push({
        date,
        price,
        difficulty,
        btcMined: dailyBtcMined,
        revenue: dailyRevenue,
        powerCost: dailyPowerCost,
        poolFeeCost: dailyPoolFeeCost,
        profit: dailyProfit,
      });

      totalProfit += dailyProfit;
    }
    
    // Sort results by date descending
    dailyResults.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const totalBtcMined = dailyResults.reduce((sum, day) => sum + day.btcMined, 0);
    const totalRevenue = dailyResults.reduce((sum, day) => sum + day.revenue, 0);
    const totalPowerCost = dailyResults.reduce((sum, day) => sum + day.powerCost, 0);
    const totalPoolFeeCost = dailyResults.reduce((sum, day) => sum + day.poolFeeCost, 0);

    const hwCost = hardwareCost || 0;
    const netProfit = totalProfit - hwCost;

    const totals: CalculationTotals = {
        totalBtcMined,
        totalRevenue,
        totalPowerCost,
        totalPoolFeeCost,
        totalProfit,
        hardwareCost: hwCost,
        netProfit,
        days: historicalData.length
    };


    return { data: { dailyResults, totals } };
  } catch (e: any) {
    console.error("Calculation error:", e);
    return { error: e.message || "An internal error occurred during calculation." };
  }
}
