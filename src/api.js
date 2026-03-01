export async function callModel(prompt, options = {}) {
  // Safe key lookup (env or runtime global)
  const KEY = (typeof process !== 'undefined' && process.env && process.env.REACT_APP_OPENAI_KEY)
    ? process.env.REACT_APP_OPENAI_KEY
    : (typeof window !== 'undefined' && (window.OPENAI_API_KEY || window.__OPENAI_KEY__));

  if (!KEY) throw new Error('No API key configured (set REACT_APP_OPENAI_KEY)');

  const body = {
    model: options.model || 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: options.max_tokens || 800,
    temperature: typeof options.temperature === 'number' ? options.temperature : 0.0,
  };

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${KEY}` },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Model call failed ${res.status}: ${txt}`);
  }

  const j = await res.json();
  const content = j.choices?.[0]?.message?.content ?? '';
  let parsed = null;
  try { parsed = JSON.parse(content.replace(/```json|```/gi, '').trim()); } catch {}
  return { text: content, json: parsed };
}
