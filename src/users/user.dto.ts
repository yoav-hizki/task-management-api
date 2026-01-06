import { IsString, IsNotEmpty, MinLength } from 'class-validator';

export class UserDto {
  id?: string;

  @IsString()
  @IsNotEmpty()
  username!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password!: string;
}

export interface CreateUserResponse {
  id: string;
  username: string;
}
