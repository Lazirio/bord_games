import { IsInt, IsOptional, IsString, Length, Min } from 'class-validator';

export class CreateGameDto {
  @IsInt()
  @Min(1)
  id: number;

  @IsString()
  @Length(2, 255)
  name: string;

  @IsOptional()
  @IsInt()
  yearPublished?: number;

  @IsInt()
  @Min(1)
  minPlayers: number;

  @IsInt()
  @Min(1)
  maxPlayers: number;

  @IsOptional()
  @IsInt()
  playTime?: number;

  @IsOptional()
  @IsInt()
  minAge?: number;
}
