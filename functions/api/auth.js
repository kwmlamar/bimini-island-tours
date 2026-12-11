// Cloudflare Pages Function — starts GitHub OAuth flow for CMS login (GET /api/auth)
export function onRequest({ request, env }) {
    const url = new URL(request.url);
    const baseUrl = url.origin;

    const params = new URLSearchParams({
        client_id:    env.GITHUB_CLIENT_ID,
        scope:        'repo,user',
        redirect_uri: `${baseUrl}/api/callback`,
        state:        Math.random().toString(36).slice(2)
    });

    return Response.redirect(`https://github.com/login/oauth/authorize?${params}`, 302);
}
