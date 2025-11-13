import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  validateUser(username: string, password: string) {
    if (username === 'marcel' && password === 'azerty') {
      return { username };
    }
    return null;
  }

  login(user: { username: string }) {
    const payload = { sub: user.username };
    return { access_token: this.jwtService.sign(payload) };
  }
}
