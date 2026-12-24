import { describe, expect, test } from 'vitest';
import { bonusOf, endRound, previewAction } from '../src/core/battle';
import { enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import { act, battle } from './util';

const high = { kael: 1000, nyra: 1000, veyr: 1000, sera: 1000 };
const go = (...ids: string[]) => battle(ids.map(id => enemyById[id]!), { maxHp: high });
const next = (s: ReturnType<typeof go>) => endRound(s).state;

describe('Noctum neu: sechs Gegner, 12 Normale und 5 benannte Eliten', () => {
  test('alle neuen Gegner erscheinen in realen normalen/Elite-Pools, nicht nur in Daten', () => {
    const w=worlds[2]!, x=w.expedition;
    const normal=new Set([...w.encounters.easy,...w.encounters.normal,...(x.early??[]),...x.mid,...x.late].flat());
    const elite=new Set([...w.encounters.elite,...x.elite].flat().filter(id=>enemyById[id]!.tier==='elite'));
    expect(normal.size).toBe(12);
    expect(elite.size).toBe(5);
    for(const id of ['aetzwerfer','nahtknacker','leitungsdrohne']) expect(normal.has(id)).toBe(true);
    for(const id of ['pressenpanzer','taktkommissar','kernmechanikerin']) expect(elite.has(id)).toBe(true);
  });
  test('Leitungsdrohne verstärkt die Nahtknacker-Absicht um exakt 4; doppelte Drohne stapelt nicht', () => {
    const solo=go('nahtknacker');
    expect(bonusOf(solo,solo.enemies[0]!)).toBe(0);
    const s=go('nahtknacker','leitungsdrohne','leitungsdrohne');
    expect(bonusOf(s,s.enemies[0]!)).toBe(4);
    s.enemies[1]!.hp=1;s.enemies[1]!.block=0;s.enemies[2]!.hp=1;s.enemies[2]!.block=0;
    const a=act(s,'nyra_cut','e1').state;
    expect(bonusOf(a,a.enemies[0]!)).toBe(4);
    const b=act(a,'kael_breach','e2').state;
    expect(bonusOf(b,b.enemies[0]!)).toBe(0);
  });
  test('Ätzwerfer-Wunde macht den zweiten Angriff stärker und Reinigung nimmt den Bonus', () => {
    const s=next(go('nahtknacker','aetzwerfer'));
    expect(s.enemies[0]!.intent?.kind).toBe('attack');
    const wounded=s.heroes.find(h=>h.wound>0)!;
    expect(wounded).toBeDefined();
    const it=s.enemies[0]!.intent;
    expect(it?.kind==='attack'&&it.targetId).toBe(wounded.uid);
    expect(bonusOf(s,s.enemies[0]!)).toBe(4);
    const n=act(s,'sera_clean',wounded.uid).state;
    expect(bonusOf(n,n.enemies[0]!)).toBe(0);
  });
  test('Pressenpanzer: nur erster wuchtiger Treffer jeder Runde reduziert, bei Hälfte wechselt die Phase', () => {
    const s=go('pressenpanzer');s.energy=20;s.enemies[0]!.block=0;
    const a=act(s,'nyra_cut','e0').state;
    expect(a.enemies[0]!.reacted).toBeFalsy();
    const b=act(a,'nyra_flurry','e0');
    expect(b.events).toContainEqual({type:'reaction',actorId:'e0',kind:'plate',amount:4});
    b.state.skills={};b.state.energy=9;
    const c=act(b.state,'nyra_flurry','e0');
    expect(c.events.some(e=>e.type==='reaction')).toBe(false);
    c.state.enemies[0]!.hp=Math.floor(c.state.enemies[0]!.maxHp/2);
    const phase=next(c.state);
    expect(phase.enemies[0]!.phase).toBe(1);
    expect(phase.enemies[0]!.intent?.kind).toBe('attack');
    expect(phase.enemies[0]!.reacted).toBeFalsy();
  });
  test('Taktkommissar: angesagter Befehl verlängert eine tatsächlich benutzte Lieblings-Fähigkeit', () => {
    const s=next(act(go('taktkommissar'),'nyra_cut','e0').state);
    expect(s.enemies[0]!.intent).toMatchObject({kind:'attack',order:'nyra_cut'});
    const legal=previewAction(s,{actorId:'nyra',skillId:'nyra_cut',targetId:'e0'}).after;
    const r=act(s,'nyra_cut','e0');
    expect(legal).toEqual(r.state);
    expect(r.events).toContainEqual({type:'ordered',actorId:'e0',skillId:'nyra_cut'});
    expect(r.state.enemies[0]!.ordered).toBe(true);
    const buff=next(next(r.state));
    expect(buff.enemies[0]!.strength).toBe(3);
  });
  test('Kernmechanikerin: reale Eigenreparatur ist angekündigt, gedeckelt und gelingt genau einmal', () => {
    let s=go('kernmechanikerin');s.enemies[0]!.hp=90;
    s=next(s);
    expect(s.enemies[0]!.intent).toMatchObject({kind:'charge',threshold:16});
    s=next(s);
    expect(s.enemies[0]!.intent).toMatchObject({kind:'mend',targetId:'e0',amount:22});
    const healed=endRound(s);
    expect(healed.events).toContainEqual({type:'healed',targetId:'e0',amount:22,hp:112});
    expect(healed.state.enemies[0]!.mended).toBe(true);
    let z=healed.state;z.enemies[0]!.hp=80;
    for(let i=0;i<8;i++){const r=endRound(z);expect(r.events.some(e=>e.type==='healed')).toBe(false);z=r.state;}
  });
  test('16 echte LP während der Reparatur-Aufladung unterbrechen die Eigenreparatur', () => {
    let s=next(go('kernmechanikerin'));
    s.energy=20;s.enemies[0]!.block=0;
    s=act(s,'nyra_cut','e0').state;s=act(s,'nyra_flurry','e0').state;
    expect(s.enemies[0]!.intent).toMatchObject({kind:'rest',broken:true});
    const z=next(s);
    expect(z.enemies[0]!.mended).toBeFalsy();
    expect(z.enemies[0]!.intent?.kind).not.toBe('mend');
  });
});
