// Cloudflare Pages Function — handles GitHub OAuth callback for CMS login (GET /api/callback)
export async function onRequest({ request, env }) {
    const code = new URL(request.url).searchParams.get('code');

    if (!code) {
        return new Response('Missing OAuth code.', { status: 400 });
    }

    try {
        const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
            method:  'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'User-Agent': 'bimini-cms'
            },
            body: JSON.stringify({
                client_id:     env.GITHUB_CLIENT_ID,
                client_secret: env.GITHUB_CLIENT_SECRET,
                code
            })
        });

        const { access_token, error } = await tokenRes.json();

        if (error || !access_token) {
            return new Response(`GitHub OAuth error: ${error || 'No token returned'}`, { status: 400 });
        }

        // Pass the token back to the CMS window via postMessage
        const payload = JSON.stringify({ token: access_token, provider: 'github' });
        const html = `<!DOCTYPE html>
<html><head><title>Signing in…</title></head>
<body>
<script>
(function () {
    var payload = ${JSON.stringify(payload)};
    function receive(e) {
        window.opener.postMessage('authorization:github:success:' + payload, e.origin);
    }
    window.addEventListener('message', receive, false);
    window.opener.postMessage('authorizing:github', '*');
})();
<\/script>
<p style="font-family:sans-serif;text-align:center;margin-top:4rem;">Signing in, please wait…</p>
</body></html>`;

        return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    } catch (err) {
        return new Response('Authentication failed: ' + err.message, { status: 500 });
    }
}
