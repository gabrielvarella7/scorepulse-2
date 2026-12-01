import { createOpenAI } from "@ai-sdk/openai";

export function getOpenAIModelId() {
  // gpt-4.1: janela maior; ainda assim truncamos trechos do edital
  return process.env.OPENAI_MODEL?.trim() || "gpt-4.1";
}

export function getOpenAIModel() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const modelId = getOpenAIModelId();

  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY não configurada. Copie .env.example para .env, defina a chave OpenAI e reinicie o npm run dev.",
    );
  }

  return createOpenAI({ apiKey })(modelId);
}
