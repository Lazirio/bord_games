import { createReadStream } from 'fs';
import * as readline from 'readline';
import { GameImportInput } from '../games/interfaces/game-import.input';

function parseIntOrNull(v: string | undefined): number | null {
  if (!v) return null;
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? null : n;
}

export async function importGamesFromCsv(
  filePath: string,
  batchSize = 500,
  onBatch: (batch: GameImportInput[]) => Promise<void>,
): Promise<number> {
  const stream = createReadStream(filePath, { encoding: 'utf8' });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let header: string[] | null = null;
  let count = 0;
  let batch: GameImportInput[] = [];

  for await (const line of rl) {
    if (!header) {
      header = line.split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
      continue;
    }

    if (!line.trim()) continue;
    const cols = line.split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
    const row: Record<string, string> = {};
    for (let i = 0; i < header.length; i++) {
      row[header[i]] = cols[i] ?? '';
    }

    // CSV columns: ID, Name, Year Published, Min Players, Max Players, Play Time, Min Age
    const bggId = parseIntOrNull(row['ID']);
    const name = row['Name'] ?? 'Unknown';
    const yearPublished = parseIntOrNull(row['Year Published']);
    const minPlayers = parseIntOrNull(row['Min Players']) ?? 1;
    const maxPlayers = parseIntOrNull(row['Max Players']) ?? minPlayers;
    const playTime = parseIntOrNull(row['Play Time']);
    const minAge = parseIntOrNull(row['Min Age']);

    const item: GameImportInput = {
      bggId: bggId ?? Math.floor(Math.random() * 1_000_000),
      name,
      yearPublished,
      minPlayers,
      maxPlayers,
      playTime,
      minAge,
    };

    batch.push(item);
    if (batch.length >= batchSize) {
      await onBatch(batch);
      count += batch.length;
      batch = [];
    }
  }

  if (batch.length) {
    await onBatch(batch);
    count += batch.length;
  }

  return count;
}
