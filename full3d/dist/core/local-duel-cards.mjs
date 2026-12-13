// Card behavior is explicit and independent of the artwork registry.
const normal=(name,level,atk,def,tuner=false)=>({name,level,atk,def,tuner,type:'monster'});
const magic=(name,type,effect,speed,text)=>({name,type,effect,speed,text});
export const ruleset=Object.freeze({
 id:'meridian-local-4',cardVersion:'meridian-4',limitsVersion:'local-curated-1',
 startingLP:8000,openingHand:5,mainMin:40,mainMax:60,extraMax:15,
 limits:Object.freeze({baronne:1})
});
// cid references the Konami TCG card data record, never a passcode or a format limit.
// https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&request_locale=en&cid=...
export const cards=Object.freeze({
 stardust:{...normal('Stardust Dragon',8,2500,2000),extra:'synchro',effect:'stardust',cid:7734,attribute:'Wind',race:'Dragon',
  text:'1 Tuner + 1 or more non-Tuners. Quick Effect: Tribute this monster in response to an activation that would destroy a card on the field. Negate that activation and, if successful, destroy its source. In the End Phase of that turn, if the effect was not negated, you may Special Summon this card from your Graveyard.'},
 dai:{...magic('Unexpected Dai','spell','dai',1,'With no monsters on your side, summon a Normal Monster of Level 4 or lower directly from your Deck by Special Summon.'),cid:11740},
 called:{...magic('Called by the Grave','quick','called',2,'Choose a monster in the opposing Graveyard and banish it. If banished, negate its effects and all monsters’ activated and on-field effects sharing its original name through the following turn.'),cid:13619},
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
 ogre:{...normal('Ghost Ogre & Snow Rabbit',3,0,1800,true),effect:'ogre',cid:11708,asset:11708,text:'Once per turn, when a monster on the field activates its effect, send Ghost Ogre from your hand or field to the Graveyard. Destroy that card on the field.'},
 gaia:{...normal('Gaia Knight, the Force of Earth',6,2600,800),extra:'synchro',text:'1 Tuner + 1 or more non-Tuners.'},
 archfiend:{...normal('Scrap Archfiend',7,2700,1800),extra:'synchro',text:'1 Tuner + 1 or more non-Tuners.'},
 baronne:{...normal('Baronne de Fleur',10,3000,2400),extra:'synchro',effect:'baronne',cid:16386,asset:16386,
  text:'Target and destroy a card once per turn. Once while face-up and once per turn by name, negate an activation and destroy that card. During Standby, return this card to the Extra Deck to revive a targeted Level 9 or lower monster.'},
 courier:normal('Circuit Courier',4,1700,1200),
 sentry:normal('Relay Sentry',4,1500,1800),
 mechanic:normal('Track Mechanic',3,1200,1400,true),
 splice:magic('Circuit Splice','spell','fusion',1,
  'Fusion Summon Twin Relay from the Extra Deck using Circuit Courier and Relay Sentry from your hand or face-up field.'),
 ignition:magic('Grid Ignition','spell','ritual',1,
  'Ritual Summon Grid Warden from your hand. Tribute monsters from your hand or face-up field whose combined Levels equal or exceed 7.'),
 warden:{...normal('Grid Warden',7,2600,2100),ritual:true,text:'Ritual Monster. Summon with Grid Ignition.'},
 twin:{...normal('Twin Relay',8,2800,2000),extra:'fusion',text:'Fusion materials: Circuit Courier + Relay Sentry.'},
 rotor:{name:'Rotor Sentinel',type:'monster',rank:4,atk:2200,def:2000,extra:'xyz',effect:'rotor',
  text:'2 Level 4 monsters. Once per turn, detach 1 material to target and destroy a Spell or Trap on the field.'}
 ,velocity:{...normal('Velocity Sprite',3,1100,600,true),effect:'boost',text:'If you control a monster, you may Special Summon this card from your hand once per turn.'},
 jet:{...normal('Jet Runner',4,1500,900),effect:'boost',text:'If you control a monster, you may Special Summon this card from your hand once per turn.'},
 ember:{...normal('Ember Scout',4,1400,600),effect:'ember',text:'When sent from the Monster Zone to the Graveyard, inflict 400 damage to the opponent.'},
 echo:{...normal('Echo Satellite',4,1200,1600),effect:'echo',text:'During your Main Phase, banish this card from your Graveyard to draw 1 card. Once per turn.'},
 apex:{...normal('Apex Leviathan',8,2900,2200),extra:'synchro',text:'1 Tuner + 1 or more non-Tuners. Pierces Defense Position.'},
 rail:{name:'Railwing Falcon',type:'monster',link:2,markers:['↙','↘'],atk:2000,extra:'link',text:'2 monsters. Opens the two diagonal zones below it.'},
 vector:{name:'Vector Cerberus',type:'monster',link:3,markers:['↙','↓','↘'],atk:2850,extra:'link',text:'2+ monsters with a combined Link value of 3.'},
 dawn:{...normal('Dawn Pilot',4,1700,1000),scale:1,text:'Pendulum Scale 1. Place in S1 or S5.'},
 dusk:{...normal('Dusk Pilot',4,1600,1300,true),scale:9,text:'Pendulum Scale 9. Place in S1 or S5.'},
 sol:{...normal('Solar Helix',3,1300,800),scale:2,text:'Pendulum Scale 2. Place in S1 or S5.'},
 luna:{...normal('Lunar Helix',5,2200,1200),scale:8,text:'Pendulum Scale 8. Place in S1 or S5.'},
 nullgate:magic('Null Gate','trap','nullgate',3,'When an opponent would summon outside a Chain, pay 1000 LP to negate that summon and send the cards to the Graveyard.'),
 recall:magic('Pit Crew','spell','recall',1,'Target a Level 4 or lower monster in your Graveyard. Special Summon it.'),
 banish:magic('Event Horizon','spell','banish',1,'Target a face-up monster. Banish it.'),
 charge:magic('Slipstream','spell','charge',1,'Special Summon a Level 4 or lower monster from your hand.'),
 flare:magic('Signal Flare','spell','flare',1,'Add a Circuit Splice or Grid Ignition from your Deck to your hand.'),
 silence:{...normal('Static Hare',2,300,1000,true),effect:'silence',text:'When your opponent activates a monster effect, send this card from your hand to the Graveyard to negate that effect.'},

});
for(const card of Object.values(cards)){
 // The Meridian scale-only Pilots and Helixes are Normal Pendulum Monsters.
 if(card.type==='monster')card.normalMonster=!card.extra&&!card.ritual&&!card.effect;
 if(card.markers)Object.freeze(card.markers);
 Object.freeze(card);
}

const makeDeck=(name,sets,extra=['gaia','archfiend','baronne'])=>Object.freeze({
 name,main:Object.freeze(sets.flatMap(([key,n])=>Array(n).fill(key))),
 extra:Object.freeze(extra)
});
const staples=[['alexandrite',3],['luster',3],['gene',3],['tune',3],['mystic',2],['soldier',2],
 ['typhoon',3],['book',3],['hole',2],['compulsory',3],['traphole',2],['tools',2],['ogre',2]];
const pack=(name,ids)=>makeDeck(name,ids.split(' ').map((k,i)=>[k,i<12?3:2]),['gaia','archfiend','apex','baronne','rotor','rail','vector','twin','rotor','rail','archfiend']);
export const decks=Object.freeze({
 highway:makeDeck('Highway Synchro',[...staples,['elf',3],['water',2],['magician',2]]),
 interceptor:makeDeck('Interceptor',[...staples,['megalosmasher',3],['guard',2],['blueeyes',2]]),
 workshop:makeDeck('Neon Workshop',[
  ['courier',3],['sentry',3],['mechanic',3],['tune',3],['warden',3],['splice',3],['ignition',3],
  ['alexandrite',3],['mystic',3],['typhoon',3],['book',3],['compulsory',3],['traphole',2],['hole',2]
 ],['twin','rotor','gaia','archfiend','baronne'])
 ,meridian:pack('Meridian • Synchro','velocity jet tune dusk dawn sol luna mechanic alexandrite echo ember recall charge nullgate'),
 horizon:pack('Event Horizon • Link','jet velocity echo ember dawn dusk sentry charge recall courier banish silence nullgate compulsory'),
 pulse:pack('Twin Pulse • Pendulum','dawn dusk sol luna jet tune velocity alexandrite ember echo recall silence nullgate banish'),
 orbit:pack('Orbit • Xyz','courier sentry jet alexandrite dawn dusk echo ember gene charge recall book nullgate tools'),
 forge:pack('Relay • Fusion','courier sentry splice flare warden ignition jet velocity echo mechanic recall charge banish nullgate'),
 shrine:pack('Lunar • Ritual','warden ignition flare luna dawn dusk sol jet velocity sentry courier splice book nullgate'),
 aurora:makeDeck('Aurora • Stardust',[
  ['dusk',3],['jet',3],['alexandrite',3],['velocity',3],['luna',3],['sol',3],
  ['dai',3],['charge',3],['recall',3],['water',3],['dawn',3],['soldier',3],
  ['called',2],['hole',2]
 ],['stardust','stardust','gaia','archfiend','rotor','rail','baronne'])
});
