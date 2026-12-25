import { HealthController } from './health.controller';

describe('notification-service health controller', () => {
  it('returns ok health metadata', () => {
    const controller = new HealthController();
    const result = controller.getHealth();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('notification-service');
    expect(typeof result.timestamp).toBe('string');
  });
});
