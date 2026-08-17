const SYSTEM = "You turn a raw task plus answers to clarifying questions into a constrained, specific task record for a task ledger. Respond with JSON only, no markdown fences: {\"title\": a short specific actionable title in imperative form, under 12 words, \"scope\": the minimum next physical action stated concretely in under 16 words, \"goal\": one short phrase for what this serves or empty string if not answered, \"blocker\": one short phrase for what's stopping it or empty string if not answered}.";

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const { rawTask, qa } = req.body || {};
  if (!rawTask || typeof rawTask !== 'string' || !Array.isArray(qa)) {
    res.status(400).json({ error: 'invalid_body' });
    return;
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    res.status(500).json({ error: 'missing_api_key' });
    return;
  }

  const qaText = qa
    .map((item, i) => (i + 1) + '. ' + item.question + '\nAnswer: ' + (item.answer && item.answer.trim() ? item.answer : '(skipped)'))
    .join('\n\n');
  const userMessage = 'Raw task: ' + rawTask + '\n\n' + qaText;

  try {
    const apiRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5',
        max_tokens: 500,
        system: SYSTEM,
        messages: [{ role: 'user', content: userMessage }]
      })
    });

    if (!apiRes.ok) {
      const errText = await apiRes.text();
      res.status(502).json({ error: 'anthropic_api_error', detail: errText });
      return;
    }

    const data = await apiRes.json();
    const textBlock = (data.content || []).find((b) => b.type === 'text');
    const raw = textBlock ? textBlock.text : '{}';
    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    res.status(200).json(parsed);
  } catch (err) {
    res.status(500).json({ error: 'synthesize_failed', detail: String(err) });
  }
};
