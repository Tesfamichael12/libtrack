import { HealthController } from './health.controller';

describe('auth-service health controller', () => {
  it('returns ok health metadata', () => {
    const controller = new HealthController();
    const result = controller.getHealth();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('auth-service');
    expect(typeof result.timestamp).toBe('string');
  });
});
