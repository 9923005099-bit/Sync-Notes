const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';

const getEnv = (key, fallback = undefined) => {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
};

export class OpenRouterError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = 'OpenRouterError';
    this.status = status;
    this.body = body;
  }
}

export const isOpenRouterConfigured = () => {
  return Boolean(getEnv('OPENROUTER_API_KEY'));
};

export const openRouterChatCompletion = async ({
  messages,
  model,
  temperature = 0.2,
  maxTokens = 800,
  signal,
}) => {
  if (!globalThis.fetch) {
    throw new OpenRouterError(
      'Fetch API is not available in this Node runtime. Use Node 18+ or add a fetch polyfill.'
    );
  }

  const apiKey = getEnv('OPENROUTER_API_KEY');
  if (!apiKey) {
    throw new OpenRouterError('OPENROUTER_API_KEY is not set.');
  }

  const baseUrl = getEnv('OPENROUTER_BASE_URL', DEFAULT_BASE_URL);
  const resolvedModel = model || getEnv('OPENROUTER_MODEL', 'openai/gpt-4o-mini');

  const siteUrl = getEnv('OPENROUTER_SITE_URL');
  const appName = getEnv('OPENROUTER_APP_NAME');

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  // Optional but recommended by OpenRouter for attribution
  if (siteUrl) headers['HTTP-Referer'] = siteUrl;
  if (appName) headers['X-Title'] = appName;

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: resolvedModel,
      temperature,
      max_tokens: maxTokens,
      messages,
    }),
    signal,
  });

  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!response.ok) {
    throw new OpenRouterError('OpenRouter request failed', {
      status: response.status,
      body: json || text,
    });
  }

  return json;
};
