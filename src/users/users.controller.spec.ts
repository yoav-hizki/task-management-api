import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { UserDto } from './user.dto';

describe('UsersController', () => {
  let controller: UsersController;
  let service: UsersService;

  const mockUsersService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a user and return the response', async () => {
      const userDto: UserDto = {
        username: 'testuser',
        password: 'testpassword123',
      };

      const expectedResponse = {
        id: 'uuid-123',
        username: 'testuser',
      };

      mockUsersService.create.mockResolvedValue(expectedResponse);

      const result = await controller.create(userDto);

      expect(service.create).toHaveBeenCalledWith(userDto);
      expect(result).toEqual(expectedResponse);
    });

    it('should pass through validation errors', async () => {
      const invalidUser: UserDto = {
        username: '',
        password: '123',
      };

      const error = new Error('Validation failed');
      mockUsersService.create.mockRejectedValue(error);

      await expect(controller.create(invalidUser)).rejects.toThrow(error);
      expect(service.create).toHaveBeenCalledWith(invalidUser);
    });

    it('should pass through ConflictException from service', async () => {
      const userDto: UserDto = {
        username: 'existinguser',
        password: 'testpassword123',
      };

      const conflictError = new Error('User already registered');
      mockUsersService.create.mockRejectedValue(conflictError);

      await expect(controller.create(userDto)).rejects.toThrow(conflictError);
      expect(service.create).toHaveBeenCalledWith(userDto);
    });
  });
});
