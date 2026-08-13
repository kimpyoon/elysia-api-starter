if (!Bun.env.JWT_SECRET) Bun.env.JWT_SECRET = 'unit-test-jwt-secret-that-is-at-least-32-characters'
if (!Bun.env.LOG_LEVEL) Bun.env.LOG_LEVEL = 'fatal'
