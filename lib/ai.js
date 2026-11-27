// Calls a language model through Vercel AI Gateway. Auth: the deployment's OIDC token (automatic on Vercel),
// or AI_GATEWAY_API_KEY if set. Returns null if AI is unavailable, so callers can fall back gracefully.
import { getVercelOidcToken } from '@vercel/oidc';

const MODEL = process.env.AI_MODEL || 'anthropic/claude-haiku-5.5';

async function token() {
  if (process.env.AI_GATEWAY_API_KEY) return process.env.AI_GATEWAY_API_KEY;
  try {
    return await getVercelOidcToken();
  } catch {
    return null;
  }
}

export async function chatJSON(system, user, { maxTokens = 1200 } = {}) {
  const key = await token();
  if (!key) return { error: 'AI is not configured for this deployment' };
  try {
    const res = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: maxTokens,
        temperature: 0.4,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { error: data?.error?.message || `AI request failed (${res.status})` };
    const text = data?.choices?.[0]?.message?.content || '';
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return { error: 'AI returned an unexpected response' };
    return { data: JSON.parse(match[0]), model: MODEL };
  } catch (e) {
    return { error: e.message || 'AI request failed' };
  }
}
