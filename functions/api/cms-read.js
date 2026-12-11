// Cloudflare Pages Function — reads tours.json from GitHub for the CMS (GET /api/cms-read)
import { TOURS_API_URL, json, githubHeaders, base64ToUtf8 } from './_github.js';

export async function onRequest({ request, env }) {
  const password = request.headers.get('x-cms-password');
  if (!password || password !== env.CMS_PASSWORD) {
    return json({ error: 'Unauthorized' }, 401);
  }

  const token = env.GITHUB_TOKEN;
  if (!token) {
    return json({ error: 'Server misconfigured: missing GITHUB_TOKEN' }, 500);
  }

  try {
    const r = await fetch(TOURS_API_URL, { headers: githubHeaders(token) });

    if (!r.ok) {
      const err = await r.json();
      return json({ error: err.message }, r.status);
    }

    const data = await r.json();
    const content = JSON.parse(base64ToUtf8(data.content));
    return json({ content, sha: data.sha });
  } catch (err) {
    return json({ error: err.message }, 500);
  }
}
