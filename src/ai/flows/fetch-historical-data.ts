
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
import { addDays, differenceInDays, formatISO, getUnixTime, startOfDay } from "date-fns";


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

// Server-side cache
const cache = new Map<string, any>();

async function getHistoricalDifficulty(startDate: string, endDate: string): Promise<Map<string, number>> {
    const cacheKey = `difficulty-all`;
    if (cache.has(cacheKey)) {
        const allDifficultyData = cache.get(cacheKey);
        return filterDifficultyForRange(allDifficultyData, startDate, endDate);
    }
    
    const url = `https://api.blockchain.info/charts/difficulty?timespan=all&format=json`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error('Failed to fetch historical difficulty data.');
    }
    const difficultyData = await response.json();
    cache.set(cacheKey, difficultyData); // Cache the full response

    return filterDifficultyForRange(difficultyData, startDate, endDate);
}

function filterDifficultyForRange(difficultyData: any, startDate: string, endDate: string): Map<string, number> {
    const difficultyMap = new Map<string, number>();
    const sortedData = difficultyData.values.sort((a: any, b: any) => a.x - b.x);
    
    let currentDate = startOfDay(new Date(startDate));
    const lastDate = startOfDay(new Date(endDate));
    let dataIndex = 0;

    while (currentDate <= lastDate) {
        const dateWithOffset = new Date(currentDate);
        dateWithOffset.setMinutes(dateWithOffset.getMinutes() + dateWithOffset.getTimezoneOffset());
        const dateString = formatISO(dateWithOffset, { representation: 'date' });
        
        while(dataIndex + 1 < sortedData.length && startOfDay(new Date(sortedData[dataIndex + 1].x * 1000)) <= dateWithOffset) {
            dataIndex++;
        }
        
        if(sortedData[dataIndex]) {
            difficultyMap.set(dateString, sortedData[dataIndex].y);
        }
        
        currentDate = addDays(currentDate, 1);
    }
    
    return difficultyMap;
}

async function getHistoricalPrice(startDate: string, endDate: string): Promise<Map<string, number>> {
    const start = startOfDay(new Date(startDate));
    const end = startOfDay(new Date(endDate));
    const cacheKey = `price-${formatISO(start, { representation: 'date' })}-${formatISO(end, { representation: 'date' })}`;

    if (cache.has(cacheKey)) {
        return cache.get(cacheKey);
    }

    const fromTimestamp = getUnixTime(start);
    const toTimestamp = getUnixTime(addDays(end, 1)); // Add 1 day to make the range inclusive
    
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
        const dateString = formatISO(date, { representation: 'date' });
        const price = pricePoint[1];

        const existingHigh = dailyHighs.get(dateString) || 0;
        if (price > existingHigh) {
            dailyHighs.set(dateString, price);
        }
    });

    const priceMap = new Map<string, number>();
    let currentDate = start;
    while (currentDate <= end) {
        const dateString = formatISO(currentDate, { representation: 'date' });
        const price = dailyHighs.get(dateString);
        if (price !== undefined) {
             priceMap.set(dateString, price);
        }
        currentDate = addDays(currentDate, 1);
    }

    cache.set(cacheKey, priceMap);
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
    
    const [difficultyMap, priceMap] = await Promise.all([
        getHistoricalDifficulty(startDate, endDate),
        getHistoricalPrice(startDate, endDate)
    ]);

    const combinedData: FetchHistoricalDataOutput = [];
    let currentDate = startOfDay(new Date(startDate));
    const lastDate = startOfDay(new Date(endDate));

    let lastKnownPrice = 0;
    let lastKnownDifficulty = 0;
    
    while(currentDate <= lastDate) {
        const dateWithOffset = new Date(currentDate)
        dateWithOffset.setMinutes(dateWithOffset.getMinutes() + dateWithOffset.getTimezoneOffset());
        const dateString = formatISO(dateWithOffset, { representation: 'date' });
        
        const price = priceMap.get(formatISO(currentDate, { representation: 'date' }));
        const difficulty = difficultyMap.get(dateString);

        if (price !== undefined) lastKnownPrice = price;
        if (difficulty !== undefined) lastKnownDifficulty = difficulty;

        // Ensure we only add data if we have both a price and difficulty for the start of the period
        if(lastKnownPrice > 0 && lastKnownDifficulty > 0) {
             combinedData.push({
                date: dateString,
                price: lastKnownPrice,
                difficulty: lastKnownDifficulty
            });
        }
       
        currentDate = addDays(currentDate, 1);
    }
    
    combinedData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    return combinedData;
  }
);
