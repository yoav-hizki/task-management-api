import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { Repository } from 'typeorm';
import { UserEntity } from '../db/entities/user.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

describe('UsersService', () => {
  let service: UsersService;
  let repository: Repository<UserEntity>;
  let configService: ConfigService;

  const mockRepository = {
    save: jest.fn(),
    findOne: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(UserEntity),
          useValue: mockRepository,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    repository = module.get<Repository<UserEntity>>(
      getRepositoryToken(UserEntity),
    );
    configService = module.get<ConfigService>(ConfigService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const newUser = {
      username: 'testuser',
      password: 'testpassword123',
    };

    it('should create a new user successfully', async () => {
      const hashedPassword = 'hashed_password';
      const savedUser = {
        id: 'uuid-123',
        username: newUser.username,
        passwordHash: hashedPassword,
      };

      mockConfigService.get.mockReturnValue({ bcryptSaltRounds: 10 });
      mockRepository.findOne.mockResolvedValue(null);
      (bcrypt.hashSync as jest.Mock).mockReturnValue(hashedPassword);
      mockRepository.save.mockResolvedValue(savedUser);

      const result = await service.create(newUser);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { username: newUser.username },
      });
      expect(bcrypt.hashSync).toHaveBeenCalledWith(newUser.password, 10);
      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          username: newUser.username,
          passwordHash: hashedPassword,
        }),
      );
      expect(result).toEqual({
        id: savedUser.id,
        username: savedUser.username,
      });
    });

    it('should throw ConflictException when user already exists', async () => {
      const existingUser = {
        id: 'uuid-456',
        username: newUser.username,
        passwordHash: 'existing_hash',
      };

      mockConfigService.get.mockReturnValue({ bcryptSaltRounds: 10 });
      mockRepository.findOne.mockResolvedValue(existingUser);

      await expect(service.create(newUser)).rejects.toThrow(ConflictException);
      await expect(service.create(newUser)).rejects.toThrow(
        `User '${newUser.username}' already registered`,
      );

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { username: newUser.username },
      });
      expect(mockRepository.save).not.toHaveBeenCalled();
    });

    it('should use configured bcrypt salt rounds', async () => {
      const customSaltRounds = 12;
      const hashedPassword = 'hashed_password';
      const savedUser = {
        id: 'uuid-789',
        username: newUser.username,
        passwordHash: hashedPassword,
      };

      // Create a new mock with custom salt rounds
      const customMockConfigService = {
        get: jest
          .fn()
          .mockReturnValue({ bcryptSaltRounds: customSaltRounds }),
      };

      // Create a new module with the custom config
      const customModule: TestingModule = await Test.createTestingModule({
        providers: [
          UsersService,
          {
            provide: getRepositoryToken(UserEntity),
            useValue: mockRepository,
          },
          {
            provide: ConfigService,
            useValue: customMockConfigService,
          },
        ],
      }).compile();

      const customService = customModule.get<UsersService>(UsersService);

      mockRepository.findOne.mockResolvedValue(null);
      (bcrypt.hashSync as jest.Mock).mockReturnValue(hashedPassword);
      mockRepository.save.mockResolvedValue(savedUser);

      await customService.create(newUser);

      expect(bcrypt.hashSync).toHaveBeenCalledWith(
        newUser.password,
        customSaltRounds,
      );
    });
  });

  describe('findByUserName', () => {
    it('should return user when found', async () => {
      const username = 'testuser';
      const foundUser = {
        id: 'uuid-123',
        username: username,
        passwordHash: 'hashed_password',
      };

      mockRepository.findOne.mockResolvedValue(foundUser);

      const result = await service.findByUserName(username);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { username },
      });
      expect(result).toEqual({
        id: foundUser.id,
        username: foundUser.username,
        password: foundUser.passwordHash,
      });
    });

    it('should return null when user not found', async () => {
      const username = 'nonexistent';

      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.findByUserName(username);

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { username },
      });
      expect(result).toBeNull();
    });
  });
});
