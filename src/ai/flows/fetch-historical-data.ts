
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
import { addDays, differenceInDays, formatISO } from "date-fns";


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
    
    let currentDate = new Date(startDate);
    const lastDate = new Date(endDate);
    let dataIndex = 0;

    while (currentDate <= lastDate) {
        const dateString = currentDate.toISOString().slice(0, 10);
        
        while(dataIndex + 1 < sortedData.length && new Date(sortedData[dataIndex + 1].x * 1000) <= currentDate) {
            dataIndex++;
        }
        
        if(sortedData[dataIndex]) {
            difficultyMap.set(dateString, sortedData[dataIndex].y);
        }
        
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return difficultyMap;
}


async function getHistoricalPrice(startDate: string, endDate: string): Promise<Map<string, number>> {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = differenceInDays(end, start);
    
    const url = `https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=${days}&interval=daily`;
    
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

    priceData.prices.forEach((pricePoint: [number, number]) => {
        const date = new Date(pricePoint[0]);
        const dateString = formatISO(date, { representation: 'date' });
        // Using high price for the day
        priceMap.set(dateString, pricePoint[1]);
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
    // To get the high price, we need to use a different endpoint that provides OHLC data.
    // The market_chart endpoint doesn't seem to provide high/low prices directly.
    // Let's adjust to fetch daily data and extract the high.
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = differenceInDays(end, start);
    const url = `https://api.coingecko.com/api/v3/coins/bitcoin/ohlc?vs_currency=usd&days=${days > 0 ? days : 1}`;

    const [difficultyMap, priceResponse] = await Promise.all([
        getHistoricalDifficulty(startDate, endDate),
        fetch(url)
    ]);
    
    if (!priceResponse.ok) {
        const errorText = await priceResponse.text();
        throw new Error(`Failed to fetch historical OHLC price data from CoinGecko: ${errorText}`);
    }

    const priceData = await priceResponse.json();
    const priceMap = new Map<string, number>();

    if (Array.isArray(priceData)) {
        priceData.forEach((ohlc: [number, number, number, number, number]) => {
            const date = new Date(ohlc[0]);
            const dateString = formatISO(date, { representation: 'date' });
            const highPrice = ohlc[2]; // [time, open, high, low, close]
            priceMap.set(dateString, highPrice);
        });
    }

    const combinedData: FetchHistoricalDataOutput = [];
    let currentDate = new Date(startDate);
    const lastDate = new Date(endDate);
    
    while(currentDate <= lastDate) {
        const dateString = currentDate.toISOString().slice(0, 10);
        
        const price = priceMap.get(dateString);
        const difficulty = difficultyMap.get(dateString);

        if(price !== undefined && difficulty !== undefined) {
             combinedData.push({
                date: dateString,
                price: price,
                difficulty: difficulty
            });
        }
       
        currentDate = addDays(currentDate, 1);
    }
    
    // Sort by date ascending to ensure chronological order
    combinedData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    return combinedData;
  }
);
