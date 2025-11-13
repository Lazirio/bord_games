import { config as loadEnv } from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { importGamesFromCsv } from './dataset/dataset-importer';

loadEnv();

async function bootstrap() {
  const prisma = new PrismaClient();

  try {
    const datasetPath =
      process.env.DATASET_PATH ??
      resolve(process.cwd(), '../data/bgg_dataset.csv');

    if (!existsSync(datasetPath)) {
      throw new Error(
        `Dataset not found at ${datasetPath}. Set DATASET_PATH to a valid CSV file.`,
      );
    }

    const hasData = await prisma.game.count();
    const force = process.env.FORCE_IMPORT === 'true';
    if (hasData > 0 && !force) {
      console.log('Games table already contains data. Aborting import.');
      return;
    }

    if (force) {
      console.log('FORCE_IMPORT=true — deleting all existing games before import');
      await prisma.game.deleteMany();
    }

    const batchSize = parseInt(process.env.SEED_BATCH_SIZE ?? '500', 10);
    const imported = await importGamesFromCsv(
      datasetPath,
      batchSize,
      async (batch) => {
        const operations = batch.map((game) =>
          prisma.game.upsert({
            where: { id: game.bggId },
            update: {
              name: game.name,
              yearPublished: game.yearPublished,
              minPlayers: game.minPlayers,
              maxPlayers: game.maxPlayers,
              playTime: game.playTime,
              minAge: game.minAge,
            },
            create: {
              id: game.bggId,
              name: game.name,
              yearPublished: game.yearPublished,
              minPlayers: game.minPlayers,
              maxPlayers: game.maxPlayers,
              playTime: game.playTime,
              minAge: game.minAge,
            },
          }),
        );

        await prisma.$transaction(operations);
      },
    );

    console.log(`Imported ${imported} games from ${datasetPath}`);
  } finally {
    await prisma.$disconnect();
  }
}

bootstrap().catch((error) => {
  console.error('Failed to import dataset', error);
  process.exitCode = 1;
});