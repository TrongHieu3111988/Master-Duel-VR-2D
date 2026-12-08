// Card behavior is explicit and independent of the artwork registry.
const normal=(name,level,atk,def,tuner=false)=>({name,level,atk,def,tuner,type:'monster'});
const magic=(name,type,effect,speed,text)=>({name,type,effect,speed,text});
export const ruleset=Object.freeze({
 id:'mdvr-standard-local-1',cardVersion:'local-card-scripts-1',limitsVersion:'local-curated-1',
 startingLP:8000,openingHand:5,mainMin:40,mainMax:60,extraMax:15,
 limits:Object.freeze({baronne:1})
});
export const cards=Object.freeze({
 alexandrite:normal('Alexandrite Dragon',4,2000,100),
 megalosmasher:normal('Megalosmasher X',4,2000,0),
 luster:normal('Luster Dragon',4,1900,1600),
 gene:normal('Gene-Warped Warwolf',4,2000,100),
 elf:normal('Gemini Elf',4,1900,900),
 mystic:normal('Mystical Elf',4,800,2000),
 soldier:normal('Giant Soldier of Stone',3,1300,2000),
 magician:normal('Dark Magician',7,2500,2100),
 blueeyes:normal('Blue-Eyes White Dragon',8,3000,2500),
 tune:normal('Tune Warrior',3,1600,200,true),
 water:normal('Water Spirit',1,400,1200,true),
 guard:normal('Flamvell Guard',1,100,2000,true),
 typhoon:magic('Mystical Space Typhoon','quick','typhoon',2,'Target a Spell or Trap on the field and destroy it.'),
 book:magic('Book of Moon','quick','book',2,'Target a face-up monster and change it to face-down Defense Position.'),
 hole:magic('Dark Hole','spell','hole',1,'Destroy all monsters on the field.'),
 compulsory:magic('Compulsory Evacuation Device','trap','compulsory',2,'Target a monster on the field and return it to the hand.'),
 traphole:magic('Trap Hole','trap','traphole',2,'When your opponent Normal or Flip Summons a monster with 1000 or more ATK, target and destroy that monster.'),
 tools:magic('Seven Tools of the Bandit','trap','tools',3,'When a Trap Card is activated, pay 1000 LP to negate its activation and destroy it.'),
 ogre:{...normal('Ghost Ogre & Snow Rabbit',3,0,1800,true),effect:'ogre',asset:11708,text:'Once per turn, when a monster on the field activates its effect, send Ghost Ogre from your hand or field to the Graveyard. Destroy that card on the field.'},
 gaia:{...normal('Gaia Knight, the Force of Earth',6,2600,800),extra:'synchro',text:'1 Tuner + 1 or more non-Tuners.'},
 archfiend:{...normal('Scrap Archfiend',7,2700,1800),extra:'synchro',text:'1 Tuner + 1 or more non-Tuners.'},
 baronne:{...normal('Baronne de Fleur',10,3000,2400),extra:'synchro',effect:'baronne',asset:16386,
  text:'Target and destroy a card once per turn. Once while face-up, negate an activation and destroy that card. During Standby, return this card to the Extra Deck to revive a targeted Level 9 or lower monster.'}
});
for(const card of Object.values(cards))Object.freeze(card);

const makeDeck=(name,sets)=>Object.freeze({
 name,main:Object.freeze(sets.flatMap(([key,n])=>Array(n).fill(key))),
 extra:Object.freeze(['gaia','archfiend','baronne'])
});
const staples=[['alexandrite',3],['luster',3],['gene',3],['tune',3],['mystic',2],['soldier',2],
 ['typhoon',3],['book',3],['hole',2],['compulsory',3],['traphole',2],['tools',2],['ogre',2]];
export const decks=Object.freeze({
 highway:makeDeck('Highway Synchro',[...staples,['elf',3],['water',2],['magician',2]]),
 interceptor:makeDeck('Interceptor',[...staples,['megalosmasher',3],['guard',2],['blueeyes',2]])
});
