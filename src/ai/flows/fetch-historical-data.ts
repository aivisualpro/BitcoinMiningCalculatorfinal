
'use server';

/**
 * @fileOverview This file defines a Genkit flow to fetch historical Bitcoin data (price and mining difficulty).
 *
 * - fetchHistoricalData - A function that orchestrates fetching historical Bitcoin data.
 * - FetchHistoricalDataInput - The input type for the fetchHistoricalData function.
 * - FetchHistoricalDataOutput - The return type for the fetchHistoricalData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import { addDays, differenceInDays, formatISO, getUnixTime, startOfDay, eachDayOfInterval, format, parseISO } from "date-fns";
import { getCachedHistoricalData, saveHistoricalData } from '@/services/database';
import type { DailyResult } from '@/lib/types';


const FetchHistoricalDataInputSchema = z.object({
  startDate: z.string().describe('The start date for the historical data in ISO format (YYYY-MM-DD).'),
  endDate: z.string().describe('The end date for the historical data in ISO format (YYYY-MM-DD).'),
});
export type FetchHistoricalDataInput = z.infer<typeof FetchHistoricalDataInputSchema>;

const HistoricalDataSchema = z.object({
  date: z.string().describe('The date for the data point (YYYY-MM-DD).'),
  price: z.number().describe('The Bitcoin price on the given date in USD.'),
  difficulty: z.number().describe('The Bitcoin mining difficulty on the given date.'),
});

const FetchHistoricalDataOutputSchema = z.object({
    results: z.array(HistoricalDataSchema).describe('An array of historical Bitcoin data points.'),
    source: z.enum(['cache', 'api', 'mixed']).describe('The source of the data (cache, api, or mixed).')
});
export type FetchHistoricalDataOutput = z.infer<typeof FetchHistoricalDataOutputSchema>;

// Server-side cache for data to avoid hitting APIs too often.
const dataCache = new Map<string, any>();

async function getHistoricalDifficulty(dates: string[]): Promise<Map<string, number>> {
    const cacheKey = `difficulty-all`;
    let allDifficultyData;

    if (dataCache.has(cacheKey)) {
        allDifficultyData = dataCache.get(cacheKey);
    } else {
        const url = `https://api.blockchain.info/charts/difficulty?timespan=all&format=json`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Failed to fetch historical difficulty data.');
        }
        allDifficultyData = await response.json();
        dataCache.set(cacheKey, allDifficultyData);
    }

    const difficultyMap = new Map<string, number>();
    const sortedData = allDifficultyData.values.sort((a: any, b: any) => a.x - b.x);
    
    dates.forEach(dateStr => {
        const targetDate = startOfDay(parseISO(dateStr));
        let dataIndex = sortedData.findIndex((d: any, i: number) => {
            const pointDate = startOfDay(new Date(d.x * 1000));
            const nextPointDate = i + 1 < sortedData.length ? startOfDay(new Date(sortedData[i+1].x * 1000)) : null;
            return targetDate >= pointDate && (nextPointDate === null || targetDate < nextPointDate);
        });

        if (dataIndex !== -1) {
            difficultyMap.set(dateStr, sortedData[dataIndex].y);
        }
    });

    return difficultyMap;
}

async function getHistoricalPrice(dates: string[]): Promise<Map<string, number>> {
    const cacheKey = `price-all`;
    let allPriceData;

    if (dataCache.has(cacheKey)) {
        allPriceData = dataCache.get(cacheKey);
    } else {
        const url = `https://api.blockchain.info/charts/market-price?timespan=all&format=json`;
        const response = await fetch(url);
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to fetch historical price data from Blockchain.info: ${errorText}`);
        }
        allPriceData = await response.json();
        dataCache.set(cacheKey, allPriceData);
    }

    const priceMap = new Map<string, number>();
    const priceDataMap = new Map<string, number>();
    allPriceData.values.forEach((d: any) => {
        const dateString = format(startOfDay(new Date(d.x * 1000)), 'yyyy-MM-dd');
        priceDataMap.set(dateString, d.y);
    });

    dates.forEach(dateStr => {
        if (priceDataMap.has(dateStr)) {
            priceMap.set(dateStr, priceDataMap.get(dateStr)!);
        } else {
            // If exact date not found, find the closest previous date (simple backfill)
            let tempDate = parseISO(dateStr);
            let closestPrice: number | undefined;
            for(let i=0; i < 5; i++) { // Check up to 5 days back
                tempDate = addDays(tempDate, -1);
                const pastDateStr = format(tempDate, 'yyyy-MM-dd');
                if (priceDataMap.has(pastDateStr)) {
                    closestPrice = priceDataMap.get(pastDateStr);
                    break;
                }
            }
            if (closestPrice) {
                priceMap.set(dateStr, closestPrice);
            }
        }
    });

    return priceMap;
}


export async function fetchHistoricalData(input: FetchHistoricalDataInput): Promise<FetchHistoricalDataOutput> {
  return fetchHistoricalDataFlow(input);
}

const fetchHistoricalDataFlow = ai.defineFlow(
  {
    name: 'fetchHistoricalDataFlow',
    inputSchema: FetchHistoricalDataInputSchema,
    outputSchema: FetchHistoricalDataOutputSchema,
  },
  async ({ startDate, endDate }) => {
    
    const sDate = startOfDay(parseISO(startDate));
    const eDate = startOfDay(parseISO(endDate));

    const allDatesInRange = eachDayOfInterval({ start: sDate, end: eDate }).map(d => format(d, 'yyyy-MM-dd'));

    const cachedData = await getCachedHistoricalData(startDate, endDate);
    const cachedDataMap = new Map(cachedData.map(d => [d.date, d]));
    
    const missingDates = allDatesInRange.filter(date => !cachedDataMap.has(date));

    let fetchedData: DailyResult[] = [];
    let source: 'cache' | 'api' | 'mixed';

    if (missingDates.length > 0) {
        const [difficultyMap, priceMap] = await Promise.all([
            getHistoricalDifficulty(missingDates),
            getHistoricalPrice(missingDates)
        ]);

        missingDates.forEach(date => {
            const price = priceMap.get(date);
            const difficulty = difficultyMap.get(date);

            if (price !== undefined && difficulty !== undefined) {
                 fetchedData.push({
                    date,
                    price,
                    difficulty,
                    // These fields will be calculated later
                    btcMined: 0,
                    revenue: 0,
                    powerCost: 0,
                    poolFeeCost: 0,
                    profit: 0,
                });
            }
        });
        
        if (fetchedData.length > 0) {
            await saveHistoricalData(fetchedData);
        }
    }

    if (missingDates.length === 0) {
        source = 'cache';
    } else if (cachedData.length === 0) {
        source = 'api';
    } else {
        source = 'mixed';
    }


    const combinedData = [...cachedData, ...fetchedData];
    combinedData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    const finalResults = allDatesInRange.map(date => {
        return combinedData.find(d => d.date === date);
    }).filter(d => d !== undefined);

    // @ts-ignore - The object structure is compatible but TS can't infer it perfectly.
    return { results: finalResults, source };
  }
);
