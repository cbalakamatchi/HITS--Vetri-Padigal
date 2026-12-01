import { AvatarId } from '../types';

export interface CharacterAvatar {
  id: AvatarId;
  name: string;
  role: string;
  imagePath: string;
  accentBg: string;
}

export const CHARACTER_AVATARS: CharacterAvatar[] = [
  {
    id: 'tech_coder',
    name: 'Aarav',
    role: 'Tech Builder',
    imagePath: './src/assets/images/avatar_tech_coder_1796130361079.jpg',
    accentBg: 'bg-blue-50',
  },
  {
    id: 'science_explorer',
    name: 'Diya',
    role: 'Science Explorer',
    imagePath: './src/assets/images/avatar_science_explorer_1796130362238.jpg',
    accentBg: 'bg-emerald-50',
  },
  {
    id: 'math_strategist',
    name: 'Meera',
    role: 'Math Strategist',
    imagePath: './src/assets/images/avatar_math_strategist_1796130362248.jpg',
    accentBg: 'bg-amber-50',
  },
  {
    id: 'arts_scholar',
    name: 'Ananya',
    role: 'Literary Scholar',
    imagePath: './src/assets/images/avatar_arts_scholar_1796130362940.jpg',
    accentBg: 'bg-slate-100',
  },
  {
    id: 'captain_achiever',
    name: 'Riya',
    role: 'Honours Captain',
    imagePath: './src/assets/images/avatar_captain_achiever_1796130362438.jpg',
    accentBg: 'bg-indigo-50',
  },
];

export function getAvatarById(id?: string): CharacterAvatar {
  return (
    CHARACTER_AVATARS.find((a) => a.id === id) || CHARACTER_AVATARS[4]
  );
}
