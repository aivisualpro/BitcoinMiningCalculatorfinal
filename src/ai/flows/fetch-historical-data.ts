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
  const baseUrl = 'https://api.blockchain.info/charts/';
  // Note: The timespan parameter might not be perfectly accurate for all ranges, but it's what the API supports.
  const timespan = `${getDateDiff(startDate, endDate)}days`;
  const priceUrl = `${baseUrl}market-price?timespan=${timespan}&format=json`;
  const difficultyUrl = `${baseUrl}difficulty?timespan=${timespan}&format=json`;

  const [priceResponse, difficultyResponse] = await Promise.all([
    fetch(priceUrl),
    fetch(difficultyUrl),
  ]);

  if (!priceResponse.ok || !difficultyResponse.ok) {
    throw new Error('Failed to fetch historical data from Blockchain.info API.');
  }

  const priceData = await priceResponse.json();
  const difficultyData = await difficultyResponse.json();

  if (!priceData?.values || !difficultyData?.values) {
    throw new Error('Invalid data format from Blockchain.info API.');
  }

  // Create maps for efficient lookup
  const priceMap = new Map<string, number>();
  for (const point of priceData.values) {
    const date = new Date(point.x * 1000).toISOString().slice(0, 10);
    priceMap.set(date, point.y);
  }

  const difficultyMap = new Map<string, number>();
  for (const point of difficultyData.values) {
    const date = new Date(point.x * 1000).toISOString().slice(0, 10);
    difficultyMap.set(date, point.y);
  }

  // Merge data, ensuring both price and difficulty exist for a date
  const historicalData: FetchHistoricalDataOutput = [];
  const allDates = new Set([...priceMap.keys(), ...difficultyMap.keys()]);
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  for (const dateStr of allDates) {
    const currentDate = new Date(dateStr);
    // Ensure the date is within the requested range
    if (currentDate >= start && currentDate <= end) {
      if (priceMap.has(dateStr) && difficultyMap.has(dateStr)) {
        historicalData.push({
          date: dateStr,
          price: priceMap.get(dateStr)!,
          difficulty: difficultyMap.get(dateStr)!,
        });
      }
    }
  }
  
  // Sort by date ascending
  return historicalData.sort((a, b) => a.date.localeCompare(b.date));
}
);

function getDateDiff(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffInMs = Math.abs(end.getTime() - start.getTime());
  return Math.ceil(diffInMs / (1000 * 60 * 60 * 24));
}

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
