const fs = require('node:fs');
const vm = require('node:vm');

const context = { window: {} };
vm.runInNewContext(fs.readFileSync('games-50.js', 'utf8'), context, { timeout: 1000 });
const games = context.window.BATTLE_GAMES;
if (!Array.isArray(games) || games.length !== 200) throw new Error('Expected the 200-game BATTLE catalog.');

const sqlText = value => value == null ? 'null' : `'${String(value).replaceAll("'", "''")}'`;
const sqlNumber = value => Number.isFinite(Number(value)) ? String(Number(value)) : 'null';
const sqlArray = values => `array[${(values || []).map(sqlText).join(', ')}]::text[]`;
const rows = games.map((game, index) => `(${[
  sqlText(game.id), String(index + 1), sqlText(game.name), sqlText(game.genre),
  sqlText(game.description || ''), sqlText(game.developer), sqlText(game.release),
  sqlText(game.cover), sqlArray(game.platforms), sqlNumber(game.baseUsd),
  sqlNumber(game.priceUsd), sqlNumber(game.priceEgp), sqlText(game.priceSource)
].join(', ')})`);
const columns = 'id, catalog_order, name, genre, description, developer, release, cover, platforms, base_usd, price_usd, price_egp, price_source';
const updates = columns.split(', ').slice(1).map(column => `${column} = excluded.${column}`).join(',\n  ');
const output = `-- Generated from games-50.js. Safe to run again; rows are upserted by id.\ninsert into public.games (${columns}) values\n${rows.join(',\n')}\non conflict (id) do update set\n  ${updates};\n`;
fs.writeFileSync('supabase/seed.sql', output, 'utf8');
process.stdout.write(`Created ${games.length} game rows in supabase/seed.sql\n`);
