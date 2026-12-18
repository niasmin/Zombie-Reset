export const en={
 sound:'Sound',full:'Fullscreen',eyebrow:'Outpost 07  /  Survival',intro:'Defend the last settlement at dusk. Take the high ground and hold the perimeter with eight survivors.',
 manual:'Field manual',settings:'Settings',credits:'Credits & licenses',location:'Northern perimeter',deploy:'Enter camp',loading:'Loading',
 health:'Camp',skip:'Skip prep',open:'Buy supplies',weapons:'Weapons',reload:'Reload',pause:'Pause',aim:'Aim',fire:'Fire',frag:'Grenade',back:'Back',
 camp:'Outpost 07',prep:'Preparation',assault:'Under attack',wave:'Wave',rally:'To your posts',enemies:'infected left',
 supply:'Supply',climb:'Climb a stairway to reach the firing line.',visit:'Visit a supply counter to restock.',defend:'Watch the red contacts. Protect every wall.',attack:'Wall under attack',danger:'Camp critical',
 pistol:'Service pistol',rifle:'Bolt-action rifle',auto:'Light machine gun',grenade:'Fragmentation grenade',
 killed:'Elimination',head:'Headshot',won:'Wave cleared',empty:'Out of ammo',reloading:'Reloading',loadingFail:'The camp could not load. Check your connection and WebGL 2 support, then try again.',retry:'Try again',
 play:'Resume',again:'Defend again',paused:'Paused',lost:'Camp overrun',finished:'Waves cleared',kills:'Your eliminations',heads:'Headshots',time:'Time survived',best:'Best wave',quit:'Return to title',confirm:'Leave the outpost?',forfeit:'Your current run will end.',leave:'End run',cancel:'Stay',
 store:'Supply station',stock:'Reserve',rounds:'rounds',buy:'Buy',range:'Approach the counter.',poor:'Not enough cash',bought:'Added to supplies',fullStock:'Full',funds:'Balance',fullBag:'At capacity',
 controls:'Controls',move:'Move',sprint:'Sprint',look:'Look around',aimHold:'Aim (hold)',swap:'Change weapon',throw:'Throw grenade',use:'Buy supplies at a counter',mouse:'Mouse',left:'Left click',right:'Right click',scroll:'Wheel',drag:'Drag on the right to look around. Use the left stick to move and the buttons on the right for combat. Push the stick to the edge to sprint.',
 guide:'Your camp has 10,000 shared health. The run ends when it reaches zero. Each cleared wave pays cash and gives you three minutes to prepare. Skipping leaves five seconds for guards to get into position.',
 legend:'Follow the amber crates to the counters. The four stairs lead to the perimeter. Blue dots are your guards. Red dots are infected.',
 sensitivity:'Look sensitivity',volume:'Sound volume',graphics:'Graphics',low:'Performance',balanced:'Balanced',ultra:'Cinematic',autoPreset:'Automatic',apply:'Apply',qualityHint:'Graphics changes take effect on the next page load.',reset:'Defaults',hint:'WASD to move  ·  Right click to aim  ·  Left click to fire',fallback:'Drag to look around. Press F to fire.',map:'Perimeter map',north:'North',east:'East',south:'South',west:'West',compass:['N','E','S','W']
}
export let t=en
export function refresh(){
 for(let e of document.querySelectorAll('[data-i]'))e.textContent=t[e.dataset.i]
 for(let e of document.querySelectorAll('[data-tip]')){
  e.title=t[e.dataset.tip];e.setAttribute('aria-label',e.title)
 }
}
en.ambient=[
 [
  ['Mara','The radio picked up a voice last night.'],
  ['Cal','From the towers?'],
  ['Mara','Farther north. I’ll try again after dark.'],
  ['Cal','The west wall needed another row of sandbags.'],
  ['Mara','We used the last ones this morning.'],
  ['Cal','Then I’ll go through the old sacks by the generator.']
 ],
 [
  ['Jon','Keep a place by the fire for the night watch.'],
  ['Lin','They get the last of the coffee, too.'],
  ['Jon','I’ll tell them when I take the north wall.'],
  ['Lin','Did you hear that? Out past the road.'],
  ['Jon','Branches. Wind’s picking up.'],
  ['Lin','I’ll check the tower anyway.']
 ]
]
en.distance='m'
en.fortification='Outpost'
en.bunk='Bunk'
