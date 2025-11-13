import { IsString, Length } from "class-validator";

export class gamesDTO{
    @IsString({always: true})
    @Length(2,50, {message: "Veuillez saisir un name ayant une longueur comprise entre 2 et 50 charactères."})
    name: string
}