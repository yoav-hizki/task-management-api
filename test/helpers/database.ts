import { DataSource } from 'typeorm';
import { UserEntity } from '../../src/db/entities/user.entity';
import { TaskEntity } from '../../src/db/entities/task.entity';

export async function createTestDataSource(): Promise<DataSource> {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5433', 10),
    username: process.env.DB_USERNAME || 'testuser',
    password: process.env.DB_PASSWORD || 'testpass',
    database: process.env.DB_NAME || 'task_management_api_test',
    entities: [UserEntity, TaskEntity],
    synchronize: false,
  });

  await dataSource.initialize();
  return dataSource;
}

export async function cleanDatabase(dataSource: DataSource): Promise<void> {
  // Clean all tables in reverse order of dependencies
  const queryRunner = dataSource.createQueryRunner();

  try {
    await queryRunner.connect();
    await queryRunner.startTransaction();

    // Delete from tables that have foreign keys first
    await queryRunner.query('DELETE FROM task');
    await queryRunner.query('DELETE FROM "user"');

    await queryRunner.commitTransaction();
  } catch (error) {
    await queryRunner.rollbackTransaction();
    throw error;
  } finally {
    await queryRunner.release();
  }
}

export async function closeTestDataSource(
  dataSource: DataSource,
): Promise<void> {
  if (dataSource && dataSource.isInitialized) {
    await dataSource.destroy();
  }
}
