// Cloudflare Pages Function — saves tours.json to GitHub for the CMS (POST /api/cms-save)
import { TOURS_API_URL, json, githubHeaders, utf8ToBase64 } from './_github.js';

export async function onRequest({ request, env }) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: { Allow: 'POST', 'Cache-Control': 'no-store' } });
  }

  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const password = request.headers.get('x-cms-password');
  if (!password || password !== env.CMS_PASSWORD) {
    return json({ error: 'Unauthorized' }, 401);
  }

  const token = env.GITHUB_TOKEN;
  if (!token) {
    return json({ error: 'Server misconfigured: missing GITHUB_TOKEN' }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch (_) {
    body = {};
  }
  const { content, sha } = body || {};
  if (!content || !sha) {
    return json({ error: 'Missing content or sha' }, 400);
  }

  try {
    const encoded = utf8ToBase64(JSON.stringify(content, null, 2));

    const r = await fetch(TOURS_API_URL, {
      method: 'PUT',
      headers: githubHeaders(token, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        message: 'Update tour content via CMS',
        content: encoded,
        sha,
        branch: 'main'
      })
    });

    const result = await r.json();

    // Successful save — GitHub returns the new commit
    if (r.ok && result.commit) {
      return json({ success: true, sha: result.content?.sha || sha });
    }

    // SHA conflict — the file was updated since the admin last loaded it
    if (r.status === 409) {
      try {
        const latest = await fetch(TOURS_API_URL, { headers: githubHeaders(token) });
        const latestData = await latest.json();
        return json({
          error: 'conflict',
          message: 'The tour data was updated elsewhere. Retrying automatically…',
          latestSha: latestData.sha
        }, 409);
      } catch (_) {
        return json({
          error: 'conflict',
          message: 'The tour data was updated elsewhere. Please reload and try again.'
        }, 409);
      }
    }

    // Any other GitHub API error
    return json({ error: result.message || 'GitHub API error', status: r.status }, r.status || 500);
  } catch (err) {
    return json({ error: err.message }, 500);
  }
}
