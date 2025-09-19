import { anthropic } from '@ai-sdk/anthropic';
import { azure } from '@ai-sdk/azure';
import { vertex } from '@ai-sdk/google-vertex';
import { mistral } from '@ai-sdk/mistral';
import { createOpenAI, openai } from '@ai-sdk/openai';
import { experimental_createProviderRegistry as createProviderRegistry } from 'ai';

export const registry = createProviderRegistry({
  anthropic,
  vertex,
  mistral,
  azure,
  openai: createOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  }),
});
