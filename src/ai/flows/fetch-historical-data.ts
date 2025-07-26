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
  
  let allPriceValues: any[] = [];
  let allDifficultyValues: any[] = [];
  
  const baseUrl = 'https://api.blockchain.info/charts/';
  const timespan = `365days`; // Fetch data in 1-year chunks to avoid API limits

  for (let year = start.getUTCFullYear(); year <= end.getUTCFullYear(); year++) {
    // Construct URLs for each year
    const priceUrl = `${baseUrl}market-price?timespan=${timespan}&start=${year}-01-01&format=json`;
    const difficultyUrl = `${baseUrl}difficulty?timespan=${timespan}&start=${year}-01-01&format=json`;
    
    try {
        const [priceResponse, difficultyResponse] = await Promise.all([
        fetch(priceUrl),
        fetch(difficultyUrl),
        ]);

        if (!priceResponse.ok || !difficultyResponse.ok) {
            console.warn(`Failed to fetch data for year ${year}. Skipping.`);
            continue;
        }

        const priceData = await priceResponse.json();
        const difficultyData = await difficultyResponse.json();
        
        if (priceData?.values) {
            allPriceValues.push(...priceData.values);
        }
        if (difficultyData?.values) {
            allDifficultyValues.push(...difficultyData.values);
        }
    } catch (e) {
        console.error(`Error fetching data for year ${year}:`, e);
    }
  }

  // Create maps for efficient lookup
  const priceMap = new Map<string, number>();
  for (const point of allPriceValues) {
    if (typeof point?.x === 'number' && typeof point?.y === 'number') {
        const date = new Date(point.x * 1000).toISOString().slice(0, 10);
        priceMap.set(date, point.y);
    }
  }

  const difficultyMap = new Map<string, number>();
  for (const point of allDifficultyValues) {
    if (typeof point?.x === 'number' && typeof point?.y === 'number') {
        const date = new Date(point.x * 1000).toISOString().slice(0, 10);
        difficultyMap.set(date, point.y);
    }
  }

  // Merge data, ensuring both price and difficulty exist for a date
  const historicalData: FetchHistoricalDataOutput = [];
  
  // Iterate through the price map and add data only if a corresponding difficulty exists.
  for (const [dateStr, price] of priceMap.entries()) {
    const currentDate = new Date(dateStr);
    // Filter out dates outside the requested range
    if (currentDate >= start && currentDate <= end) {
      if (difficultyMap.has(dateStr)) {
        const difficulty = difficultyMap.get(dateStr);
        // Final check to ensure we have valid numbers before pushing
        if (typeof price === 'number' && typeof difficulty === 'number') {
           historicalData.push({
              date: dateStr,
              price: price,
              difficulty: difficulty,
            });
        }
      }
    }
  }
  
  // Sort by date ascending to ensure data is in correct order.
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
