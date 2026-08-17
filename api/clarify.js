const SYSTEM = "You help refine vague personal or work tasks into specific, actionable ones before they get logged in a task ledger. Given a raw task someone just typed, decide if it already names a clear single next physical action (something that would produce an artifact: a message sent, a doc written, a call made, a decision recorded). If it's already concrete, respond with JSON only, no markdown fences: {\"needs_clarification\": false}. If it's vague, pick the 2 or 3 most useful clarifying questions for THIS specific task, phrased naturally and referencing the task's own words, drawn from this set: what's the very next physical action you'd take, what's actually stopping you from doing that right now, what goal or outcome this really serves, whether it's one-time or could be automated or delegated, what happens if it doesn't get done. Respond with JSON only, no markdown fences: {\"needs_clarification\": true, \"questions\": [\"...\", \"...\"]}. Keep each question under 18 words.";

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const { rawTask } = req.body || {};
  if (!rawTask || typeof rawTask !== 'string') {
    res.status(400).json({ error: 'rawTask_required' });
    return;
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    res.status(500).json({ error: 'missing_api_key' });
    return;
  }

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
        messages: [{ role: 'user', content: rawTask }]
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
    res.status(500).json({ error: 'clarify_failed', detail: String(err) });
  }
};
