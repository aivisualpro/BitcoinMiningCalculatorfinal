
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

async function getHistoricalDifficulty(startDate: string, endDate: string): Promise<Map<string, number>> {
    const url = `https://api.blockchain.info/charts/difficulty?timespan=all&format=json`;
    const response = await fetch(url, { cache: 'force-cache' });
    if (!response.ok) {
        throw new Error('Failed to fetch historical difficulty data.');
    }
    const difficultyData = await response.json();
    const difficultyMap = new Map<string, number>();

    const sortedData = difficultyData.values.sort((a: any, b: any) => a.x - b.x);
    
    let currentDate = startOfDay(new Date(startDate));
    const lastDate = startOfDay(new Date(endDate));
    let dataIndex = 0;

    while (currentDate <= lastDate) {
        currentDate.setMinutes(currentDate.getMinutes() + currentDate.getTimezoneOffset());
        const dateString = formatISO(currentDate, { representation: 'date' });
        
        while(dataIndex + 1 < sortedData.length && startOfDay(new Date(sortedData[dataIndex + 1].x * 1000)) <= currentDate) {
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

    // CoinGecko API requires timestamps in seconds
    const fromTimestamp = getUnixTime(start);
    // Add one day to the end date to include it in the range
    const toTimestamp = getUnixTime(addDays(end, 1));
    
    const url = `https://api.coingecko.com/api/v3/coins/bitcoin/market_chart/range?vs_currency=usd&from=${fromTimestamp}&to=${toTimestamp}`;
    
    const response = await fetch(url);
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch historical price data from CoinGecko: ${errorText}`);
    }
    const priceData = await response.json();
    const priceMap = new Map<string, number>();

    if (!priceData.prices) {
        throw new Error('Invalid data format from CoinGecko API.');
    }
    
    // The market_chart/range endpoint returns daily data, but the timestamp can be inconsistent.
    // We group by date and take the max price for that day.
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

    // Now populate the price map for the entire date range
    let currentDate = start;
    while (currentDate <= end) {
        currentDate.setMinutes(currentDate.getMinutes() + currentDate.getTimezoneOffset());
        const dateString = formatISO(currentDate, { representation: 'date' });
        const price = dailyHighs.get(dateString);
        if (price !== undefined) {
             priceMap.set(dateString, price);
        }
        currentDate = addDays(currentDate, 1);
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
        // THIS IS THE FIX: Adjust for timezone offset to prevent date shifting.
        currentDate.setMinutes(currentDate.getMinutes() + currentDate.getTimezoneOffset());
        const dateString = formatISO(currentDate, { representation: 'date' });
        
        const price = priceMap.get(dateString);
        const difficulty = difficultyMap.get(dateString);

        if (price !== undefined) lastKnownPrice = price;
        if (difficulty !== undefined) lastKnownDifficulty = difficulty;

        // Ensure we only add data if we have both a price and difficulty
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
