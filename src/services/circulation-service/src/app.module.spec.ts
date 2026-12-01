import { HealthController } from './app.module';

describe('circulation-service health controller', () => {
  it('returns ok health metadata', () => {
    const controller = new HealthController();
    const result = controller.getHealth();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('circulation-service');
    expect(typeof result.timestamp).toBe('string');
  });
});
