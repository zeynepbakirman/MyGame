export enum GameStage {
  CHARACTER_SELECT = 'CHARACTER_SELECT',
  PUZZLE = 'PUZZLE',
  MEMORY_GAME = 'MEMORY_GAME', // <-- Bunu ekledik
  CELEBRATION = 'CELEBRATION',
}

export enum CharacterType {
  CAT = 'cat',
  DOG = 'dog',
  RABBIT = 'rabbit'
}

export interface Character {
  id: CharacterType | string;
  name: string;
  emoji: string;
  color: string;
  shadowColor: string;
  voiceName: string; // Gemini Voice Name
}

export interface PuzzleItem {
  id: string;
  type: 'fruit';
  name: string;
  value: number;
  emoji: string;
}

export interface DropZone {
  id: number; // 0, 1, 2 for the three slots
  expectedValue: number;
  currentValue: number | null;
  isCorrect: boolean | null; // null = not checked, true = correct, false = wrong
}