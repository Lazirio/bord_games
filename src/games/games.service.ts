import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Game } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGameDto } from './dto/create-game.dto';
import { UpdateGameDto } from './dto/update-game.dto';
import { GameImportInput } from './interfaces/game-import.input';

@Injectable()
export class GamesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createGameDto: CreateGameDto): Promise<Game> {
    this.assertPlayerCounts(createGameDto.minPlayers, createGameDto.maxPlayers);
    try {
      return await this.prisma.game.create({ data: createGameDto });
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async findAll(pagination: PaginationQueryDto): Promise<Game[]> {
    const offset = pagination.offset ?? 0;
    const limit = pagination.limit ?? 50;

    return this.prisma.game.findMany({
      orderBy: { name: 'asc' },
      skip: offset,
      take: limit,
    });
  }

  async findOne(id: number): Promise<Game> {
    const game = await this.prisma.game.findUnique({ where: { id } });
    if (!game) {
      throw new NotFoundException(`Game with id ${id} not found`);
    }
    return game;
  }

  async update(id: number, updateGameDto: UpdateGameDto): Promise<Game> {
    if (
      updateGameDto.minPlayers !== undefined ||
      updateGameDto.maxPlayers !== undefined
    ) {
      const target = await this.findOne(id);
      const min = updateGameDto.minPlayers ?? target.minPlayers;
      const max = updateGameDto.maxPlayers ?? target.maxPlayers;
      this.assertPlayerCounts(min, max);
    }

    try {
      return await this.prisma.game.update({
        where: { id },
        data: updateGameDto,
      });
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async remove(id: number): Promise<void> {
    try {
      await this.prisma.game.delete({ where: { id } });
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async countGames(): Promise<number> {
    return this.prisma.game.count();
  }

  async bulkUpsert(games: GameImportInput[]): Promise<void> {
    if (!games.length) {
      return;
    }

    const operations = games.map((game) =>
      this.prisma.game.upsert({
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

    await this.prisma.$transaction(operations);
  }

  private assertPlayerCounts(minPlayers: number, maxPlayers: number): void {
    if (minPlayers > maxPlayers) {
      throw new BadRequestException(
        'minPlayers cannot be greater than maxPlayers',
      );
    }
  }

  private handleDatabaseError(error: unknown): never {
    if (error instanceof PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new BadRequestException(
          'A game with the same BGG id already exists',
        );
      }
      if (error.code === 'P2025') {
        throw new NotFoundException('Game not found');
      }
    }
    throw error;
  }
}