import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { PrismaService } from '../database/prisma.service';

describe('AuthService (Isolated Unit Tests)', () => {
  let service: AuthService;
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  const mockJwt = { signAsync: jest.fn().mockResolvedValue('mock-jwt-token') };
  const mockConfig = { get: jest.fn().mockReturnValue('test-secret') };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('rejects duplicate email registration with ConflictException', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'dup@test.com' });
    await expect(
      service.register({ fullName: 'Test', email: 'dup@test.com', password: 'Password123!' }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects invalid password with UnauthorizedException', async () => {
    const hash = await bcrypt.hash('CorrectPass123!', 10);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'user@test.com',
      passwordHash: hash,
      role: 'USER',
    });

    await expect(
      service.login({ email: 'user@test.com', password: 'WrongPassword' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('issues tokens cleanly on valid credentials', async () => {
    const hash = await bcrypt.hash('CorrectPass123!', 10);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      fullName: 'User',
      email: 'user@test.com',
      passwordHash: hash,
      role: 'USER',
    });
    mockPrisma.user.update.mockResolvedValue({});

    const res = await service.login({ email: 'user@test.com', password: 'CorrectPass123!' });
    expect(res.tokens.accessToken).toBe('mock-jwt-token');
    expect(res.user.email).toBe('user@test.com');
  });
});
