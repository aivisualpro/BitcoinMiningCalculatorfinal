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
  const priceUrl = `${baseUrl}market-price?timespan=${getDateDiff(startDate, endDate)}days&format=json`;
  const difficultyUrl = `${baseUrl}difficulty?timespan=${getDateDiff(startDate, endDate)}days&format=json`;

  const [priceData, difficultyData] = await Promise.all([
    fetch(priceUrl).then(res => res.json()),
    fetch(difficultyUrl).then(res => res.json()),
  ]);

  if (!priceData || !difficultyData || !priceData.values || !difficultyData.values) {
    throw new Error('Failed to fetch historical data from the API.');
  }

  const historicalData: FetchHistoricalDataOutput = [];

  for (let i = 0; i < priceData.values.length; i++) {
    const date = new Date(priceData.values[i].x * 1000).toISOString().slice(0, 10);
    const price = priceData.values[i].y;
    const difficultyValue = difficultyData.values.find(d => new Date(d.x * 1000).toISOString().slice(0, 10) === date);
    const difficulty = difficultyValue ? difficultyValue.y : 0; // Use 0 if difficulty is not available for the date

    historicalData.push({
      date,
      price,
      difficulty,
    });
  }

  return historicalData;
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
