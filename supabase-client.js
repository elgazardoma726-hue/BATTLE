(() => {
  const config = window.BATTLE_SUPABASE_CONFIG || {};
  const baseUrl = String(config.url || '').replace(/\/+$/, '');
  const key = String(config.publishableKey || '');
  const configured = Boolean(baseUrl && key);

  async function request(path, options = {}) {
    if (!configured) throw new Error('Add the Supabase Project URL and publishable key to backend-config.js first.');
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        apikey: key,
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Supabase request failed (${response.status}): ${detail.slice(0, 240)}`);
    }
    if (response.status === 204) return null;
    return response.json();
  }

  async function getGames() {
    if (!configured) return null;
    const rows = await request('/rest/v1/games?select=id,name,genre,description,developer,release,cover,platforms,base_usd,price_usd,price_egp,price_source&order=catalog_order.asc');
    return rows.map(row => ({
      id: row.id,
      name: row.name,
      genre: row.genre,
      description: row.description,
      developer: row.developer,
      release: row.release,
      cover: row.cover,
      platforms: row.platforms || [],
      baseUsd: row.base_usd,
      priceUsd: row.price_usd,
      priceEgp: row.price_egp,
      priceSource: row.price_source
    }));
  }

  window.BATTLE_DATABASE = { configured, getGames };
})();
