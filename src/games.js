// IDs are also save keys and paths. Keep them stable when renaming a game.
export const GAMES = [
  { id: 'serenity', name: 'Serenity Stream 3D', category: 'arcade', url: 'https://gee666.github.io/serenity-stream-3d/' },
  { id: 'bubbles', name: 'Bubble Shooter', category: 'puzzles' },
  { id: 'foxfire', name: 'Color Lines', category: 'puzzles' },
  { id: 'moonseed', name: '2048', category: 'puzzles' },
  { id: 'whalesong', name: 'Classic Tetris', category: 'arcade' },
  { id: 'chompers', name: 'Crocodile Run', category: 'arcade' },
  { id: 'sundunk', name: 'Basketball', category: 'arcade' },
  { id: 'keepsake', name: 'Jigsaw Puzzles', category: 'puzzles' },
  { id: 'harebell', name: 'Hare Runner', category: 'arcade' },
];

export function record(id, store) {
  const value = id === 'bubbles' ? store.get('wins')?.[0]?.s : store.get(id === 'keepsake' ? 'most' : 'best');
  if (!Number.isFinite(value) || value <= 0) return '';
  return id === 'keepsake' ? `${value} pieces` : `Best: ${value.toLocaleString()}`;
}
