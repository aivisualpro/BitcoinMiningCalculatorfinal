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

export async function fetchHistoricalData(input: FetchHistoricalDataInput): Promise<FetchHistoricalDataOutput> {
  return fetchHistoricalDataFlow(input);
}

const getHistoricalData = ai.defineTool({
  name: 'getHistoricalData',
  description: 'Fetches historical Bitcoin price and mining difficulty data from an external API for a given date range.',
  inputSchema: FetchHistoricalDataInputSchema,
  outputSchema: FetchHistoricalDataOutputSchema,
},
async (input) => {
  const {startDate, endDate} = input;
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  const timespanInDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

  const baseUrl = 'https://api.blockchain.info/charts/';
  const timespan = `${timespanInDays}days`;

  const priceUrl = `${baseUrl}market-price?timespan=${timespan}&start=${startDate}&format=json`;
  const difficultyUrl = `${baseUrl}difficulty?timespan=${timespan}&start=${startDate}&format=json`;

  let priceValues: any[] = [];
  let difficultyValues: any[] = [];
    
  try {
      const [priceResponse, difficultyResponse] = await Promise.all([
        fetch(priceUrl),
        fetch(difficultyUrl),
      ]);

      if (priceResponse.ok) {
          const priceData = await priceResponse.json();
          if (priceData?.values) {
            priceValues = priceData.values;
          }
      } else {
           console.warn(`Failed to fetch price data for range ${startDate} - ${endDate}.`);
      }

      if (difficultyResponse.ok) {
           const difficultyData = await difficultyResponse.json();
          if (difficultyData?.values) {
            difficultyValues = difficultyData.values;
          }
      } else {
          console.warn(`Failed to fetch difficulty data for range ${startDate} - ${endDate}.`);
      }
  } catch (e) {
      console.error(`Error fetching data for range ${startDate} - ${endDate}:`, e);
  }


  const priceMap = new Map<string, number>();
  for (const point of priceValues) {
    if (typeof point?.x === 'number' && typeof point?.y === 'number') {
        const date = new Date(point.x * 1000).toISOString().slice(0, 10);
        priceMap.set(date, point.y);
    }
  }

  const difficultyMap = new Map<string, number>();
  for (const point of difficultyValues) {
    if (typeof point?.x === 'number' && typeof point?.y === 'number') {
        const date = new Date(point.x * 1000).toISOString().slice(0, 10);
        difficultyMap.set(date, point.y);
    }
  }
  
  const historicalData: FetchHistoricalDataOutput = [];
  
  for (const [dateStr, price] of priceMap.entries()) {
    if (difficultyMap.has(dateStr)) {
        const difficulty = difficultyMap.get(dateStr);
        if (typeof price === 'number' && typeof difficulty === 'number') {
           historicalData.push({
              date: dateStr,
              price: price,
              difficulty: difficulty,
            });
        }
    }
  }
  
  return historicalData.sort((a, b) => a.date.localeCompare(b.date));
}
);

const fetchHistoricalDataPrompt = ai.definePrompt({
  name: 'fetchHistoricalDataPrompt',
  tools: [getHistoricalData],
  input: {schema: FetchHistoricalDataInputSchema},
  output: {schema: FetchHistoricalDataOutputSchema},
  prompt: `Use the getHistoricalData tool to fetch historical Bitcoin price and mining difficulty data for the date range between {{startDate}} and {{endDate}}.`,
});

const fetchHistoricalDataFlow = ai.defineFlow(
  {
    name: 'fetchHistoricalDataFlow',
    inputSchema: FetchHistoricalDataInputSchema,
    outputSchema: FetchHistoricalDataOutputSchema,
  },
  async input => {
    const {output} = await fetchHistoricalDataPrompt(input);
    return output!;
  }
);
