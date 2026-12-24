import { describe, expect, test } from 'vitest';
import * as R from '../src/core/run';
import { createBattle, useSkill } from '../src/core/battle';
import { skillById } from '../src/content/heroes';
import { runRecap } from '../src/ui/run-recap';
import { dummy } from './util';

const base = () => R.newRun({ seed: 'recap', team: ['kael','nyra','veyr','sera'], mode: 'expedition' });
const hero = (r: ReturnType<typeof base>, id: string) => runRecap(r).find((recap) => recap.id === id)!;

describe('Run-Rückblick aus den beobachteten Werten', () => {
  test('vier Helden in derselben Bildschirmreihenfolge, LP-Schaden und Energieanteile getrennt', () => {
    const r = base();
    r.stats.energyByHero = { kael: 30, nyra: 40, veyr: 10, sera: 20 };
    r.stats.damageByHero = { kael: 80, nyra: 500, veyr: 70, sera: 0 };
    r.stats.usesBySkill = { kael_cover: 15, nyra_cut: 20, veyr_fragment: 4, sera_clean: 9 };
    const out = runRecap(r);
    expect(out.map((x) => x.id)).toEqual([...r.team].reverse());
    expect(out.map((x) => x.energyPercent)).toEqual([20,10,40,30]);
    expect(out.map((x) => x.damage)).toEqual([0,70,500,80]);
    expect(out.filter((x) => x.leader).map((x) => x.id)).toEqual(['nyra']);
    // Sera wird nicht allein wegen 0 LP-Schaden als inaktiv eingestuft.
    expect(hero(r,'sera').favorite).toMatchObject({ id:'sera_clean', uses:9, tied:0 });
    expect(hero(r,'nyra').favorite?.name).toBe(skillById['nyra_cut']!.name);
  });
  test('gespielte, aber später abgelegte Technik bleibt sichtbar; Name ist die Grundtechnik statt fälschlich deren letzte Verbesserung', () => {
    const r = base();
    r.stats.usesBySkill = { nyra_cut: 14, nyra_sandlaeuferin: 6, nyra_trail: 3 };
    r.learned = ['nyra_sandlaeuferin'];
    r.upgrades = { nyra_sandlaeuferin:'a', nyra_cut:'b' };
    expect(hero(r,'nyra').favorite).toEqual({id:'nyra_cut',name:skillById['nyra_cut']!.name,uses:14,tied:0});
  });
  test('Gleichstände in beiden Messwerten, keine willkürliche alleinige Gewinnerin', () => {
    const r = base();
    r.stats.damageByHero={kael:12,nyra:12,veyr:0,sera:0};
    r.stats.usesBySkill={kael_breach:3,kael_cover:3};
    expect(runRecap(r).filter((x)=>x.leader).map((x)=>x.id)).toEqual(['nyra','kael']);
    expect(hero(r,'kael').favorite).toMatchObject({id:'kael_breach',uses:3,tied:1});
  });
  test('ein früher Abbruch/alter Stand ohne Einsätze bleibt ehrlich und robust', () => {
    const r = base();
    r.screen='lost';
    r.stats.usesBySkill={ unbekannt:500, kael_cover:0, ilyan_nadelwurf:10 };
    r.stats.energyByHero={ ausserhalb:500 };
    expect(runRecap(r).every((x)=>x.damage===0 && x.energyPercent===null && !x.leader && x.favorite===null)).toBe(true);
  });
  test('reale ausgeführte Fähigkeit wird erst beim Kampfende zum Run-Beitrag, sowohl Grund- als auch Beutezustand zählen korrekt', () => {
    let r = base();
    const s = createBattle({ seed:123, team:r.team, enemies:[dummy({maxHp:1})] }).state;
    const a=useSkill(s,{ actorId:'nyra',skillId:'nyra_cut',targetId:'e0' });
    expect(a.ok).toBe(true);
    expect(a.state.phase).toBe('won');
    expect(hero(r,'nyra').favorite).toBeNull();
    r=R.finishBattle({...r,screen:'battle',battleTier:'normal',battle:a.state});
    expect(hero(r,'nyra')).toMatchObject({damage:1,energyPercent:100,leader:true,favorite:{uses:1,id:'nyra_cut'}});
    expect(r.stats.battles).toBe(1);
    expect(runRecap(r).reduce((sum,h)=>sum+h.damage,0)).toBe(1);
  });
});
