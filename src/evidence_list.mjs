import { clues } from './content.mjs';

// Add or remove IDs here when the final evidence requirements are decided.
export const evidence_list = [
  'willy-crash',
  'willy-phone',
  'miko-pill-box',
  'miko-diagnosis-prescription',
  'miko-injury-record',
  'miko-pregnancy-test',
  'miko-knife',
  'miko-wrist',
  'miko-breathing',
  'miko-missing-shoe',
  'tie-clip',
  'old-photo',
  'glass',
  'hand',
  'arthur-phone',
  'milk',
  'tony-pillow',
  'lili-testimony',
  'drink',
  'danzai-testimony',
  'miko-testimony',
];

// Derive status from the current progress so saves and rewinds stay consistent.
export function getEvidenceList(progress) {
  const list = progress.liliAwake ? ['glass', 'awake-silver', 'milk', 'tony-pillow', 'awake-doorAwake',
    'awake-casePocket', 'awake-trail', 'awake-messageTime', 'tie-clip',
    progress.gearTalk === 'adam' ? 'awake-cliff' : 'awake-custody',
    progress.mikoSaved ? 'awake-visitMiko' : 'awake-lastNote', ...awakeReviews(progress)] : evidence_list;
  return list.map(id => ({
    id,
    label: clues[id].label,
    status: progress.clues.includes(id) ? 'found' : 'missing',
  }));
}

export function canSolve(progress, suspect) {
  if (progress.liliAwake) return suspect === '小莉' && progress.scene === 'findings' &&
    !progress.dialogue && !progress.finished && ['adam','miko'].includes(progress.gearTalk) &&
    typeof progress.mikoSaved === 'boolean' && getEvidenceList(progress).every(item => item.status === 'found');
  return suspect === '蛋仔' && progress.scene === 'review' && !progress.dialogue && !progress.finished &&
    ['review-drinks', 'review-vehicle', 'review-extortion', 'review-feather'].every(id => progress.reviewedGroups?.includes(id)) &&
    ['tony-pillow', 'miko-testimony', 'tie-clip', 'autopsy', 'drink-analysis', 'vehicle', 'extortion', 'feather', 'danzai-testimony'].every(id => progress.clues.includes(id));
}

export function awakeReviews(progress) {
  return ['awake-lab', 'awake-tracks', 'awake-seam', progress.gearTalk === 'adam' ? 'awake-carSolo' : 'awake-carMeet'];
}
