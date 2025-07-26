
'use server';

/**
 * @fileOverview This file defines a Genkit flow to fetch historical Bitcoin data (price and mining difficulty).
 *
 * - fetchHistoricalData - A function that orchestrates fetching historical Bitcoin data.
 * - FetchHistoricalDataInput - The input type for the fetchHistoricalData function.
 * - FetchHistoricalDataOutput - The return type for the fetchHistoricalData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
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

const FetchHistoricalDataOutputSchema = z.array(HistoricalDataSchema).describe('An array of historical Bitcoin data points.');
export type FetchHistoricalDataOutput = z.infer<typeof FetchHistoricalDataOutputSchema>;

// Server-side cache for difficulty to avoid hitting the API too often.
const difficultyCache = new Map<string, any>();

async function getHistoricalDifficulty(dates: string[]): Promise<Map<string, number>> {
    const cacheKey = `difficulty-all`;
    let allDifficultyData;

    if (difficultyCache.has(cacheKey)) {
        allDifficultyData = difficultyCache.get(cacheKey);
    } else {
        const url = `https://api.blockchain.info/charts/difficulty?timespan=all&format=json`;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Failed to fetch historical difficulty data.');
        }
        allDifficultyData = await response.json();
        difficultyCache.set(cacheKey, allDifficultyData);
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
    const priceMap = new Map<string, number>();
    
    // API has a limit on date range, so we may need to batch requests
    const BATCH_SIZE = 90; // CoinGecko's limit
    for (let i = 0; i < dates.length; i += BATCH_SIZE) {
        const dateBatch = dates.slice(i, i + BATCH_SIZE);
        const fromDate = dateBatch[0];
        const toDate = dateBatch[dateBatch.length - 1];

        const fromTimestamp = getUnixTime(startOfDay(parseISO(fromDate)));
        const toTimestamp = getUnixTime(addDays(startOfDay(parseISO(toDate)), 1));

        const url = `https://api.coingecko.com/api/v3/coins/bitcoin/market_chart/range?vs_currency=usd&from=${fromTimestamp}&to=${toTimestamp}`;
        
        const response = await fetch(url);
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to fetch historical price data from CoinGecko: ${errorText}`);
        }
        const priceData = await response.json();
        
        if (!priceData.prices) {
            throw new Error('Invalid data format from CoinGecko API.');
        }
        
        const dailyHighs = new Map<string, number>();

        priceData.prices.forEach((pricePoint: [number, number]) => {
            const date = startOfDay(new Date(pricePoint[0]));
            const dateString = format(date, 'yyyy-MM-dd');
            const price = pricePoint[1];

            const existingHigh = dailyHighs.get(dateString) || 0;
            if (price > existingHigh) {
                dailyHighs.set(dateString, price);
            }
        });

        dateBatch.forEach(dateString => {
            if (dailyHighs.has(dateString)) {
                priceMap.set(dateString, dailyHighs.get(dateString)!);
            }
        });
    }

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

    const combinedData = [...cachedData, ...fetchedData];
    combinedData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    return combinedData;
  }
);
