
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
    const url = `https://api.blockchain.info/charts/market-price?timespan=all&format=json`;
    const response = await fetch(url, { cache: 'force-cache' });
    if (!response.ok) {
        throw new Error('Failed to fetch historical price data.');
    }
    const priceData = await response.json();
    const priceMap = new Map<string, number>();

    const sortedData = priceData.values.sort((a: any, b: any) => a.x - b.x);
    
    let currentDate = new Date(startDate);
    const lastDate = new Date(endDate);
    let dataIndex = 0;

    while (currentDate <= lastDate) {
        const dateString = currentDate.toISOString().slice(0, 10);
        
        while(dataIndex + 1 < sortedData.length && new Date(sortedData[dataIndex + 1].x * 1000) <= currentDate) {
            dataIndex++;
        }
        
        if (sortedData[dataIndex]) {
             priceMap.set(dateString, sortedData[dataIndex].y);
        }
       
        currentDate.setDate(currentDate.getDate() + 1);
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
       
        currentDate.setDate(currentDate.getDate() + 1);
    }

    return combinedData;
  }
);
