# ✅ Deployable Minimal Project (works on Vercel)

This is a **self‑contained** Next.js (App Router) app that uses only stub data (no DB/Redis/APIs needed) and includes the **fixed SSE route**. Copy these files into a repo and deploy.

---

## 📁 File Tree
```
.
├── app
│   ├── api
│   │   ├── generate
│   │   │   └── route.ts
│   │   ├── news
│   │   │   └── route.ts
│   │   └── tick
│   │       └── route.ts
│   ├── dashboard
│   │   └── parlay-builder
│   │       ├── page.tsx
│   │       └── stream
│   │           └── route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components
│   ├── LegCard.tsx
│   ├── LegControls.tsx
│   ├── MiniStats.tsx
│   └── TeamPicker.tsx
├── lib
│   ├── data
│   │   ├── cache.ts
│   │   ├── index.ts
│   │   ├── map.ts
│   │   └── providers
│   │       ├── injuries.ts
│   │       ├── odds.ts
│   │       ├── players.ts
│   │       ├── teams.ts
│   │       └── weather.ts
│   ├── scoring
│   │   ├── correlation.ts
│   │   ├── engine.ts
│   │   ├── features.ts
│   │   └── weights.ts
│   └── types.ts
├── next.config.mjs
├── package.json
├── postcss.config.mjs
├── tailwind.config.mjs
└── tsconfig.json
```

---

## package.json
```json
{
  "name": "picks-for-you-minimal",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "next": "14.2.5",
    "react": "18.3.1",
    "react-dom": "18.3.1"
  },
  "devDependencies": {
    "autoprefixer": "10.4.20",
    "postcss": "8.4.47",
    "tailwindcss": "3.4.10",
    "typescript": "5.5.4"
  }
}
```

## next.config.mjs
```js
/** @type {import('next').NextConfig} */
const nextConfig = { };
export default nextConfig;
```

## tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2021",
    "lib": ["dom", "dom.iterable", "es2021"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
  "exclude": ["node_modules"]
}
```

## postcss.config.mjs
```js
export default {
  plugins: { tailwindcss: {}, autoprefixer: {} },
};
```

## tailwind.config.mjs
```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
```

## app/globals.css
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root { color-scheme: dark; }
body { @apply bg-neutral-950 text-neutral-100 antialiased; }
```

## app/layout.tsx
```tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

## app/page.tsx (homepage)
```tsx
import Link from 'next/link';
export default function Home() {
  return (
    <main className="max-w-4xl mx-auto p-6">
      <h1 className="text-4xl font-bold">Picks For You</h1>
      <p className="text-neutral-300 mt-3">Simple UI, hard AI. Correlated NFL parlays.</p>
      <Link href="/dashboard/parlay-builder" className="inline-block mt-6 rounded-2xl bg-neutral-100 text-neutral-900 px-4 py-2 font-medium">Try the Builder</Link>
    </main>
  );
}
```

## app/dashboard/parlay-builder/page.tsx
```tsx
'use client';
import { useEffect, useState } from 'react';
import TeamPicker from '@/components/TeamPicker';
import LegControls from '@/components/LegControls';
import LegCard from '@/components/LegCard';
import MiniStats from '@/components/MiniStats';

export default function ParlayBuilderPage() {
  const [team, setTeam] = useState('DET');
  const [legs, setLegs] = useState(3);
  const [parlay, setParlay] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const res = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ teamId: team, legs }) });
      const data = await res.json();
      setParlay(data.legs ?? []);
    })();
  }, [team, legs]);

  // Start SSE for live news (non-blocking UI)
  useEffect(() => { const sse = new EventSource('/dashboard/parlay-builder/stream'); return () => sse.close(); }, []);

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Parlay Builder</h1>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <TeamPicker value={team} onChange={setTeam} />
        <LegControls value={legs} onChange={setLegs} />
        <MiniStats teamId={team} />
      </div>
      <section className="space-y-3">
        {parlay.map((leg, i) => (<LegCard key={i} leg={leg} />))}
      </section>
      <footer className="text-xs text-neutral-500">For analysis/entertainment only. Not betting advice.</footer>
    </div>
  );
}
```

## app/dashboard/parlay-builder/stream/route.ts (SSE — **fixed**)
```ts
import { NextRequest } from 'next/server';
import { getRollingNews } from '@/lib/data';

export const runtime = 'edge';

export async function GET(_req: NextRequest) {
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      async start(controller) {
        controller.enqueue(encoder.encode(`event: ping\ndata: start\n\n`));
        const it = getRollingNews();
        for await (const item of it) {
          controller.enqueue(encoder.encode(`event: news\ndata: ${JSON.stringify(item)}\n\n`));
        }
      },
    }),
    { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' } }
  );
}
```

## app/api/generate/route.ts
```ts
import { NextRequest, NextResponse } from 'next/server';
import { generateParlay } from '@/lib/scoring/engine';

export async function POST(req: NextRequest) {
  const { teamId, legs } = await req.json();
  const out = await generateParlay(teamId ?? 'DET', Math.max(2, Math.min(8, Number(legs ?? 3))));
  return NextResponse.json({ legs: out.legs, correlationScore: out.correlationScore });
}
```

## app/api/news/route.ts
```ts
import { NextResponse } from 'next/server';
import { fetchInjuryNews } from '@/lib/data';
export const revalidate = 0;
export async function GET() { return NextResponse.json({ news: await fetchInjuryNews() }); }
```

## app/api/tick/route.ts
```ts
import { NextResponse } from 'next/server';
import { refreshAll } from '@/lib/data';
export async function POST() { await refreshAll(); return NextResponse.json({ ok: true }); }
```

---

## components/TeamPicker.tsx
```tsx
'use client';
const TEAMS = [
  { id: 'DET', name: 'Detroit Lions' },
  { id: 'GB', name: 'Green Bay Packers' },
  { id: 'KC', name: 'Kansas City Chiefs' },
  { id: 'BUF', name: 'Buffalo Bills' },
  { id: 'PHI', name: 'Philadelphia Eagles' },
  { id: 'DAL', name: 'Dallas Cowboys' },
  { id: 'SF', name: 'San Francisco 49ers' },
  { id: 'MIA', name: 'Miami Dolphins' }
];
export default function TeamPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="p-4 rounded-2xl bg-neutral-900">
      <div className="text-sm text-neutral-400">Team</div>
      <select className="mt-1 w-full bg-neutral-800 rounded-xl p-3" value={value} onChange={e => onChange(e.target.value)}>
        {TEAMS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
    </div>
  );
}
```

## components/LegControls.tsx
```tsx
'use client';
export default function LegControls({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="p-4 rounded-2xl bg-neutral-900">
      <div className="text-sm text-neutral-400">Legs</div>
      <div className="mt-1 flex items-center gap-3">
        <input type="range" min={2} max={8} value={value} onChange={e => onChange(parseInt(e.target.value))} className="w-full" />
        <span className="text-lg font-semibold w-8 text-center">{value}</span>
      </div>
    </div>
  );
}
```

## components/LegCard.tsx
```tsx
'use client';
export default function LegCard({ leg }: { leg: any }) {
  return (
    <div className="rounded-2xl bg-neutral-900 p-4 border border-neutral-800">
      <div className="text-base md:text-lg font-semibold">{leg.title}</div>
      <div className="text-sm text-neutral-400 mt-1">{leg.rationale}</div>
    </div>
  );
}
```

## components/MiniStats.tsx
```tsx
'use client';
export default function MiniStats({ teamId }: { teamId: string }) {
  return (
    <div className="p-4 rounded-2xl bg-neutral-900">
      <div className="text-sm text-neutral-400">Matchup Snapshot</div>
      <div className="mt-2 text-sm leading-6">
        <div>Team: <b>{teamId}</b></div>
        <div>Latest headline: Limited practice (stub)</div>
      </div>
    </div>
  );
}
```

---

## lib/types.ts
```ts
export type TeamId = 'DET' | 'GB' | 'KC' | 'BUF' | 'PHI' | 'DAL' | 'SF' | 'MIA';
export type WX = 'indoor' | 'clear' | 'windy' | 'rain' | 'snow';
export type LegType = 'player' | 'team' | 'total';
export type StatType = 'passYds' | 'rushYds' | 'recYds' | 'receptions' | 'rushAtt' | 'passTD' | 'rushTD' | 'recTD';
export interface Team { id: TeamId; name: string; city: string; oppNext: TeamId; spread: number; total: number; paceRank: number; offEPA: number; defEPA: number; redZoneTD: number; passRate: number; rushRate: number; home: boolean; restDays: number; weather: WX; }
export interface Player { id: string; team: TeamId; name: string; pos: 'QB'|'RB'|'WR'|'TE'; usage: number; vsPosRank: number; baseLine: Partial<Record<StatType, number>>; }
export interface Injury { playerId: string; status: 'out'|'doubtful'|'questionable'|'probable'|'healthy'; impact: number; }
export interface Leg { kind: LegType; title: string; rationale: string; }
```

## lib/scoring/weights.ts
```ts
export const WEIGHTS = { injury: 0.5, env: 0.6, vsPos: 0.7, epaTeam: 1.0, correlation: 0.8, pace: 0.5 } as const;
```

## lib/scoring/features.ts
```ts
import { Player, StatType, Team } from '@/lib/types';
import { getInjuryByPlayer, getWeatherAdj, getVsPosAdj, getTeamNumbers } from '@/lib/data';
import { WEIGHTS } from './weights';

export function projectStat(player: Player, stat: StatType) {
  const inj = getInjuryByPlayer(player.id);
  const t = getTeamNumbers(player.team);
  const env = getWeatherAdj(t, stat);
  const vspos = getVsPosAdj(player);
  const base = player.baseLine[stat] ?? 0;
  const adj = WEIGHTS.injury * (inj?.impact ?? 0) + WEIGHTS.env * env + WEIGHTS.vsPos * vspos;
  return Math.max(0, Math.round(base * (1 + adj)));
}

export function spreadEdge(team: Team) {
  const opp = getTeamNumbers(team.oppNext);
  const edge = (team.offEPA - opp.defEPA) - (opp.offEPA - team.defEPA) + (team.home ? 0.5 : -0.25) + (team.restDays - 6) * 0.1;
  return edge;
}
```

## lib/scoring/correlation.ts
```ts
import { Leg } from '@/lib/types';
export function scoreParlayCorrelation(legs: Leg[]) {
  let s = 0; for (const l of legs) { if (l.kind==='total' && l.title.includes('OVER')) s += 0.5; if (l.kind==='player' && /OVER/.test(l.title)) s += 0.2; }
  return s;
}
```

## lib/scoring/engine.ts
```ts
import { Leg, Player, StatType } from '@/lib/types';
import { getPlayersByTeam, getTeamNumbers, getVsPosAdj } from '@/lib/data';
import { projectStat, spreadEdge } from './features';
import { scoreParlayCorrelation } from './correlation';

export async function generateParlay(teamId: string, legs: number) {
  const team = getTeamNumbers(teamId as any);
  const pool = getPlayersByTeam(teamId as any);

  const out: Leg[] = [];
  const edge = spreadEdge(team);
  out.push({ kind: 'team', title: `${team.city} ${team.name} ${edge >= 0 ? 'to cover' : 'opp to cover'} ${team.spread}`, rationale: `EPA/home/rest edge ${(50 + edge * 50).toFixed(0)}%` });
  const totSide = team.weather === 'windy' ? 'UNDER' : 'OVER';
  out.push({ kind: 'total', title: `${totSide} ${team.total.toFixed(1)}`, rationale: `Pace/weather/efficiency.` });

  const stats: StatType[] = ['recYds','receptions','rushYds','passYds','rushAtt','passTD','rushTD','recTD'];
  for (const p of pool.sort((a: Player,b: Player)=>b.usage-a.usage)) {
    if (out.length >= legs) break;
    let best: { stat: StatType; val: number; delta: number } | null = null;
    for (const s of stats) {
      const val = projectStat(p, s);
      const base = p.baseLine[s] ?? 0;
      const delta = val - base;
      if (!best || delta > best.delta) best = { stat: s, val, delta };
    }
    if (!best) continue;
    const dir = best.delta >= 0 ? 'OVER' : 'UNDER';
    out.push({ kind: 'player', title: `${p.name} ${dir} ${best.val} ${best.stat}`, rationale: `Usage ${(p.usage*100).toFixed(0)}%, vs-pos ${getVsPosAdj(p).toFixed(2)}.`});
  }

  return { legs: out, correlationScore: scoreParlayCorrelation(out) };
}
```

---

## lib/data/index.ts
```ts
export * from './providers/odds';
export * from './providers/injuries';
export * from './providers/teams';
export * from './providers/players';
export * from './providers/weather';
export * from './cache';
export * from './map';
```

## lib/data/cache.ts (no-op cache so no Redis needed)
```ts
export async function cacheGet<T>(_k: string): Promise<T | null> { return null; }
export async function cacheSet<T>(_k: string, _v: T, _ttlSec = 60) { return; }
```

## lib/data/map.ts
```ts
import { Team, TeamId, Player, StatType } from '@/lib/types';
import { getTeams, getPlayers, getInjuries } from './index';

export function getTeamNumbers(id: TeamId): Team { const t = getTeams().find(t => t.id === id); if (!t) throw new Error('team not found'); return t; }
export function getPlayersByTeam(id: TeamId): Player[] { return getPlayers().filter(p => p.team === id); }
export function getInjuryByPlayer(pid: string) { return getInjuries().find(i => i.playerId === pid); }
export function getWeatherAdj(team: Team, stat: StatType) { const wx = team.weather; let adj = 0; if (wx === 'windy' && /(pass|rec)/.test(String(stat))) adj -= 0.08; if (wx==='rain'||wx==='snow') adj -= 0.05; if (wx==='indoor') adj += 0.05; if (team.home) adj += 0.03; return adj; }
export function getVsPosAdj(p: Player) { return (16 - p.vsPosRank) / 80; }

export async function* getRollingNews() {
  let i = 0; const arr = [
    { player: 'A. St. Brown', headline: 'Limited at practice, trending up', when: 'now' },
    { player: 'T. Kelce', headline: 'Full participant', when: '2m' },
    { player: 'J. Love', headline: 'Questionable — ankle', when: '5m' },
  ];
  while (true) { yield arr[i % arr.length]; i++; await new Promise(r => setTimeout(r, 4000)); }
}
export async function fetchInjuryNews() { return [ { player: 'C. McCaffrey', headline: 'Probable; no setback' } ]; }
export async function refreshAll() { return; }
```

## lib/data/providers/teams.ts
```ts
import { Team } from '@/lib/types';
export function getTeams(): Team[] {
  return [
    { id: 'DET', name: 'Lions', city: 'Detroit', oppNext: 'GB', spread: -3.5, total: 47.5, paceRank: 10, offEPA: 0.12, defEPA: -0.04, redZoneTD: 0.62, passRate: 0.56, rushRate: 0.44, home: true, restDays: 7, weather: 'indoor' },
    { id: 'GB', name: 'Packers', city: 'Green Bay', oppNext: 'DET', spread: 3.5, total: 47.5, paceRank: 18, offEPA: 0.05, defEPA: 0.02, redZoneTD: 0.55, passRate: 0.58, rushRate: 0.42, home: false, restDays: 7, weather: 'clear' },
    { id: 'KC', name: 'Chiefs', city: 'Kansas City', oppNext: 'BUF', spread: -2.5, total: 51.0, paceRank: 6, offEPA: 0.15, defEPA: -0.02, redZoneTD: 0.64, passRate: 0.61, rushRate: 0.39, home: true, restDays: 8, weather: 'windy' },
    { id: 'BUF', name: 'Bills', city: 'Buffalo', oppNext: 'KC', spread: 2.5, total: 51.0, paceRank: 8, offEPA: 0.13, defEPA: 0.00, redZoneTD: 0.60, passRate: 0.60, rushRate: 0.40, home: false, restDays: 8, weather: 'windy' },
    { id: 'PHI', name: 'Eagles', city: 'Philadelphia', oppNext: 'DAL', spread: -1.5, total: 48.0, paceRank: 14, offEPA: 0.10, defEPA: -0.01, redZoneTD: 0.59, passRate: 0.55, rushRate: 0.45, home: true, restDays: 6, weather: 'rain' },
    { id: 'DAL', name: 'Cowboys', city: 'Dallas', oppNext: 'PHI', spread: 1.5, total: 48.0, paceRank: 12, offEPA: 0.11, defEPA: -0.03, redZoneTD: 0.61, passRate: 0.57, rushRate: 0.43, home: false, restDays: 6, weather: 'rain' },
    { id: 'SF',  name: '49ers', city: 'San Francisco', oppNext: 'MIA', spread: -4.0, total: 49.5, paceRank: 16, offEPA: 0.14, defEPA: -0.05, redZoneTD: 0.66, passRate: 0.53, rushRate: 0.47, home: true, restDays: 9, weather: 'clear' },
    { id: 'MIA', name: 'Dolphins', city: 'Miami', oppNext: 'SF', spread: 4.0, total: 49.5, paceRank: 3,  offEPA: 0.16, defEPA: 0.01, redZoneTD: 0.63, passRate: 0.59, rushRate: 0.41, home: false, restDays: 9, weather: 'clear' },
  ];
}
```

## lib/data/providers/players.ts
```ts
import { Player } from '@/lib/types';
export function getPlayers(): Player[] {
  return [
    { id: 'gibbs', team: 'DET', name: 'J. Gibbs', pos: 'RB', usage: 0.64, vsPosRank: 8, baseLine: { rushYds: 64, recYds: 28, rushAtt: 15, recTD: 0.2 } },
    { id: 'stbrown', team: 'DET', name: 'A. St. Brown', pos: 'WR', usage: 0.30, vsPosRank: 10, baseLine: { recYds: 86, receptions: 7.1, recTD: 0.45 } },
    { id: 'love', team: 'GB', name: 'J. Love', pos: 'QB', usage: 1.00, vsPosRank: 20, baseLine: { passYds: 246, passTD: 1.7 } },
    { id: 'kelce', team: 'KC', name: 'T. Kelce', pos: 'TE', usage: 0.26, vsPosRank: 4, baseLine: { recYds: 74, receptions: 7.3, recTD: 0.5 } },
    { id: 'allen', team: 'BUF', name: 'J. Allen', pos: 'QB', usage: 1.00, vsPosRank: 18, baseLine: { passYds: 272, passTD: 2.0, rushYds: 34 } },
    { id: 'lamb', team: 'DAL', name: 'C. Lamb', pos: 'WR', usage: 0.32, vsPosRank: 6, baseLine: { recYds: 92, receptions: 7.5, recTD: 0.55 } },
    { id: 'ajb', team: 'PHI', name: 'A. J. Brown', pos: 'WR', usage: 0.29, vsPosRank: 9, baseLine: { recYds: 88, receptions: 6.8, recTD: 0.52 } },
    { id: 'cmc', team: 'SF', name: 'C. McCaffrey', pos: 'RB', usage: 0.70, vsPosRank: 14, baseLine: { rushYds: 84, recYds: 34, rushTD: 0.7, recTD: 0.2 } },
    { id: 'waddle', team: 'MIA', name: 'J. Waddle', pos: 'WR', usage: 0.24, vsPosRank: 7, baseLine: { recYds: 76, receptions: 5.8, recTD: 0.45 } }
  ];
}
```

## lib/data/providers/injuries.ts
```ts
import { Injury } from '@/lib/types';
export function getInjuries(): Injury[] {
  return [
    { playerId: 'stbrown', status: 'probable', impact: 0.2 },
    { playerId: 'love', status: 'questionable', impact: -0.6 },
  ];
}
```

## lib/data/providers/odds.ts
```ts
export function getOdds() { return {}; }
```

## lib/data/providers/weather.ts
```ts
export function getWeather() { return {}; }
```

---

# ✅ Deploy Steps
1) Make a new repo; paste these files exactly.
2) `npm i`
3) `npm run dev` → check `/` and `/dashboard/parlay-builder` locally.
4) Push to GitHub and import into Vercel (no env vars needed for this minimal build).

If you later want live data, we’ll swap the provider stubs for real adapters and add env keys.
