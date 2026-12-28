import { getStore } from '@netlify/blobs';

const DASHBOARD_PIN = '2152';
const STORE_NAME = 'stephy-invitations';

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default async (req) => {
  const method = req.method.toUpperCase();

  try {
    const store = getStore(STORE_NAME);

    // POST : enregistre une nouvelle réponse (appelé depuis la page d'invitation)
    if (method === 'POST') {
      const body = await req.json();
      const now = Date.now();
      const id = `${now}-${Math.random().toString(36).slice(2, 8)}`;

      const entry = {
        id,
        invite: String(body.invite || 'Stephy K. Blaise').slice(0, 120),
        note: String(body.note || '').slice(0, 1000),
        choices: Array.isArray(body.choices) ? body.choices : [],
        choicesText: String(body.choicesText || '').slice(0, 4000),
        createdAt: String(body.createdAt || new Date(now).toISOString()),
        createdAtMs: now,
      };

      await store.setJSON(id, entry);
      return jsonResponse({ ok: true, id }, 201);
    }

    // GET & DELETE : protégés par le code PIN
    const pin = req.headers.get('x-dashboard-pin') || '';
    if (pin !== DASHBOARD_PIN) {
      return jsonResponse({ ok: false, error: 'Code PIN incorrect' }, 401);
    }

    if (method === 'GET') {
      const { blobs } = await store.list();
      const entries = await Promise.all(
        blobs.map(async (b) => {
          try {
            return await store.get(b.key, { type: 'json' });
          } catch {
            return null;
          }
        })
      );

      const valid = entries
        .filter(Boolean)
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

      return jsonResponse({ ok: true, submissions: valid }, 200);
    }

    if (method === 'DELETE') {
      const url = new URL(req.url);
      const id = url.searchParams.get('id');
      if (!id) {
        return jsonResponse({ ok: false, error: 'ID manquant' }, 400);
      }
      await store.delete(id);
      return jsonResponse({ ok: true, deleted: id }, 200);
    }

    return jsonResponse({ ok: false, error: 'Méthode non autorisée' }, 405);
  } catch (err) {
    console.error('Submissions function error:', err);
    return jsonResponse({ ok: false, error: 'Erreur serveur' }, 500);
  }
};
