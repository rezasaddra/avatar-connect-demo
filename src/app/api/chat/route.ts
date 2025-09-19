import { azure } from '@ai-sdk/azure';
import { openai } from '@ai-sdk/openai';
import { anthropic } from '@ai-sdk/anthropic';
import { groq } from '@ai-sdk/groq';
import { mistral } from '@ai-sdk/mistral';

import { streamText, generateText } from 'ai';
import { NextResponse } from 'next/server';
import {

  coffeeOrderTool,
  orderStatusTool,
  cancelOrderTool,
  companyInfoTool,
  developersTool,
} from '@/app/tools/tools';

// Types
type AIProvider = 'openai' | 'anthropic' | 'groq' | 'mistral' | 'azure';
type Message = {
  role: 'system' | 'user' | 'assistant';
  content: string;
  id?: string;
};

interface ChatRequestBody {
  messages: Message[];
  provider?: AIProvider;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  sessionId?: string;
}

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  console.log('🚀 CHAT API ROUTE HIT - POST function called!');
  try {
    // Parse and validate request
    const body: ChatRequestBody = await req.json();
    const provider = body.provider.split(':')[0];
    const model = body.provider.split(':')[1];
    const { messages, temperature = 0.7, maxTokens = 4096, sessionId } = body;

    console.log(
      `Request: ${JSON.stringify({ messages: messages.length, provider, model, sessionId }, null, 2)}`,
    );

    // Select provider
    const providerMap = {
      openai: () => openai(model),
      anthropic: () => anthropic(model),
      groq: () => groq(model),
      mistral: () => mistral(model),
      azure: () => azure(model), // Azure OpenAI
    };

    console.log(`Available providers: ${Object.keys(providerMap).join(', ')}`);
    console.log(`Requested provider: "${provider}"`);

    if (!providerMap[provider]) {
      throw new Error(
        `Invalid provider: ${provider}. Available providers: ${Object.keys(providerMap).join(', ')}`,
      );
    }

    const selectedProvider = providerMap[provider]();
    if (!selectedProvider) {
      throw new Error(`Failed to initialize provider: ${provider}`);
    }

    // Prepare tools for function calling
    const tools = {

      coffeeOrderTool,
      orderStatusTool,
      cancelOrderTool,
      companyInfoTool,
      developersTool,
    };

    // Add sessionId to tool parameters if available
    const toolsWithSession = Object.fromEntries(
      Object.entries(tools).map(([key, tool]) => [
        key,
        {
          ...tool,
          execute: async (params: any, context?: any) => {
            // Add sessionId to parameters if the tool expects it
            const toolParams =
              sessionId && 'sessionId' in (tool.parameters._def.shape || {})
                ? { ...params, sessionId }
                : params;
            return await tool.execute(toolParams, context);
          },
        },
      ]),
    );

    console.log('🚀 Starting streamText with model:', model);

    // Stream response with tools
    let result;
    try {
      result = await streamText({
        model: selectedProvider,
        messages,
        tools: toolsWithSession,
        toolChoice: 'auto', // Allow AI to choose when to use tools
        maxSteps: 5, // Allow multiple steps so AI can use tools AND then provide response
        temperature,
        maxTokens,
      });
      console.log('StreamText completed successfully');
    } catch (streamError) {
      console.error('❌ StreamText error details:', {
        name: streamError.name,
        message: streamError.message,
        stack: streamError.stack,
        cause: streamError.cause,
      });
      throw new Error(`StreamText failed: ${streamError.message}`);
    }

    // console.log('StreamText result:', result);

    let response;
    try {
      response = result.toDataStreamResponse();
    } catch (responseError) {
      console.error('❌ toDataStreamResponse failed:', responseError);
      throw new Error(`Failed to create data stream response: ${responseError.message}`);
    }

    return response;
  } catch (error) {
    console.error('Error in chat endpoint:', error);
    return NextResponse.json({ error: 'Failed to process chat request' }, { status: 500 });
  }
}
