// Conecta tu cuenta de WHOOP una sola vez y guarda las credenciales como
// secrets del repo, que es donde las lee el deploy diario.
//
// Antes: crea una app en https://developer-dashboard.whoop.com con la
// redirect URL http://localhost:8787/callback y pon en .env:
//   WHOOP_CLIENT_ID=...
//   WHOOP_CLIENT_SECRET=...
//
// Uso: npm run whoop:auth

import { execFile, execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

const PORT = 8787;
const REDIRECT = `http://localhost:${PORT}/callback`;
const SCOPES = 'offline read:recovery read:cycles read:sleep read:workout';
const { WHOOP_CLIENT_ID, WHOOP_CLIENT_SECRET } = process.env;

if (!WHOOP_CLIENT_ID || !WHOOP_CLIENT_SECRET) {
  console.error('Faltan WHOOP_CLIENT_ID y WHOOP_CLIENT_SECRET en .env');
  process.exit(1);
}

const state = randomBytes(4).toString('hex'); // WHOOP pide 8 caracteres
const authUrl =
  'https://api.prod.whoop.com/oauth/oauth2/auth?' +
  new URLSearchParams({
    response_type: 'code',
    client_id: WHOOP_CLIENT_ID,
    redirect_uri: REDIRECT,
    scope: SCOPES,
    state,
  });

function setSecret(name, value) {
  execFileSync('gh', ['secret', 'set', name], { input: value, stdio: ['pipe', 'ignore', 'inherit'] });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT);
  if (url.pathname !== '/callback') return res.writeHead(404).end();

  const done = (code, msg) => {
    res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8' }).end(msg);
    server.close();
  };

  if (url.searchParams.get('state') !== state || !url.searchParams.get('code')) {
    console.error('WHOOP no autorizó:', url.searchParams.get('error_description') ?? 'respuesta inválida');
    process.exitCode = 1;
    return done(400, 'No se pudo autorizar. Revisa la terminal.');
  }

  try {
    const r = await fetch('https://api.prod.whoop.com/oauth/oauth2/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: url.searchParams.get('code'),
        client_id: WHOOP_CLIENT_ID,
        client_secret: WHOOP_CLIENT_SECRET,
        redirect_uri: REDIRECT,
      }),
    });
    const d = await r.json();
    if (!r.ok || !d.refresh_token) throw new Error(`WHOOP respondió ${r.status}: ${JSON.stringify(d)}`);

    setSecret('WHOOP_CLIENT_ID', WHOOP_CLIENT_ID);
    setSecret('WHOOP_CLIENT_SECRET', WHOOP_CLIENT_SECRET);
    setSecret('WHOOP_REFRESH_TOKEN', d.refresh_token);
    console.log('Listo: WHOOP conectado y los 3 secrets guardados en el repo.');
    done(200, 'WHOOP conectado. Ya puedes cerrar esta pestaña.');
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
    done(500, 'Algo falló. Revisa la terminal.');
  }
});

server.listen(PORT, () => {
  console.log(`Abre este enlace para autorizar:\n\n${authUrl}\n`);
  execFile('open', [authUrl], () => {});
});
