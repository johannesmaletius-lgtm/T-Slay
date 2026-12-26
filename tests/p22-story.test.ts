import { describe, expect, test } from 'vitest';
import { worlds } from '../src/content/worlds';
import { events } from '../src/content/events';
import { heroes } from '../src/content/heroes';
import { contracts } from '../src/content/contracts';
import { welcomeLines } from '../src/content/newcomers';
import { bookEntry, tell } from '../src/ui/text';
import { enemies } from '../src/content/enemies';
import { defeatStory, heroLore } from '../src/content/story';

describe('P22 narrative continuity and readable text', () => {
  const combos: string[][] = [];
  const all = heroes.map(h => h.id);
  for (let a=0;a<all.length;a++) for(let b=a+1;b<all.length;b++) for(let c=b+1;c<all.length;c++) for(let d=c+1;d<all.length;d++)
    combos.push([all[a]!, all[b]!, all[c]!, all[d]!]);
  const story = [...worlds.flatMap(w => [w.intro,w.outro]), ...events.flatMap(e => [e.text,...e.choices.map(c=>c.after)])];
  test('all 495 teams resolve all story branches and never name absent heroes', () => {
    expect(combos).toHaveLength(495);
    for(const team of combos) for(const source of story){
      const rendered=tell(source,team);
      expect(rendered).not.toMatch(/[\[\]|]/);
      for(const h of heroes.filter(h => !team.includes(h.id))) expect(rendered).not.toMatch(new RegExp('\\b'+h.displayName+'\\b'));
    }
  });
  test('worlds have a specific problem and pay-off, and the next step is explicit',()=>{
    for(const w of worlds) {
      expect(w.intro.split(/\s+/).length).toBeGreaterThan(55);
      expect(w.outro.split(/\s+/).length).toBeGreaterThan(25);
      expect(w.thanks.text.split(/\s+/).length).toBeGreaterThan(15);
    }
    expect(worlds[0]!.intro).toContain('Meerwasser aufbereiten');
    expect(worlds[0]!.outro).toContain('Sahr');
    expect(worlds[1]!.outro).toContain('Noctum');
    expect(worlds[2]!.outro).toContain('Quellbuch');
    expect(defeatStory).toHaveLength(3);
  });
  test('each event has an actual setup and both outcomes remain available',()=>{
    for(const e of events) {
      expect(e.text.split(/\s+/).length).toBeGreaterThan(24);
      expect(e.choices).toHaveLength(2);
      for(const c of e.choices) {
        expect(c.after.split(/\s+/).length).toBeGreaterThan(12);
        expect(Object.keys(c.outcome).length).toBeGreaterThan(0);
      }
    }
  });
  test('all twelve character biographies and all guardians exist, but bosses stay secret',()=>{
    expect(Object.keys(heroLore).sort()).toEqual([...all].sort());
    for(const bio of Object.values(heroLore)) expect(bio.split(/\s+/).length).toBeGreaterThan(30);
    expect(Object.keys(welcomeLines)).toHaveLength(8);
    for(const c of contracts) expect(c.line.split(/\s+/).length).toBeGreaterThan(16);
    for(const e of enemies) {
      expect(e.line.split(/\s+/).length).toBeGreaterThan(13);
      if(e.tier==='boss') expect(bookEntry(e)).toBeNull();
    }
  });
});
