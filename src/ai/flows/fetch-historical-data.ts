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
    
    // Start with some base values
    let price = 5000;
    let difficulty = 1000000000000;

    while (currentDate <= lastDate) {
        // Simulate some random fluctuations
        price = price * (1 + (Math.random() - 0.49) * 0.1); 
        difficulty = difficulty * (1 + (Math.random() - 0.48) * 0.05);

        data.push({
            date: currentDate.toISOString().slice(0, 10),
            price: Math.max(0, price), // Ensure price is not negative
            difficulty: Math.max(1, difficulty), // Ensure difficulty is not negative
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

const fetchHistoricalDataPrompt = ai.definePrompt({
  name: 'fetchHistoricalDataPrompt',
  tools: [getHistoricalData],
  input: {schema: FetchHistoricalDataInputSchema},
  output: {schema: FetchHistoricalDataOutputSchema},
  prompt: `Use the getHistoricalData tool to generate placeholder historical Bitcoin price and mining difficulty data for the date range between {{startDate}} and {{endDate}}.`,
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
