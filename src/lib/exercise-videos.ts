import type { WorkoutExercise } from '../types';

export interface ExerciseVideoOption {
  url: string;
  label: string;
}

const VIDEO_LIBRARY: Record<string, string[]> = {
  peito: [
    'https://www.youtube.com/watch?v=8UiTPNj66AU',
    'https://www.youtube.com/watch?v=oqIhIInoIo0',
    'https://www.youtube.com/watch?v=O_FwRxa-hJo',
    'https://www.youtube.com/watch?v=E3aha5zhlc0',
    'https://www.youtube.com/watch?v=Azw6BZ8-wSM',
  ],
  costas: [
    'https://www.youtube.com/watch?v=XxQNTzaXeH0',
    'https://www.youtube.com/watch?v=mqeBlb7lVfM',
    'https://www.youtube.com/watch?v=SUvZiVClLKw',
    'https://www.youtube.com/watch?v=2L5bcSEpEYo',
    'https://www.youtube.com/watch?v=AdkMdSoRVPE',
  ],
  ombros: [
    'https://www.youtube.com/watch?v=1WDYtgF0vQ8',
    'https://www.youtube.com/watch?v=4VLsc8i99jo',
    'https://www.youtube.com/watch?v=jhxLYSm_P-k',
    'https://www.youtube.com/watch?v=kYMTJAx_dTM',
    'https://www.youtube.com/watch?v=NdvAiM9qGu0',
  ],
  pernas: [
    'https://www.youtube.com/watch?v=6ppjJrbrW7g',
    'https://www.youtube.com/watch?v=waAxlYvtCcI',
    'https://www.youtube.com/watch?v=el3oHblB5DM',
    'https://www.youtube.com/watch?v=4vK5sG3yC_0',
    'https://www.youtube.com/watch?v=pJ4JFIajxFs',
    'https://www.youtube.com/watch?v=Y0CalyZrWcc',
    'https://www.youtube.com/watch?v=aJkCqPwE6j8',
  ],
  bracos: [
    'https://www.youtube.com/watch?v=Et1wgGMGW8w',
    'https://www.youtube.com/watch?v=nJxbtI4C1bU',
    'https://www.youtube.com/watch?v=KhK5HWJfsrQ',
    'https://www.youtube.com/watch?v=Lc4MwP7vP2g',
    'https://www.youtube.com/watch?v=jH9RXQjbXqs',
  ],
  core: [
    'https://www.youtube.com/watch?v=Yu0wjtD5FkU',
    'https://www.youtube.com/watch?v=O0pIQ2UqeCY',
    'https://www.youtube.com/watch?v=AvfE-knN7_M',
    'https://www.youtube.com/watch?v=4AFJrgd7HkU',
    'https://www.youtube.com/watch?v=2NjO5KrlVEM',
  ],
  cardio: [
    'https://www.youtube.com/watch?v=9Djqtsfa2yI',
    'https://www.youtube.com/watch?v=B7FF5kCiqoU',
    'https://www.youtube.com/watch?v=e5TCoLgPGAI',
    'https://www.youtube.com/watch?v=acvBTy4sRKM',
  ],
};

const LABELS = ['Demonstração principal', 'Variação 1', 'Variação 2'];

function normalizeGroup(muscleGroup?: string, exerciseType?: WorkoutExercise['exercise_type']): string {
  const group = (muscleGroup || '').toLowerCase();
  if (exerciseType === 'cardio' || group.includes('cardio')) return 'cardio';
  if (group.includes('peito') || group.includes('peitoral')) return 'peito';
  if (group.includes('costa') || group.includes('dorsal') || group.includes('trap')) return 'costas';
  if (group.includes('ombro') || group.includes('deltoid')) return 'ombros';
  if (group.includes('bíceps') || group.includes('biceps') || group.includes('tríceps') || group.includes('triceps') || group.includes('braço') || group.includes('braco')) return 'bracos';
  if (group.includes('core') || group.includes('abd') || group.includes('lombar')) return 'core';
  if (group.includes('perna') || group.includes('quadr') || group.includes('posterior') || group.includes('glúteo') || group.includes('gluteo') || group.includes('panturrilha') || group.includes('coxa')) return 'pernas';
  return '';
}

function dedupe(urls: string[]): string[] {
  return urls.reduce<string[]>((acc, url) => {
    const clean = url.trim();
    if (clean && !acc.includes(clean)) acc.push(clean);
    return acc;
  }, []);
}

export function getExerciseVideoOptions(ex: Pick<WorkoutExercise, 'video_url' | 'video_urls' | 'muscle_group' | 'exercise_type'>): ExerciseVideoOption[] {
  const stored = dedupe(
    ex.video_urls?.length ? ex.video_urls : ex.video_url ? [ex.video_url] : []
  );
  const library = VIDEO_LIBRARY[normalizeGroup(ex.muscle_group, ex.exercise_type)] || [];
  const urls = [...stored];
  for (const url of library) {
    if (urls.length >= 3) break;
    if (!urls.includes(url)) urls.push(url);
  }
  return urls.slice(0, 3).map((url, index) => ({ url, label: LABELS[index] || `Vídeo ${index + 1}` }));
}
