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


// Placeholder data generation
function generateHistoricalData(startDate: string, endDate: string): FetchHistoricalDataOutput {
    const data: FetchHistoricalDataOutput = [];
    let currentDate = new Date(startDate);
    const lastDate = new Date(endDate);

    // Start with more realistic base values, especially for difficulty
    let price = 60000;
    let difficulty = 88_000_000_000_000; // 88 Trillion, closer to current reality

    while (currentDate <= lastDate) {
        // Simulate some random fluctuations
        // Less volatile daily changes for more realistic simulation
        price = price * (1 + (Math.random() - 0.495) * 0.05); // Smaller daily price change
        difficulty = difficulty * (1 + (Math.random() - 0.48) * 0.01); // Smaller daily difficulty change

        data.push({
            date: currentDate.toISOString().slice(0, 10),
            price: Math.max(1000, price), // Keep price realistic
            difficulty: Math.max(1_000_000_000_000, difficulty), // Keep difficulty realistic
        });

        currentDate.setDate(currentDate.getDate() + 1);
    }
    return data;
}


export async function fetchHistoricalData(input: FetchHistoricalDataInput): Promise<FetchHistoricalDataOutput> {
  return fetchHistoricalDataFlow(input);
}

const getHistoricalData = ai.defineTool({
  name: 'getHistoricalData',
  description: 'Generates placeholder historical Bitcoin price and mining difficulty data for a given date range.',
  inputSchema: FetchHistoricalDataInputSchema,
  outputSchema: FetchHistoricalDataOutputSchema,
},
async (input) => {
  return generateHistoricalData(input.startDate, input.endDate);
}
);

const fetchHistoricalDataFlow = ai.defineFlow(
  {
    name: 'fetchHistoricalDataFlow',
    inputSchema: FetchHistoricalDataInputSchema,
    outputSchema: FetchHistoricalDataOutputSchema,
  },
  async input => {
    // Directly call the tool to generate data.
    // The prompt is no longer necessary as we are not using an LLM to decide.
    const historicalData = await getHistoricalData(input);
    return historicalData;
  }
);
