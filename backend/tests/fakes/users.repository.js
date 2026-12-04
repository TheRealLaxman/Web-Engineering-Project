import { InMemoryRepository } from '../../src/repositories/in-memory.repository.js';

// Fast, Docker-free repository for unit/integration tests.
export class InMemoryUsersRepository extends InMemoryRepository {
  async findByEmail(email) {
    return this.findOne((user) => user.email.toLowerCase() === email.toLowerCase());
  }

  async findByGithubId(githubId) {
    return this.findOne((user) => user.githubId === githubId);
  }
}
