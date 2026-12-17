// Scene IDs and frame numbers only. Both languages and restored checkpoints use the same cuts.
export const classicCuts = {
  'party-soda-taken': 'party-locke-lili-couch',
  'party-soda-fridge': 'party-locke-lili-couch',
  'opening-backstage': 'opening-backstage',
  'opening-memory': [
    'upstairs-wake-up',
    'upstairs-wake-up',
    'upstairs-wake-up',
    'upstairs-wake-up',
    'upstairs-wake-up',
    'upstairs-wake-up',
    'miko-water',
    'upstairs-wake-up',
  ],
  'awake-load': 'gear-unloading',
  'awake-talkAdam': 'gear-unloading',
  'awake-talkMiko': 'gear-unloading',
  'awake-silver': 'arthur-right-hand',
  'awake-doorAwake': 'lili-awake-encounter',
  'awake-casePocket': ['mixer-pocket', 'mixer-pocket', 'mixer-pocket', 'backyard-rear-door-awake'],
  'awake-edgeReturn': 'adam-return',
  'awake-edgeFind': 'miko-behind-house',
  'awake-trail': 'trail-door',
  'awake-urgency': ['adam-return', 'miko-behind-house'],
  'awake-solo': 'backyard-rear-door-awake',
  'awake-meet': 'backyard-rear-door-awake',
  'awake-messageTime': ['upstairs-hallway', 'backyard-rear-door-awake', 'backyard-rear-door-awake'],
  'awake-rescued': ['ambulance', 'kate-call'],
  'awake-lost': ['ambulance', 'kate-call', 'ambulance'],
  'awake-cliff': 'mountain-search',
  'awake-custody': 'willy-custody',
  'awake-visitMiko': ['bedside-locke', 'bedside-locke', 'miko-glass', 'bedside-locke', 'bedside-locke'],
  'awake-lastNote': ['voice-memo', 'miko-glass', 'voice-memo'],
  'awake-lab': ['pillow-case', 'lab-sealed', 'miko-water'],
  'awake-tracks': 'twin-tracks',
  'awake-seam': 'pillow-cord',
  'awake-carSolo': 'lot-alone',
  'awake-carMeet': 'lot-meeting',
  'awake-question': ['twin-tracks', 'living-room-fireplace', 'pillow-cord', 'lili-question'],
  'awake-admitSolo': 'lot-alone',
  'awake-admitMeet': 'lot-meeting',
  'awake-admit': ['lili-question', 'lili-question', 'lili-reconstruction', 'lili-question', 'lili-custody'],
  'awake-bothGone': 'last-load',
  'awake-onlyWilly': 'miko-memorial',
  'awake-onlyMiko': 'bedside-locke',
  'awake-bothLive': ['bedside-locke', 'hospital-kat-miko', 'bedside-soda'],
  'pillow-observation': 'tony-before-sleep-extra-pillow',
  'review-vehicle': ['willy-wall-crash', 'gear-unloading', 'gear-unloading'],
  'review-drinks': ['backyard-rear-door', 'lab-drinks', 'police-staircase-cordon'],
  'review-extortion': ['danzai-flashback', 'bitcoin-wallet', 'bitcoin-wallet'],
  'review-feather': 'band-group-photo',
  'final-reconstruction': [
    'upstairs-hallway',
    'danzai-pillow-murder',
    'staircase-final-reconstruction',
    'backyard-rear-door',
  ],
  'fall-reconstruction': [
    'miko-memory-arthur-fall',
    'upstairs-hallway',
    'tony-before-sleep-extra-pillow',
    'case-ledger',
  ],
  'rehearsal-arrival': 'rehearsal-confrontation',
  confrontation: 'rehearsal-confrontation',
  arrest: ['adam-custody', 'adam-custody', 'band-group-photo'],
  'kat-miko-private': 'hospital-kat-miko',
  sunset: 'hilltop-sunset',
  'miko-memory': 'miko-memory-arthur-fall',
  'hospital-arrival': 'hospital-visit',
  'hospital-followup': 'bedside-locke',
  'hospital-aftermath': 'hospital-visit',
  'compare-clip': 'band-group-photo',
  'inspect-clip': 'willy-tie-clip',
  'willy-crash': 'willy-wall-crash',
  'lili-discovery': 'lili-backdoor',
  'wake-tony': ['tony-bedroom', 'tony-awake'],
  backdoor: ['backyard-rear-door', 'backyard-rear-door', 'backyard-rear-door', 'lili-backdoor'],
  'lili-testimony': 'lili-recovered',
  'danzai-testimony': 'backyard-rear-door',
  'yard-report': 'backyard-rear-door',
  'yard-return': 'tony-suv-broken-rear-window',
  discovery: 'arthur-dead',
  examination: 'arthur-dead',
  hand: 'arthur-right-hand',
  jammer: 'fireplace-jammer-closeup',
  'call-police': 'fireplace-jammer-closeup',
};

export function classicArt(id, line, specified, awake = false) {
  if (id === 'yard-report' || (id === 'yard-return' && line !== 1))
    return awake ? 'backyard-rear-door-awake.png' : 'backyard-rear-door.png';
  if (id === 'milk' && line !== 2) return line >= 11 ? 'tony-milk-closeup.png' : 'tony-awake.png';
  if (id === 'lili-testimony' && line === 0) return 'lili-backdoor.png';
  if (id === 'hospital-arrival' && line < 2) return 'hospital-waiting.png';
  if (id === 'inspect-clip' && line < 3) return 'police-staircase-cordon.png';
  if (specified) return specified;
  const cut = classicCuts[id];
  const file = Array.isArray(cut) ? cut[line] : cut;
  return file && file + '.png';
}

// A close-up or a fully cast illustration already contains the subject.
// Keep the speaker's name, but don't paste another body over their face or evidence.
const portraitStages = new Set([
  'upstairs-wake-up',
  'opening-backstage',
  'upstairs-hallway',
  'backyard-rear-door',
  'backyard-rear-door-awake',
  'living-room-fireplace',
  'tony-bedroom-empty',
  'band-shared-bedroom',
  'miko-lili-shared-bedroom',
  'police-staircase-cordon',
  'hospital-waiting',
]);
export const canShowActor = (file) => !file || portraitStages.has(file.replace(/\.(jpg|png)$/, ''));
export const seriousPortraits = {
  托尼: 'tony-serious.png',
  洛克: 'locke-serious.png',
  小莉: 'lili-serious.png',
  小柔: 'miko-serious.png',
};

export const evidenceArt = {
  'awake-silver': 'arthur-right-hand',
  'awake-doorAwake': 'lili-awake-encounter',
  'awake-casePocket': 'mixer-pocket',
  'awake-trail': 'trail-door',
  'awake-cliff': 'mountain-search',
  'awake-custody': 'willy-custody',
  'awake-visitMiko': 'bedside-locke',
  'awake-lastNote': 'voice-memo',
  'awake-lab': 'lab-sealed',
  'awake-tracks': 'twin-tracks',
  'awake-seam': 'pillow-cord',
  'awake-carSolo': 'lot-alone',
  'awake-carMeet': 'lot-meeting',
  'drink-analysis': 'lab-drinks',
  'tie-clip': 'willy-tie-clip',
  'bedroom-shoe': 'miko-shoe-bedroom-doorway',
  'tony-pillow': 'tony-before-sleep-extra-pillow',
  'miko-testimony': 'bedside-locke',
  'willy-crash': 'willy-wall-crash',
  'willy-phone': 'willy-recovered-phone',
  'lili-testimony': 'lili-recovered',
  'danzai-testimony': 'backyard-rear-door',
  photo: 'band-group-photo',
};
