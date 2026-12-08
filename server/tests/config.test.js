/**
 * Configuration and mail-provider selection.
 *
 * Safety: every loadConfig() call receives an explicit plain object (never process.env, which dotenv fills from the
 * real server/.env), and containers always get an in-memory provider. Graph providers are only constructed and
 * inspected here: nothing signs in to Microsoft or sends an email (tests/graph.test.js covers sending with a fake).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { buildMailConfig } from '../src/config/mail.config.js';
import { createContainer } from '../src/container.js';
import { ConsoleMailProvider, createMailProvider, GraphMailProvider } from '../src/repositories/providers/index.js';
import { MemoryMailProvider } from './helpers.js';

const SERVER_DIR = fileURLToPath(new URL('..', import.meta.url));
const ROOT_DIR = path.resolve(SERVER_DIR, '..');
const readText = (...segments) => readFileSync(path.join(...segments), 'utf8');

/** Admin inbox while testing (Gmail), and the Microsoft 365 mailbox that sends every email. */
const TEST_ADMIN = 'it.support.enexio@gmail.com';
const LIVE_ADMIN = 'sales@alpha4infra.com';
const FROM_NAME = 'Alphafour Infrastructure Pvt. Ltd.';
const SECRET_KEYS = ['MS365_CLIENT_SECRET'];
const APP = {
  MS365_TENANT_ID: '00000000-0000-0000-0000-000000000000',
  MS365_CLIENT_ID: '11111111-1111-1111-1111-111111111111',
  MS365_CLIENT_SECRET: 'dummy-client-secret',
};

/** Testing setup: Graph sends as sales@alpha4infra.com, admin notifications go to the Gmail test inbox. */
const testingEnv = (overrides = {}) => ({
  NODE_ENV: 'test',
  MAIL_PROVIDER: 'graph',
  ...APP,
  MAIL_FROM_ADDRESS: LIVE_ADMIN,
  MAIL_TEAM_TO: TEST_ADMIN,
  ...overrides,
});

/** Live setup: sales@alpha4infra.com sends and receives. */
const liveEnv = (overrides = {}) => ({
  NODE_ENV: 'test',
  MAIL_PROVIDER: 'graph',
  ...APP,
  MAIL_FROM_ADDRESS: LIVE_ADMIN,
  MAIL_TEAM_TO: LIVE_ADMIN,
  ...overrides,
});

/** loadConfig must refuse to start, and the message must name what to fix. */
function assertConfigError(env, ...patterns) {
  assert.throws(
    () => loadConfig(env),
    (error) => {
      assert.match(error.message, /^Invalid environment configuration:/);
      for (const pattern of patterns) assert.match(error.message, pattern);
      return true;
    },
    `loadConfig accepted a configuration it should reject (expected ${patterns.join(', ')})`,
  );
}

/** pino-compatible stand-in that records warnings instead of printing them. */
function recordingLogger() {
  const logger = {
    warnings: [],
    child: () => logger,
    warn: (...args) => logger.warnings.push(args.filter((arg) => typeof arg === 'string').join(' ')),
    trace: () => {},
    debug: () => {},
    info: () => {},
    error: () => {},
    fatal: () => {},
  };
  return logger;
}

/** Builds the provider the factory selects, hands it to `fn`, then closes it. */
async function withProvider(mailConfig, fn) {
  const logger = recordingLogger();
  const provider = createMailProvider(mailConfig, { logger });
  try {
    return await fn(provider, logger);
  } finally {
    await provider.close();
  }
}

/** Express app wired to an in-memory provider, exactly like tests/helpers.js but with a chosen configuration. */
function appFor(env) {
  const config = loadConfig(env);
  const provider = new MemoryMailProvider();
  const container = createContainer(config, { mailProvider: provider });
  return {
    app: createApp(container),
    config,
    provider,
    whenIdle: () => container.services.mailService.whenIdle(5_000),
  };
}

/** The browser's CORS preflight before the website POSTs a form as JSON. */
const preflight = (app, origin) =>
  request(app)
    .options('/api/enquiries')
    .set('Origin', origin)
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'content-type');

describe('loadConfig: Microsoft Graph (MAIL_PROVIDER=graph)', () => {
  it('sends as MAIL_FROM_ADDRESS, signed in with the MS365_* app values, under the company name', () => {
    const { mail, brand } = loadConfig(testingEnv());
    assert.equal(mail.provider, 'graph');
    assert.deepEqual(mail.from, { name: FROM_NAME, address: LIVE_ADMIN });
    assert.deepEqual(mail.graph, {
      tenantId: APP.MS365_TENANT_ID,
      clientId: APP.MS365_CLIENT_ID,
      clientSecret: APP.MS365_CLIENT_SECRET,
      sender: LIVE_ADMIN,
    });
    assert.deepEqual(mail.teamTo, [TEST_ADMIN]);
    assert.deepEqual(mail.teamCc, []);
    assert.equal(mail.replyTo, LIVE_ADMIN, 'MAIL_REPLY_TO falls back to MAIL_FROM_ADDRESS');
    assert.equal(brand.name, FROM_NAME, 'emails name the company as MAIL_FROM_NAME');
    assert.equal(brand.email, LIVE_ADMIN, 'BRAND_EMAIL falls back to MAIL_FROM_ADDRESS');
  });

  it('picks graph when the Entra app is configured, console otherwise, and an explicit MAIL_PROVIDER wins', () => {
    const { MAIL_PROVIDER: _omitted, ...withoutProvider } = testingEnv();
    assert.equal(loadConfig(withoutProvider).mail.provider, 'graph');
    assert.equal(loadConfig({ NODE_ENV: 'test' }).mail.provider, 'console');
    assert.equal(loadConfig(testingEnv({ MAIL_PROVIDER: 'console' })).mail.provider, 'console');
  });

  it('treats an empty MAIL_PROVIDER as "auto-detect", as .env.example documents', () => {
    assert.match(
      readText(SERVER_DIR, '.env.example'),
      /If empty: "graph" when MS365_CLIENT_ID is set, otherwise "console"/,
    );
    assert.equal(loadConfig(testingEnv({ MAIL_PROVIDER: '' })).mail.provider, 'graph');
    assert.equal(loadConfig({ NODE_ENV: 'test', MAIL_PROVIDER: '' }).mail.provider, 'console');
  });

  it('requires MS365_TENANT_ID, MS365_CLIENT_ID and MS365_CLIENT_SECRET', () => {
    const keys = Object.keys(APP);
    assertConfigError(
      { NODE_ENV: 'test', MAIL_PROVIDER: 'graph' },
      ...keys.map((key) => new RegExp(`${key}: .*required for Microsoft Graph`)),
    );
    for (const key of keys) {
      assertConfigError(testingEnv({ [key]: '' }), new RegExp(`${key}: .*required`));
      assertConfigError(testingEnv({ [key]: '   ' }), new RegExp(`${key}: .*required`));
    }
  });

  it('refuses the removed SMTP providers with a message that says to use graph', () => {
    for (const MAIL_PROVIDER of ['smtp', 'office365']) {
      assertConfigError(
        testingEnv({ MAIL_PROVIDER }),
        new RegExp(`MAIL_PROVIDER: "${MAIL_PROVIDER}" is not available: use graph`),
        /SMTP sending was removed/,
      );
    }
  });

  it('ignores SMTP settings left over from the Gmail setup', () => {
    const config = loadConfig(
      testingEnv({
        SMTP_HOST: 'smtp.gmail.com',
        SMTP_USER: TEST_ADMIN,
        SMTP_PASS: 'x',
        MS365_SENDER: 'old@example.com',
      }),
    );
    assert.equal(config.mail.provider, 'graph');
    assert.equal(config.mail.graph.sender, LIVE_ADMIN, 'only MAIL_FROM_ADDRESS names the sending mailbox');
    assert.ok(!('smtp' in config.mail));
  });

  it('rejects a MAIL_FROM_ADDRESS that is not an email address (Graph sends every email as it)', () => {
    assertConfigError(testingEnv({ MAIL_FROM_ADDRESS: 'sales' }), /MAIL_FROM_ADDRESS/);
  });
});

describe('loadConfig: admin recipients (MAIL_TEAM_TO / MAIL_TEAM_CC)', () => {
  it('accepts comma-separated admin lists, ignoring stray whitespace and empty entries', () => {
    const { mail } = loadConfig(
      testingEnv({ MAIL_TEAM_TO: `  ${TEST_ADMIN} ,${LIVE_ADMIN},  `, MAIL_TEAM_CC: ' directors@example.com , , ' }),
    );
    assert.deepEqual(mail.teamTo, [TEST_ADMIN, LIVE_ADMIN]);
    assert.deepEqual(mail.teamCc, ['directors@example.com']);
  });

  it('falls back to MAIL_FROM_ADDRESS when MAIL_TEAM_TO is missing, empty or only separators', () => {
    for (const MAIL_TEAM_TO of [undefined, '', '   ', ' , ']) {
      const { mail } = loadConfig({ NODE_ENV: 'test', MAIL_FROM_ADDRESS: LIVE_ADMIN, MAIL_TEAM_TO });
      assert.deepEqual(mail.teamTo, [LIVE_ADMIN], `MAIL_TEAM_TO=${JSON.stringify(MAIL_TEAM_TO)}`);
    }
    assert.deepEqual(loadConfig({ NODE_ENV: 'test' }).mail.teamTo, [LIVE_ADMIN], 'built-in default sender');
  });

  it('rejects invalid admin, reply-to and footer addresses at startup, naming the variable', () => {
    const cases = [
      ['MAIL_TEAM_TO', 'it.support.enexio@gmail', /MAIL_TEAM_TO: .*"it\.support\.enexio@gmail".* valid email/],
      ['MAIL_TEAM_TO', `${TEST_ADMIN};${LIVE_ADMIN}`, /MAIL_TEAM_TO: .*separate several addresses with commas/],
      ['MAIL_TEAM_TO', `${TEST_ADMIN}, sales`, /MAIL_TEAM_TO: .*"sales".* valid email/],
      ['MAIL_TEAM_CC', 'directors', /MAIL_TEAM_CC: .*"directors".* valid email/],
      ['MAIL_REPLY_TO', 'sales at alpha4infra.com', /MAIL_REPLY_TO: .*valid email/],
      ['BRAND_EMAIL', 'sales@', /BRAND_EMAIL: .*valid email/],
    ];
    for (const [key, value, pattern] of cases) assertConfigError(testingEnv({ [key]: value }), pattern);

    // Every problem is listed at once, so the whole .env can be fixed in one go.
    assertConfigError(
      testingEnv({ MAIL_TEAM_TO: 'a', MAIL_TEAM_CC: 'b', MAIL_REPLY_TO: 'c', BRAND_EMAIL: 'd' }),
      /MAIL_TEAM_TO:/,
      /MAIL_TEAM_CC:/,
      /MAIL_REPLY_TO:/,
      /BRAND_EMAIL:/,
    );
  });
});

describe('loadConfig: brand details shown in email footers', () => {
  it('the company name defaults to "Alphafour Infrastructure Pvt. Ltd." and MAIL_FROM_NAME can change it', () => {
    assert.equal(loadConfig({ NODE_ENV: 'test' }).brand.name, FROM_NAME);
    assert.equal(loadConfig({ NODE_ENV: 'test' }).mail.from.name, FROM_NAME);
    assert.equal(loadConfig({ NODE_ENV: 'test', MAIL_FROM_NAME: 'Alphafour' }).brand.name, 'Alphafour');
  });

  it('BRAND_EMAIL decouples the footer contact from the sending mailbox and defaults to MAIL_FROM_ADDRESS', () => {
    const decoupled = loadConfig(testingEnv({ BRAND_EMAIL: ' info@alpha4infra.com  ' }));
    assert.equal(decoupled.brand.email, 'info@alpha4infra.com');
    assert.equal(decoupled.mail.from.address, LIVE_ADMIN, 'sales@ still sends');
    for (const BRAND_EMAIL of [undefined, '', '   ']) {
      assert.equal(
        loadConfig(testingEnv({ BRAND_EMAIL })).brand.email,
        LIVE_ADMIN,
        `BRAND_EMAIL=${JSON.stringify(BRAND_EMAIL)}`,
      );
    }
  });

  it('BRAND_PHONE_ALT is optional: blank means no second number, values are trimmed', () => {
    assert.equal(loadConfig({ NODE_ENV: 'test' }).brand.phone, '+91 94443 14567');
    assert.equal(loadConfig({ NODE_ENV: 'test' }).brand.phoneAlt, undefined);
    assert.equal(loadConfig({ NODE_ENV: 'test', BRAND_PHONE_ALT: '   ' }).brand.phoneAlt, undefined);
    assert.equal(
      loadConfig({ NODE_ENV: 'test', BRAND_PHONE_ALT: ' +91 94442 54567 ' }).brand.phoneAlt,
      '+91 94442 54567',
    );
  });
});

describe('loadConfig: production safety', () => {
  it('refuses the console provider in production, whether chosen explicitly or by default', () => {
    const message = /MAIL_PROVIDER: .*graph in production/;
    assertConfigError({ NODE_ENV: 'production' }, message);
    assertConfigError({ NODE_ENV: 'production', MAIL_PROVIDER: 'console' }, message);
  });

  it('accepts Graph in production, explicit or auto-detected from the Entra app', () => {
    const config = loadConfig(liveEnv({ NODE_ENV: 'production', LOG_LEVEL: 'warn' }));
    assert.equal(config.isProduction, true);
    assert.equal(config.mail.provider, 'graph');
    assert.equal(config.logLevel, 'warn');
    assert.equal(loadConfig({ NODE_ENV: 'production', ...APP }).mail.provider, 'graph');
  });
});

describe('loadConfig: runtime defaults and CORS for the website', () => {
  const VITE_CONFIG = path.join(ROOT_DIR, 'client', 'vite.config.js');
  it(
    'defaults match the website dev setup: API on the Vite proxy target, CLIENT_URL/CORS on the Vite port',
    { skip: existsSync(VITE_CONFIG) ? false : 'client/ is not present next to server/' },
    () => {
      const vite = readFileSync(VITE_CONFIG, 'utf8');
      const vitePort = Number(vite.match(/server:\s*{[^}]*?port:\s*(\d+)/)?.[1]);
      const proxyTarget = vite.match(/API_PROXY_TARGET\s*\|\|\s*'([^']+)'/)?.[1];
      assert.ok(vitePort > 0 && proxyTarget, 'could not read the dev port / proxy target from client/vite.config.js');
      assert.equal(dotenv.parse(readText(ROOT_DIR, 'client', '.env.example')).API_PROXY_TARGET, proxyTarget);

      const config = loadConfig({ NODE_ENV: 'test' });
      assert.equal(`http://localhost:${config.port}`, proxyTarget);
      assert.equal(config.clientUrl, `http://localhost:${vitePort}`);
      assert.equal(config.brand.siteUrl, `http://localhost:${vitePort}`);
      assert.deepEqual(config.corsOrigins, [`http://localhost:${vitePort}`]);
    },
  );

  it('CORS_ORIGINS replaces the CLIENT_URL default and only listed origins pass the browser preflight', async () => {
    const { app, config } = appFor({
      NODE_ENV: 'test',
      CLIENT_URL: 'https://alpha4infra.com',
      CORS_ORIGINS: ' https://alpha4infra.com , https://www.alpha4infra.com ',
    });
    assert.deepEqual(config.corsOrigins, ['https://alpha4infra.com', 'https://www.alpha4infra.com']);
    const allowed = await preflight(app, 'https://www.alpha4infra.com');
    assert.equal(allowed.headers['access-control-allow-origin'], 'https://www.alpha4infra.com');
    const refused = await preflight(app, 'https://evil.example');
    assert.equal(refused.headers['access-control-allow-origin'], undefined);
  });

  it('a CLIENT_URL with a trailing slash still lets the website through CORS', async () => {
    const { app, config } = appFor({ NODE_ENV: 'test', CLIENT_URL: 'https://alpha4infra.com/' });
    assert.equal(config.clientUrl, 'https://alpha4infra.com', 'email links drop the slash');
    const res = await preflight(app, 'https://alpha4infra.com');
    assert.equal(
      res.headers['access-control-allow-origin'],
      'https://alpha4infra.com',
      'browsers send Origin without a trailing slash, so the website must still be allowed',
    );
  });
});

describe('buildMailConfig', () => {
  it('auto-detects the transport and retries each email 3 times with a 500 ms base backoff (5 ms under test)', () => {
    const env = {
      NODE_ENV: 'production',
      ...APP,
      MAIL_FROM_NAME: FROM_NAME,
      MAIL_FROM_ADDRESS: LIVE_ADMIN,
      MAIL_TEAM_TO: [],
      MAIL_TEAM_CC: [],
      MAIL_VERIFY_ON_STARTUP: true,
      MAIL_PREVIEW_DIR: '.mail-previews',
    };
    const mail = buildMailConfig(env);
    assert.equal(mail.provider, 'graph');
    assert.deepEqual(mail.teamTo, [LIVE_ADMIN]);
    assert.deepEqual(mail.retry, { attempts: 3, baseDelayMs: 500 });
    assert.deepEqual(buildMailConfig({ ...env, NODE_ENV: 'test' }).retry, { attempts: 3, baseDelayMs: 5 });
    assert.equal(buildMailConfig({ ...env, MS365_CLIENT_ID: undefined }).provider, 'console');
  });
});

describe('createMailProvider', () => {
  it('returns the provider named by MAIL_PROVIDER', async () => {
    const cases = [
      [{ NODE_ENV: 'test' }, ConsoleMailProvider, 'console'],
      [testingEnv(), GraphMailProvider, 'graph'],
    ];
    for (const [env, Provider, name] of cases) {
      await withProvider(loadConfig(env).mail, async (provider) => {
        assert.ok(provider instanceof Provider, `${name} should build a ${Provider.name}`);
        assert.equal(provider.name, name);
      });
    }
    const previews = loadConfig({ NODE_ENV: 'test', MAIL_PREVIEW_DIR: 'tmp/mail-previews' }).mail;
    await withProvider(previews, async (provider) => {
      assert.equal(provider.previewDir, path.resolve('tmp/mail-previews'));
    });
  });

  it('the Graph provider sends through the MAIL_FROM_ADDRESS mailbox, whatever the admin inbox is', async () => {
    await withProvider(loadConfig(testingEnv()).mail, async (provider, logger) => {
      assert.equal(provider.endpoint, 'https://graph.microsoft.com/v1.0/users/sales%40alpha4infra.com/sendMail');
      assert.equal(provider.msalClient, null, 'nothing signs in until the first email or verify()');
      assert.deepEqual(logger.warnings, []);
    });
  });
});

describe('configuration files', () => {
  const EXAMPLE = path.join(SERVER_DIR, '.env.example');
  const LOCAL_ENV = path.join(SERVER_DIR, '.env');

  it('server/.env.example parses and validates as the safe development setup', () => {
    const example = dotenv.parse(readFileSync(EXAMPLE, 'utf8'));
    const config = loadConfig({ ...example });
    const defaults = loadConfig({ NODE_ENV: example.NODE_ENV });
    assert.equal(config.mail.provider, 'console', 'copying .env.example must not send real email');
    assert.equal(config.port, defaults.port);
    assert.equal(config.clientUrl, defaults.clientUrl);
    assert.deepEqual(config.corsOrigins, defaults.corsOrigins);
    assert.ok(config.mail.teamTo.length > 0);
    assert.equal(config.mail.from.name, FROM_NAME);
  });

  it('server/.env.example lists no SMTP settings and contains no client secret, not even in comments', () => {
    const text = readFileSync(EXAMPLE, 'utf8');
    const example = dotenv.parse(text);
    assert.deepEqual(
      Object.keys(example).filter((key) => /^SMTP_|^MS365_(AUTH|HOST|PORT|USER|PASSWORD|SENDER)$/.test(key)),
      [],
    );
    for (const key of SECRET_KEYS) {
      assert.ok(key in example, `${key} should be listed so people know to set it in .env`);
      assert.ok(example[key] === '', `${key} in .env.example must be empty (value <redacted>)`);
    }
    const leaks = text
      .split(/\r?\n/)
      .map((line, index) => ({ line, number: index + 1 }))
      .filter(({ line }) => /\bMS365_CLIENT_SECRET[ \t]*=[ \t]*[^\s#]/.test(line))
      .map(({ number }) => number);
    assert.deepEqual(leaks, [], 'line numbers that assign a value to a secret (values <redacted>)');
  });

  it('the go-live settings described in .env.example validate for production', () => {
    const text = readFileSync(EXAMPLE, 'utf8');
    assert.match(text, /MAIL_PROVIDER=graph/, 'documents the switch to Graph');

    const config = loadConfig({
      ...dotenv.parse(text),
      NODE_ENV: 'production',
      CLIENT_URL: 'https://alpha4infra.com',
      CORS_ORIGINS: 'https://alpha4infra.com,https://www.alpha4infra.com',
      MAIL_PROVIDER: 'graph',
      MAIL_FROM_ADDRESS: LIVE_ADMIN,
      MAIL_TEAM_TO: LIVE_ADMIN,
      MAIL_REPLY_TO: LIVE_ADMIN,
      ...APP,
    });
    assert.equal(config.mail.provider, 'graph');
    assert.deepEqual(config.mail.teamTo, [LIVE_ADMIN]);
    assert.deepEqual(config.mail.from, { name: FROM_NAME, address: LIVE_ADMIN });
    assert.equal(config.mail.replyTo, LIVE_ADMIN);
    assert.equal(config.mail.graph.sender, LIVE_ADMIN);
    assert.equal(config.brand.email, LIVE_ADMIN);
  });

  it(
    'server/.env (local, gitignored) validates',
    { skip: existsSync(LOCAL_ENV) ? false : 'server/.env is not present (it is local and gitignored)' },
    () => {
      const local = dotenv.parse(readFileSync(LOCAL_ENV, 'utf8'));
      const secrets = SECRET_KEYS.map((key) => local[key]).filter(Boolean);
      const redact = (text) =>
        secrets.reduce((result, secret) => result.split(secret).join('<redacted>'), String(text));

      let config;
      try {
        config = loadConfig({ ...local });
      } catch (error) {
        assert.fail(redact(error.message));
      }
      assert.ok(config.mail.teamTo.length > 0, 'admin notifications need at least one recipient');
      if (config.mail.provider === 'graph') {
        assert.ok(
          !/@gmail\.com$/i.test(config.mail.from.address),
          'Graph sends as a Microsoft 365 mailbox, so MAIL_FROM_ADDRESS cannot be a Gmail address',
        );
      }
    },
  );

  it('git ignores server/.env (it holds real credentials) but keeps .env.example', () => {
    const rules = readText(ROOT_DIR, '.gitignore')
      .split(/\r?\n/)
      .map((line) => line.trim());
    assert.ok(
      rules.some((rule) => ['.env', '*.env', '**/.env', 'server/.env', '/server/.env'].includes(rule)),
      '.gitignore must ignore .env',
    );
    const ignoresExample = rules.some((rule) => ['.env.*', '*.example', '.env.example'].includes(rule));
    assert.ok(!ignoresExample || rules.includes('!.env.example'), '.env.example must stay committed');
  });
});

describe('end to end: a website enquiry under each mailbox configuration', () => {
  const websiteEnquiry = {
    name: 'Aarav Mehta',
    email: 'aarav.mehta@example.com',
    phone: '+91 98200 12345',
    residence: 'Not sure yet',
    budget: '₹5 – 10 Cr',
    message: 'We are looking for a 4 BHK in Chennai. Please call me this week.',
    consent: true,
    source: 'website/enquiry',
  };
  const footerContact = `+91 94443 14567 · +91 94442 54567 · ${LIVE_ADMIN}`;
  const scenarios = [
    {
      title: 'testing: admin inbox it.support.enexio@gmail.com',
      env: testingEnv({
        MAIL_TEAM_CC: 'directors@example.com',
        MAIL_REPLY_TO: LIVE_ADMIN,
        BRAND_PHONE_ALT: '+91 94442 54567',
      }),
      admin: TEST_ADMIN,
      cc: ['directors@example.com'],
    },
    {
      title: 'live: admin inbox sales@alpha4infra.com',
      env: liveEnv({ BRAND_PHONE_ALT: '+91 94442 54567' }),
      admin: LIVE_ADMIN,
      cc: undefined,
    },
  ];

  for (const scenario of scenarios) {
    it(`${scenario.title}: the admin and the visitor each receive an email from sales@alpha4infra.com`, async () => {
      const { app, provider, whenIdle } = appFor(scenario.env);
      await request(app).post('/api/enquiries').send(websiteEnquiry).expect(201);
      await whenIdle();

      assert.equal(provider.sent.length, 2, 'one email to the admin, one to the visitor');
      const [admin, visitor] = provider.sent;
      assert.deepEqual(admin.to, [scenario.admin]);
      assert.deepEqual(admin.cc, scenario.cc);
      assert.equal(admin.replyTo, websiteEnquiry.email, 'the admin replies straight to the visitor');
      assert.equal(visitor.to, websiteEnquiry.email);
      assert.equal(visitor.cc, undefined, 'MAIL_TEAM_CC copies the admin notification only');
      assert.equal(visitor.replyTo, LIVE_ADMIN, "the visitor's replies reach the sales mailbox");
      for (const email of [admin, visitor]) {
        assert.deepEqual(email.from, { name: FROM_NAME, address: LIVE_ADMIN });
        assert.ok(email.html.includes(`mailto:${LIVE_ADMIN}`), 'footer contact comes from BRAND_EMAIL');
        assert.ok(email.html.includes('+91 94442 54567'), 'footer shows BRAND_PHONE_ALT');
        assert.ok(email.html.includes(`${FROM_NAME} &middot; All rights reserved`), 'no double full stop after "Ltd."');
        assert.ok(email.text.includes(footerContact), 'plain-text footer lists both numbers and the contact email');
      }
    });
  }
});
