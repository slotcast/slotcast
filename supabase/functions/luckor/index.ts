// Mejl om luckor och val (beslut 10). Två uppgifter:
// 1. action "send" (dagligen från pg_cron, kräver x-cron-secret). Skickar via Resend (RESEND_API_KEY, valfritt RESEND_FROM):
//    a) månadsfrågan "Har ni luft de närmaste 4–12 veckorna?" till varje fabrik som inte fått den på 30 dagar
//       och inte själv svarat i inkorgen de senaste 25 dagarna,
//    b) nya luckor till köpare som bevakar regionen (utan fabrikens namn, utan pris),
//    c) besked till fabriker som svarat på en rad där köparen valt en annan fabrik.
//    Utan nyckel skickas inget och inget markeras; allt skickas när nyckeln finns.
// 2. action "air" (från sajtens sida #luft, utan inloggning): { t: token, a: 'ja' | 'lite' | 'nej' } sparar svaret.
//    Mejlets knappar leder till sajten där fabriken bekräftar med ett klick, så att länkskannrar inte svarar.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const fmt = (n: number) => Math.round(n).toLocaleString('sv-SE');
const U = (u: string) => u === 'lm' ? 'lm' : u === 'st' ? 'st' : 'm²';
const wl = (w: number) => w ? `v${w % 100} ${Math.floor(w / 100)}` : '–';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AIR = ['ja', 'lite', 'nej'];
const DAY = 864e5;
const wrap = (hi: string, body: string) => `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1d2939;line-height:1.5">
<p>Hej${hi ? ' ' + esc(hi.split(' ')[0]) : ''},</p>${body}<p>Hälsningar<br>Slotcast</p></div>`;
const btn = (href: string, txt: string, bg: string) => `<a href="${href}" style="display:inline-block;padding:10px 22px;margin-right:8px;border-radius:6px;background:${bg};color:#fff;text-decoration:none;font-weight:bold">${txt}</a>`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  let body: any;
  try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  if (body?.action === 'air') {
    const t = String(body.t || ''), a = String(body.a || '');
    if (!UUID.test(t) || !AIR.includes(a)) return json({ error: 'bad_input' }, 400);
    const { data: o } = await db.from('organizations').select('id,status').eq('air_token', t).maybeSingle();
    if (!o || o.status === 'avstangd') return json({ ok: false, reason: 'not_found' }, 404);
    const { error } = await db.from('organizations').update({ air: a, air_at: new Date().toISOString() }).eq('id', o.id);
    if (error) return json({ ok: false, reason: 'save_failed' }, 500);
    return json({ ok: true, saved: a });
  }

  if (body?.action === 'send') {
    const { data: ok } = await db.rpc('luckor_cron_ok', { s: req.headers.get('x-cron-secret') || '' });
    if (!ok) return json({ error: 'forbidden' }, 403);
    const key = Deno.env.get('RESEND_API_KEY');
    if (!key) return json({ sent: 0, reason: 'no_key' }, 503);
    const { data: S } = await db.from('app_settings').select('key,value');
    const set = Object.fromEntries((S || []).map((x: any) => [x.key, x.value]));
    const site = (set.site_url || 'https://slotcast-topaz.vercel.app').replace(/\/$/, '');
    const from = Deno.env.get('RESEND_FROM') || 'Slotcast <hej@send.bjornstjerna.se>';
    const send = async (to: string, subject: string, html: string) => {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, html }) });
      return r.ok;
    };
    const mailOf = async (orgId: string) => {
      const [{ data: o }, { data: P }] = await Promise.all([
        db.from('organizations').select('name,contact_name,email').eq('id', orgId).single(),
        db.from('profiles').select('email').eq('org_id', orgId),
      ]);
      return { to: o?.email || P?.[0]?.email || '', hi: o?.contact_name || '', name: o?.name || '' };
    };
    const out = { air: 0, gaps: 0, lost: 0 };

    // a) Månadsfrågan
    const now = Date.now();
    const { data: F } = await db.from('organizations').select('id,air_token,air_at,air_asked_at')
      .in('role', ['fabrik', 'bada']).neq('status', 'avstangd').limit(200);
    for (const f of (F || []) as any[]) {
      if (f.air_asked_at && now - Date.parse(f.air_asked_at) < 30 * DAY) continue;
      if (f.air_at && now - Date.parse(f.air_at) < 25 * DAY) continue;
      const m = await mailOf(f.id);
      if (!m.to) continue;
      const link = (a: string) => `${site}/#luft?t=${f.air_token}&a=${a}`;
      const html = wrap(m.hi, `<p>Har ni luft i produktionen de närmaste 4–12 veckorna?</p>
<p>${btn(link('ja'), 'Ja', '#E06A2C')}${btn(link('lite'), 'Lite', '#5B6B78')}${btn(link('nej'), 'Nej', '#25313B')}</p>
<p>Svaret gäller i en månad. Svarar ni ja märks era svar på förfrågningar <b>Bekräftad lucka</b>, och brådskande förfrågningar når er även upp till 500 km bort. Har ni en lucka i bestämda veckor kan ni anmäla den under Förfrågningar.</p>`);
      if (!(await send(m.to, 'Har ni luft de närmaste 4–12 veckorna?', html))) continue;
      await db.from('organizations').update({ air_asked_at: new Date().toISOString() }).eq('id', f.id);
      out.air++;
    }

    // b) Nya luckor till köpare som bevakar regionen
    const { data: G } = await db.rpc('gap_watch_due');
    const byGap = new Map<string, any[]>();
    for (const g of (G || []) as any[]) { if (!byGap.has(g.gap_id)) byGap.set(g.gap_id, []); if (g.watcher) byGap.get(g.gap_id)!.push(g); }
    for (const [gid, rows] of byGap) {
      for (const g of rows) {
        const m = await mailOf(g.watcher);
        if (!m.to) continue;
        const html = wrap(m.hi, `<p>En fabrik i ${esc(g.region)} har anmält en lucka i produktionen: ${wl(g.week_from)}–${wl(g.week_to)}${g.m2 ? `, cirka ${fmt(g.m2)} m²` : ''}${g.has_price ? ', med luckpris' : ''}.</p>
<p>Skicka en förfrågan och kryssa i Brådskande, så når den även fabriker med lucka i era veckor upp till 500 km bort.</p>
<p>${btn(site + '/#ny', 'Ny förfrågan', '#E06A2C')}</p>
<p style="font-size:13px;color:#5B6B78">Ni får det här mejlet för att ni bevakar luckor i ${esc(g.region)}. Ändra under Lediga luckor.</p>`);
        if (await send(m.to, `Ny lucka i ${g.region}: ${wl(g.week_from)}–${wl(g.week_to)}`, html)) out.gaps++;
      }
      await db.from('gaps').update({ notified_at: new Date().toISOString() }).eq('id', gid);
    }

    // c) Fabriker som inte blev valda
    const { data: L } = await db.rpc('lost_due');
    for (const l of (L || []) as any[]) {
      const m = await mailOf(l.factory);
      if (m.to) {
        const what = `${esc(l.product)}${l.spec ? ' (' + esc(l.spec) + ')' : ''}, ${fmt(+l.qty)} ${U(l.unit)} till ${esc(l.city)}`;
        const html = wrap(m.hi, `<p>Köparen har valt en annan fabrik för ${what}. Tack för ert svar.</p>
<p>Fler förfrågningar finns under Förfrågningar.</p><p>${btn(site + '/#inkorg', 'Till Slotcast', '#25313B')}</p>`);
        if (!(await send(m.to, `Köparen valde en annan fabrik: ${l.product} till ${l.city}`, html))) continue;
        out.lost++;
      }
      await db.from('answers').update({ lost_notified_at: new Date().toISOString() }).eq('id', l.answer_id);
    }
    return json({ sent: out });
  }
  return json({ error: 'unknown_action' }, 400);
});
