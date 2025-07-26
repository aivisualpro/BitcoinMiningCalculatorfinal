'use server';

/**
 * @fileOverview This file defines a Genkit flow to fetch the current Bitcoin price and difficulty.
 *
 * - fetchCurrentData - A function that returns the current price and difficulty.
 * - CurrentDataOutput - The return type for the fetchCurrentData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CurrentDataOutputSchema = z.object({
  price: z.number().describe('The current Bitcoin price in USD.'),
  price24hChange: z.number().describe('The 24-hour price change in USD.'),
  price24hChangePercent: z.number().describe('The 24-hour price change in percent.'),
  difficulty: z.number().describe('The current Bitcoin mining difficulty.'),
  lastUpdated: z.string().describe('The ISO string of the last update time.'),
});
export type CurrentDataOutput = z.infer<typeof CurrentDataOutputSchema>;

export async function fetchCurrentData(): Promise<CurrentDataOutput> {
  return fetchCurrentDataFlow();
}

const fetchCurrentDataFlow = ai.defineFlow(
  {
    name: 'fetchCurrentDataFlow',
    outputSchema: CurrentDataOutputSchema,
  },
  async () => {
    const priceUrl = `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true&include_last_updated_at=true`;
    const difficultyUrl = `https://blockchain.info/q/getdifficulty`;

    const [priceResponse, difficultyResponse] = await Promise.all([
        fetch(priceUrl),
        fetch(difficultyUrl),
    ]);
    
    if (!priceResponse.ok || !difficultyResponse.ok) {
        throw new Error('Failed to fetch current data from external APIs.');
    }

    const priceData = await priceResponse.json();
    const difficultyData = await difficultyResponse.text();

    const bitcoinData = priceData.bitcoin;

    const price = bitcoinData.usd;
    const price24hChange = bitcoinData.usd_24h_change;
    const price24hChangePercent = bitcoinData.usd_24h_change; // The API returns this as a raw number, not a percentage ready value
    const difficulty = parseFloat(difficultyData);
    const lastUpdated = new Date(bitcoinData.last_updated_at * 1000).toISOString();


    return { price, price24hChange, price24hChangePercent, difficulty, lastUpdated };
  }
);
