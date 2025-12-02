import { Character, CharacterType, PuzzleItem } from './types';

export const CHARACTERS: Character[] = [
  {
    id: CharacterType.CAT,
    name: 'Pamuk',
    emoji: '🐱',
    color: 'bg-orange-100',
    shadowColor: 'shadow-orange-300',
    voiceName: 'Puck'
  },
  {
    id: CharacterType.DOG,
    name: 'Karabaş',
    emoji: '🐶',
    color: 'bg-blue-100',
    shadowColor: 'shadow-blue-300',
    voiceName: 'Fenrir'
  },
  {
    id: CharacterType.RABBIT,
    name: 'Zıpzıp',
    emoji: '🐰',
    color: 'bg-pink-100',
    shadowColor: 'shadow-pink-300',
    voiceName: 'Kore'
  }
];

export const PUZZLE_ROWS = [
  { items: [{ emoji: '🦊' }, { emoji: '🐻' }, { emoji: '🦁' }], result: '7  8  4' },
  { items: [{ emoji: '🐨' }, { emoji: '🐼' }, { emoji: '🐸' }], result: '6  9  1' },
  { items: [{ emoji: '🐰' }, { emoji: '🐶' }, { emoji: '🐱' }], result: '2  5  3' },
  { items: [{ emoji: '🐯' }, { emoji: '🐮' }, { emoji: '🐷' }], result: '4  2  9' },
  { items: [{ emoji: '🐵' }, { emoji: '🐔' }, { emoji: '🐧' }], result: '1  3  5' },
];

// Hafıza oyunu için kullanılacak havuz (Buradan rastgele 3 tane seçilecek)
export const ANIMALS_FOR_MEMORY = [
    { id: 'lion', emoji: '🦁' },
    { id: 'elephant', emoji: '🐘' },
    { id: 'monkey', emoji: '🐒' },
    { id: 'penguin', emoji: '🐧' },
    { id: 'zebra', emoji: '🦓' },
    { id: 'giraffe', emoji: '🦒' },
    { id: 'fox', emoji: '🦊' },
    { id: 'koala', emoji: '🐨' }
];

// Eski koddan kalanlar (Hata vermemesi için tutabiliriz ama kullanılmıyor olabilir)
export const DRAGGABLE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const TARGET_SEQUENCE = [1, 2, 3];