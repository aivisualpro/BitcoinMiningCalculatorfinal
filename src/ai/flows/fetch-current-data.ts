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
  difficulty: z.number().describe('The current Bitcoin mining difficulty.'),
});
export type CurrentDataOutput = z.infer<typeof CurrentDataOutputSchema>;

export async function fetchCurrentData(): Promise<CurrentDataOutput | undefined> {
  return fetchCurrentDataFlow();
}

const getCurrentData = ai.defineTool({
  name: 'getCurrentData',
  description: 'Fetches the current Bitcoin price from ticker and the current mining difficulty.',
  outputSchema: CurrentDataOutputSchema,
},
async () => {
    const priceUrl = `https://blockchain.info/ticker`;
    const difficultyUrl = `https://blockchain.info/q/getdifficulty`;

    const [priceResponse, difficultyResponse] = await Promise.all([
        fetch(priceUrl),
        fetch(difficultyUrl),
    ]);
    
    if (!priceResponse.ok || !difficultyResponse.ok) {
        throw new Error('Failed to fetch current data from Blockchain.info API.');
    }

    const priceData = await priceResponse.json();
    const difficultyData = await difficultyResponse.text();

    const price = priceData.USD.last;
    const difficulty = parseFloat(difficultyData);

    return { price, difficulty };
}
);


const fetchCurrentDataPrompt = ai.definePrompt({
  name: 'fetchCurrentDataPrompt',
  tools: [getCurrentData],
  prompt: `Use the getCurrentData tool to fetch the current Bitcoin price and mining difficulty and return it.`,
});

const fetchCurrentDataFlow = ai.defineFlow(
  {
    name: 'fetchCurrentDataFlow',
    outputSchema: CurrentDataOutputSchema,
  },
  async () => {
    const {output} = await fetchCurrentDataPrompt({});
    return output;
  }
);
