"use server";

import { fetchCurrentData } from "@/ai/flows/fetch-current-data";
import { fetchHistoricalData } from "@/ai/flows/fetch-historical-data";
import type { CalculationFormInput, CalculationResult, DailyResult, RealtimeCalculationResult, YearlyCalculationResult, YearlyResult } from "@/lib/types";
import { format } from "date-fns";

function getBlockReward(date: Date): number {
  const d = new Date(date);
  if (d < new Date("2012-11-28T00:00:00Z")) return 50.0;
  if (d < new Date("2016-07-09T00:00:00Z")) return 25.0;
  if (d < new Date("2020-05-11T00:00:00Z")) return 12.5;
  if (d < new Date("2024-04-20T00:00:00Z")) return 6.25;
  return 3.125; // After 4th halving
}

const SECONDS_PER_DAY = 86400;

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

export async function calculateRealtimeProfitability(
  input: Omit<CalculationFormInput, 'dateRange' | 'hardwareCost'>
): Promise<{ data?: RealtimeCalculationResult; error?: string }> {
  try {
    const { hashRate, hashRateUnit, powerConsumption, powerCost, poolFee } = input;
    
    const currentData = await fetchCurrentData();

    const { price, difficulty } = currentData;
    const hashRateTh = convertHashRateToTh(hashRate, hashRateUnit);
    
    const blockReward = getBlockReward(new Date());
    
    // Calculations
    const secondsToFindBlock = (difficulty * 2**32) / (hashRateTh * 1e12);
    const btcPerDay = (SECONDS_PER_DAY / secondsToFindBlock) * blockReward;
    const btcPerHour = btcPerDay / 24;

    const revenuePerDay = btcPerDay * price;
    const electricityCostPerDay = (powerConsumption * 24 / 1000) * powerCost;
    const poolFeePerDay = revenuePerDay * (poolFee / 100);
    const profitPerDay = revenuePerDay - electricityCostPerDay - poolFeePerDay;


    return {
      data: {
        btcPerHour,
        btcPerDay,
        revenuePerDay,
        profitPerDay,
        electricityCostPerDay,
        poolFeePerDay,
      }
    };
  } catch (e: any) {
    console.error("Realtime Calculation error:", e);
    return { error: e.message || "An internal error occurred during calculation." };
  }
}

export async function calculateHistoricalProfitability(
  input: CalculationFormInput
): Promise<{ data?: CalculationResult; error?: string }> {
  try {
    const { hashRate, hashRateUnit, powerConsumption, powerCost, poolFee, hardwareCost, dateRange } = input;

    if (!dateRange || !dateRange.from || !dateRange.to) {
      return { error: "Please provide a valid date range." };
    }

    const historicalData = await fetchHistoricalData({
      startDate: format(dateRange.from, 'yyyy-MM-dd'),
      endDate: format(dateRange.to, 'yyyy-MM-dd'),
    });

    if (!historicalData || historicalData.length === 0) {
      return { error: "Could not fetch historical data for the selected range. Please try a different range." };
    }

    const hashRateTh = convertHashRateToTh(hashRate, hashRateUnit);
    const dailyPowerConsumptionKwh = (powerConsumption * 24) / 1000;

    let totalBtcMined = 0;
    let totalRevenue = 0;
    let totalPowerCost = 0;
    let totalPoolFeeCost = 0;
    
    const dailyResults: DailyResult[] = historicalData.map(data => {
      const date = new Date(data.date);
      const blockReward = getBlockReward(date);
      
      const secondsToFindBlock = (data.difficulty * (2 ** 32)) / (hashRateTh * 1e12);
      const btcMined = (SECONDS_PER_DAY / secondsToFindBlock) * blockReward;
      const revenue = btcMined * data.price;
      const powerCostForDay = dailyPowerConsumptionKwh * powerCost;
      const poolFeeCost = revenue * (poolFee / 100);
      const profit = revenue - powerCostForDay - poolFeeCost;

      totalBtcMined += btcMined;
      totalRevenue += revenue;
      totalPowerCost += powerCostForDay;
      totalPoolFeeCost += poolFeeCost;

      return {
        date: data.date,
        price: data.price,
        difficulty: data.difficulty,
        btcMined,
        revenue,
        powerCost: powerCostForDay,
        poolFeeCost,
        profit,
      };
    });

    const totalProfit = totalRevenue - totalPowerCost - totalPoolFeeCost;
    const finalHardwareCost = hardwareCost || 0;
    const netProfit = totalProfit - finalHardwareCost;
    const days = dailyResults.length;

    return {
      data: {
        dailyResults,
        totals: {
          totalBtcMined,
          totalRevenue,
          totalPowerCost,
          totalPoolFeeCost,
          totalProfit,
          hardwareCost: finalHardwareCost,
          netProfit,
          days
        },
      }
    };
  } catch (e: any) {
    console.error("Historical Calculation error:", e);
    return { error: e.message || "An internal error occurred during calculation." };
  }
}


export async function calculateYearlyProfitability(
  input: CalculationFormInput
): Promise<{ data?: YearlyCalculationResult; error?: string }> {
  try {
    const { hashRate, hashRateUnit, powerConsumption, powerCost, poolFee, hardwareCost, yearlyDateRange } = input;

    if (!yearlyDateRange || !yearlyDateRange.from || !yearlyDateRange.to) {
      return { error: "Please provide a valid year range." };
    }
    
    const startDate = new Date(yearlyDateRange.from, 0, 1);
    const endDate = new Date(yearlyDateRange.to, 11, 31);

    const historicalData = await fetchHistoricalData({
      startDate: format(startDate, 'yyyy-MM-dd'),
      endDate: format(endDate, 'yyyy-MM-dd'),
    });

    if (!historicalData || historicalData.length === 0) {
      return { error: "Could not fetch historical data for the selected range. Please try a different range." };
    }
    
    const hashRateTh = convertHashRateToTh(hashRate, hashRateUnit);
    const dailyPowerConsumptionKwh = (powerConsumption * 24) / 1000;

    const yearlyResultsMap = new Map<number, YearlyResult>();

    historicalData.forEach(data => {
      const date = new Date(data.date);
      const year = date.getUTCFullYear();

      let yearData = yearlyResultsMap.get(year);
      if (!yearData) {
        yearData = {
          year,
          btcMined: 0,
          revenue: 0,
          powerCost: 0,
          poolFeeCost: 0,
          profit: 0,
        };
        yearlyResultsMap.set(year, yearData);
      }
      
      const blockReward = getBlockReward(date);
      const secondsToFindBlock = (data.difficulty * (2 ** 32)) / (hashRateTh * 1e12);
      const btcMined = (SECONDS_PER_DAY / secondsToFindBlock) * blockReward;
      const revenue = btcMined * data.price;
      const powerCostForDay = dailyPowerConsumptionKwh * powerCost;
      const poolFeeCost = revenue * (poolFee / 100);
      const profit = revenue - powerCostForDay - poolFeeCost;

      yearData.btcMined += btcMined;
      yearData.revenue += revenue;
      yearData.powerCost += powerCostForDay;
      yearData.poolFeeCost += poolFeeCost;
      yearData.profit += profit;
    });

    const yearlyResults = Array.from(yearlyResultsMap.values()).sort((a,b) => a.year - b.year);
    
    const totalProfit = yearlyResults.reduce((acc, curr) => acc + curr.profit, 0);
    const finalHardwareCost = hardwareCost || 0;
    const netProfit = totalProfit - finalHardwareCost;
    
    return {
      data: {
        yearlyResults,
        netProfit,
        hardwareCost: finalHardwareCost,
        totalProfit
      }
    };

  } catch (e: any) {
    console.error("Yearly Calculation error:", e);
    return { error: e.message || "An internal error occurred during calculation." };
  }
}
