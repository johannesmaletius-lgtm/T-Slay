import { describe, expect, test } from 'vitest';
import { CORRODE, NEXT_BLOCK, RALLY, RENEW, createBattle, endRound, forecast, previewAction, useSkill, resolveSkill } from '../src/core/battle';
import { heroIdentity, heroes, skillById, ownerOf } from '../src/content/heroes';
import { upgrades } from '../src/content/upgrades';
import { enemyById, enemies } from '../src/content/enemies';
import { loadRun, serializeRun } from '../src/core/save';
import * as R from '../src/core/run';
import type { BattleState, EnemyDef } from '../src/core/types';
import { describeSkill, skillBrief, skillChanges } from '../src/ui/text';
const probe: EnemyDef = { id: 'probe', name: 'Probe', tier: 'normal', maxHp: 100, script: [{ kind: 'rest' }], line: '' };
const fight = (team: string[], learned: string[] = [], foes: EnemyDef[] = [probe]): BattleState => createBattle({ seed: 1, team, enemies: foes, learned }).state;
const play = (s: BattleState, skillId: string, targetId?: string) => {
  const action = {actorId: ownerOf[skillId]!, skillId, targetId};
  const result = useSkill(s, action);
  expect(result.ok, skillId).toBe(true);
  expect(previewAction(s, action).after).toEqual(result.state);
  return result.state;
};
const h = (s: BattleState, id: string) => s.heroes.find(x => x.uid === id)!;

describe('P23: Acht verschiedene Spielweisen', () => {
  test('Kael opfert höchstens eigenen Block, nicht den eines Verbündeten', () => {
    const s = fight(['kael','nyra','veyr','sera']);
    h(s,'kael').block = 5; h(s,'sera').block = 8;
    const n = play(s,'kael_breach','e0');
    expect([h(n,'kael').block,h(n,'sera').block,n.enemies[0]!.hp]).toEqual([3,8,93]);
    expect(h(s,'kael').block).toBe(5);
  });
  test('Nyra ist bei genau einem Drittel LP gefährlicher, nicht darüber', () => {
    const s=fight(['kael','nyra','veyr','sera']);
    s.enemies[0]!.hp=34;
    expect(play(s,'nyra_flurry','e0').enemies[0]!.hp).toBe(23);
    s.enemies[0]!.hp=33;
    expect(play(s,'nyra_flurry','e0').enemies[0]!.hp).toBe(19);
  });
  test('Veyr verbindet Entschärfung und Vorahnung, ohne Spiegelangriff', () => {
    const s=fight(['kael','nyra','veyr','sera'],[],[{...probe,script:[{kind:'attack',damage:10}]},probe]);
    s.enemies[0]!.hp=3;
    const n=play(s,'veyr_disrupt','e0'); expect(n.enemies[0]!.intent).toMatchObject({kind:'attack',damage:5});
    expect(n.enemies[0]!.foreseen).toBe(true);
    expect(endRound(play(n,'nyra_cut','e0')).state.energy).toBe(5);
  });
  test('Sera verbindet Angriff und akute Hilfe; Rask lässt dagegen die Marke stehen', () => {
    const s=fight(['sera','rask','nyra','kael']);
    h(s,'nyra').hp=1;
    const n=play(s,'sera_pulse','e0');
    expect([n.enemies[0]!.hp,h(n,'nyra').block]).toEqual([96,3]);
  });
  test('Ilyan verschiebt Block und bereitet Gruppenblock vor, kein Block aus dem Nichts beim Transfer', () => {
    const s=fight(['ilyan','kael','nyra','sera']); h(s,'ilyan').block=6;
    const a=play(s,'ilyan_schutzgewebe','kael');
    expect([h(a,'ilyan').block,h(a,'kael').block]).toEqual([2,9]);
    const b=play(a,'ilyan_geflecht');
    expect(b.heroes.map(x=>b.flags[NEXT_BLOCK+x.uid])).toEqual([2,2,2,2]);
    expect(endRound(b).state.heroes.map(x=>x.block)).toEqual([2,2,2,2]);
  });
  test('Rask baut Ätzung auf, sie umgeht Block, markiert nicht um und nimmt ab', () => {
    const s=fight(['rask','nyra','kael','sera']);
    let n=play(s,'rask_aetzkeil','e0');
    n=play(n,'rask_aetzspur','e0');
    expect(n.flags[CORRODE+'e0']).toBe(4);
    n.enemies[0]!.block=30;
    const r=endRound(n).state;
    expect(r.enemies[0]).toMatchObject({hp:89,marked:true});
    expect(r.flags[CORRODE+'e0']).toBe(3);
    expect(r.stats.damageByHero.rask).toBe(11);
  });
  test('Ätzung bleibt bei fünf gedeckelt, fällt auf null und löst keine Endlosrunde aus', () => {
    const s=fight(['rask','nyra','kael','sera']);
    s.flags[CORRODE+'e0']=5;
    let n=play(s,'rask_aetzkeil','e0'); expect(n.flags[CORRODE+'e0']).toBe(5);
    for(let i=0;i<5;i++)n=endRound(n).state;
    expect(n.flags[CORRODE+'e0']).toBeUndefined();
    expect(n.enemies[0]!.hp).toBe(81);
    expect(n.phase).toBe('player');
  });
  test('Keimung hilft erst in der nächsten Runde; gefallene Helden stehen nicht auf', () => {
    const s=fight(['talia','kael','nyra','sera']);h(s,'nyra').hp=12;
    const n=play(s,'talia_heilkranz','nyra');
    expect(h(n,'nyra').hp).toBe(17);expect(n.flags[RENEW+'nyra']).toBe(5);
    expect(h(endRound(n).state,'nyra').hp).toBe(22);
    const copy=structuredClone(n);h(copy,'nyra').hp=0;
    expect(h(endRound(copy).state,'nyra').hp).toBe(0);
  });
  test('Zahirs Befehl wächst nicht und wird genau einmal vom nächsten direkten Treffer verbraucht', () => {
    const s=fight(['zahir','nyra','rask','kael']);s.flags[RALLY+'nyra']=7;
    const n=play(s,'zahir_gegenbefehl','nyra');
    expect(n.flags[RALLY+'nyra']).toBe(7);
    const x=play(n,'nyra_cut','e0');
    expect(x.enemies[0]!.hp).toBe(87);expect(x.flags[RALLY+'nyra']).toBeUndefined();
    expect(play(x,'rask_aetzkeil','e0').enemies[0]!.hp).toBe(83);
    expect(endRound(n).state.flags[RALLY+'nyra']).toBeUndefined();
  });
  test('nur Veyrs Gegenimpuls reflektiert für vier Energie, Rollen und Kurzinfos bleiben vorhanden', () => {
    expect(Object.keys(heroIdentity)).toEqual(heroes.map(h=>h.id));
    for (const id of Object.keys(skillById)) for (const v of [undefined,'a','b'] as const) {
      const k=resolveSkill(id,v?{[id]:v}:{})!;
      expect(k.effects.some(x=>String(x.type)==='reflectIntent')).toBe(id === 'veyr_redirect' && v === 'b');
      if (id === 'veyr_redirect' && v === 'b') expect(k.cost).toBe(4);
      expect(k.name).not.toMatch(/spiegel/i);
      expect(describeSkill(k)).not.toMatch(/spiegel/i);
      expect(skillBrief(k).length).toBeGreaterThan(0);
    }
    expect(upgrades).toHaveLength(176);
    for (const u of upgrades) expect(u.text, u.id).toMatch(/[^.]\.$/);
    expect(skillChanges(skillById.rask_aetzkeil!,resolveSkill('rask_aetzkeil',{rask_aetzkeil:'b'})!)).toContainEqual({good:true,text:'+1 Ätzung'});
    expect(enemies.map(e=>e.name+' '+e.line).join(' ')).not.toMatch(/spiegel/i);
  });
  test('alte Gegner-ID und altes Upgrade bleiben ladbar, alte Namen und umgelenkte Gegnerattacke nicht sichtbar', () => {
    let r=R.newRun({seed:'p23',mode:'expedition'});
    const pos=R.availableNodes(r)[0]!;
    r=R.enterNode(r,pos); expect(r.battle).toBeTruthy();
    const s=createBattle({seed:321,team:r.team,enemies:[enemyById.spiegelspaeher!,enemyById.spiegelrichterin!],upgrades:{veyr_redirect:'b'}}).state;
    r.battle=structuredClone(s); r.upgrades={veyr_redirect:'b'};
    r.battle.enemies[0]!.name='Spiegelspäher';r.battle.defs.e0!.name='Spiegelspäher';
    r.battle.enemies[1]!.name='Spiegelrichterin';r.battle.defs.e1!.name='Spiegelrichterin';
    r.battle.enemies[0]!.intent={kind:'attack',damage:12,targetId:'e1',origTargetId:'sera'};
    const loaded=loadRun(serializeRun(r))!;
    expect(loaded).toBeTruthy();
    expect(loaded.battle!.enemies.map(e=>e.name)).toEqual(['Fährtensucher','Sandvogtin']);
    expect(loaded.battle!.enemies[0]!.intent).toMatchObject({kind:'attack',targetId:'sera'});
    expect(loaded.upgrades).toEqual({veyr_redirect:'b'});
  });
  test('ein neuer Gegenimpuls bleibt nach Laden erhalten und reflektiert genau einmal', () => {
    let r=R.newRun({seed:'reflect',mode:'expedition'}); r=R.enterNode(r,R.availableNodes(r)[0]!);
    const s=createBattle({seed:321,team:r.team,enemies:[enemyById.spiegelspaeher!,enemyById.spiegelrichterin!],upgrades:{veyr_redirect:'b'}}).state;
    s.enemies[0]!.intent={kind:'attack',targetId:'sera',damage:12}; s.enemies[1]!.intent={kind:'rest'};
    const n=play(s,'veyr_redirect','e0'); r.battle=n; r.upgrades={veyr_redirect:'b'};
    const loaded=loadRun(serializeRun(r))!; expect(loaded.battle!.enemies[0]!.intent).toMatchObject({kind:'attack',targetId:'e0',reflected:true});
    expect(forecast(loaded.battle!)['sera']!.loss).toBe(0);
    expect(forecast(loaded.battle!)['e0']!.loss).toBe(12);
  });
  test('die Vorschau zeigt den vollen Treffer, auch wenn danach die Keimung heilt', () => {
    const s=fight(['talia','kael','nyra','sera'],[],[{...probe,script:[{kind:'attack',damage:12}]}]);
    const id=(s.enemies[0]!.intent as {targetId:string}).targetId; h(s,id).hp-=8;
    s.flags[RENEW+id]=4;
    expect(forecast(s)[id]).toMatchObject({loss:12,dies:false});
    expect(h(endRound(s).state,id).hp).toBe(h(s,id).hp-8);
  });
  test('fällt der Anführer durch Ätzung, tickt sie nicht auf dem abgezogenen Rest weiter', () => {
    const s=fight(['rask','nyra','kael','sera'],[],[enemyById.brutmeister!]);
    const boss=s.enemies[0]!, brood=s.enemies.filter(e=>e.caller===boss.uid);
    expect(brood.length).toBeGreaterThan(0);
    boss.hp=2; s.flags[CORRODE+boss.uid]=3; for(const b of brood) s.flags[CORRODE+b.uid]=3;
    const r=endRound(s);
    expect(r.state.phase).toBe('won');
    s.enemies.push({...structuredClone(boss),uid:'e9',defId:'probe',hp:50,intent:{kind:'rest'}}); s.defs={...s.defs,e9:probe};
    const n=endRound(s);
    expect(n.state.phase).toBe('player');
    expect(n.events.filter(e=>e.type==='statusApplied'&&e.statusId==='corrode'&&brood.some(b=>b.uid===e.targetId))).toEqual([]);
  });
});
