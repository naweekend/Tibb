import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { containsPii, createApp } from '../server';

describe('Offline Clinical Server, Security Headers & Legacy AI API Removal', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(() => {
    server?.close();
  });

  it('retains PII pattern scrubber helper cleanly', () => {
    expect(containsPii('My CNIC is 61101-1234567-1')).toBe(true);
    expect(containsPii('Call me at 0300-1234567')).toBe(true);
    expect(containsPii('Call me at +923211234567')).toBe(true);
    expect(containsPii('Email patient@example.com')).toBe(true);
    expect(containsPii('Mild fever for 12 hours')).toBe(false);
  });

  it('serves /api/health in 100% offline rule-based mode with strict CSP & nosniff', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const csp = res.headers.get('content-security-policy') ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).toContain("connect-src 'self' data: blob:");
    expect(csp).not.toContain('aistudio');
    expect(res.headers.get('x-frame-options')).toBeNull();
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');

    const body = (await res.json()) as {
      status: string;
      service: string;
      mode: string;
      externalAiDependency: boolean;
    };
    expect(body.status).toBe('ok');
    expect(body.service).toBe('tibb-offline-clinical');
    expect(body.mode).toBe('OFFLINE_RULE_BASED');
    expect(body.externalAiDependency).toBe(false);
  });

  it('confirms all legacy cloud AI endpoints (/api/agent/*, /api/explain, /api/wellness/plan, /api/telemetry) are completely removed', async () => {
    const endpoints = [
      '/api/agent/chat',
      '/api/agent/triage',
      '/api/agent/transcribe',
      '/api/agent/tts',
      '/api/explain',
      '/api/wellness/plan',
      '/api/telemetry',
    ];

    for (const ep of endpoints) {
      const res = await fetch(`${baseUrl}${ep}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'test fever' }),
      });
      expect(res.status).toBe(404);
    }
  });
});
