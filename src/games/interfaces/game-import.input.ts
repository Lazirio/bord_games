export interface GameImportInput {
  bggId: number;
  name: string;
  yearPublished?: number | null;
  minPlayers: number;
  maxPlayers: number;
  playTime?: number | null;
  minAge?: number | null;
}
