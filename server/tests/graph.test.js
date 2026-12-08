/**
 * Microsoft Graph provider (MAIL_PROVIDER=graph).
 *
 * Safety: nothing here reaches Microsoft. Each provider gets a fake MSAL client (no sign-in) and a fake fetch
 * that records the sendMail requests and answers the way Graph does.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { createContainer } from '../src/container.js';
import { GraphMailProvider } from '../src/repositories/providers/index.js';
import { addDays, todayInIST } from '../src/utils/time.js';

const SENDER = 'sales@alpha4infra.com';
const ADMIN = 'it.support.enexio@gmail.com';
const FROM_NAME = 'Alphafour Infrastructure Pvt. Ltd.';
const SEND_URL = 'https://graph.microsoft.com/v1.0/users/sales%40alpha4infra.com/sendMail';
const LOGO = readFileSync(new URL('../src/assets/mail-logo.png', import.meta.url));

/** sales@alpha4infra.com sends; admin notifications go to the test inbox. MAIL_FROM_NAME keeps its default. */
const graphEnv = (overrides = {}) => ({
  NODE_ENV: 'test',
  MAIL_PROVIDER: 'graph',
  MAIL_FROM_ADDRESS: SENDER,
  MAIL_TEAM_TO: ADMIN,
  MAIL_REPLY_TO: SENDER,
  MS365_TENANT_ID: '00000000-0000-0000-0000-000000000000',
  MS365_CLIENT_ID: '11111111-1111-1111-1111-111111111111',
  MS365_CLIENT_SECRET: 'dummy-client-secret',
  ...overrides,
});

const visitor = { name: 'Aarav Mehta', email: 'aarav@example.com', phone: '+91 98200 12345', consent: true };
const FORMS = [
  [
    'enquiry',
    '/api/enquiries',
    { ...visitor, residence: 'Alphafour Altitude', message: 'Please share pricing and availability.' },
  ],
  ['site visit', '/api/enquiries/site-visit', { ...visitor, date: addDays(todayInIST(), 3), time: '15:00', guests: 2 }],
  ['call-back', '/api/enquiries/callback', { ...visitor, preferredTime: 'evening' }],
  [
    'feedback',
    '/api/feedback',
    { name: visitor.name, email: visitor.email, rating: 5, message: 'Wonderful visit, thank you.' },
  ],
  ['newsletter', '/api/newsletter/subscribe', { email: visitor.email }],
];

/** pino-compatible stand-in that records warnings. */
function recordingLogger() {
  const logger = { warnings: [], child: () => logger, warn: (message) => logger.warnings.push(message) };
  for (const level of ['trace', 'debug', 'info', 'error', 'fatal']) logger[level] = () => {};
  return logger;
}

/** An unsigned token with the given app roles, enough for verify() to read. */
const fakeToken = (roles) =>
  ['{"alg":"none"}', JSON.stringify({ roles })].map((part) => Buffer.from(part).toString('base64url')).join('.') +
  '.sig';

/**
 * A GraphMailProvider wired to a fake Microsoft: `replies` are the HTTP answers to each sendMail call
 * (default 202 Accepted), `token` stands in for MSAL.
 */
function fakeGraph({ replies = [], token = (n) => ({ accessToken: `token-${n}` }) } = {}) {
  const logger = recordingLogger();
  const calls = [];
  const tokenRequests = [];
  const provider = new GraphMailProvider(loadConfig(graphEnv()).mail.graph, {
    logger,
    fetch: async (url, init) => {
      calls.push({ url, init, body: JSON.parse(init.body) });
      return (
        replies.shift()?.() ?? new Response(null, { status: 202, headers: { 'request-id': `req-${calls.length}` } })
      );
    },
  });
  provider.msalClient = {
    acquireTokenByClientCredential: async (tokenRequest) => {
      tokenRequests.push(tokenRequest);
      return token(tokenRequests.length);
    },
  };
  return { provider, calls, tokenRequests, logger };
}

const graphError = (status, code, message) => () =>
  new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { 'content-type': 'application/json', 'request-id': 'req-refused' },
  });

/** Posts one website form to an app whose emails go through `provider`. */
async function submit(provider, path, body) {
  const container = createContainer(loadConfig(graphEnv()), { mailProvider: provider });
  await request(createApp(container)).post(path).send(body).expect(201);
  await container.services.mailService.whenIdle(5_000);
}

describe('website forms through Graph', () => {
  for (const [form, path, body] of FORMS) {
    it(`the ${form} form: the admin and the visitor each get an email from sales@alpha4infra.com with the logo`, async () => {
      const { provider, calls } = fakeGraph();
      await submit(provider, path, body);

      assert.equal(calls.length, 2);
      const [admin, copy] = calls.map((call) => call.body.message);
      assert.deepEqual(admin.toRecipients, [{ emailAddress: { address: ADMIN } }]);
      assert.deepEqual(admin.replyTo, [{ emailAddress: { address: visitor.email } }]);
      assert.deepEqual(copy.toRecipients, [{ emailAddress: { address: visitor.email } }]);
      assert.deepEqual(copy.replyTo, [{ emailAddress: { address: SENDER } }]);
      for (const message of [admin, copy]) {
        assert.deepEqual(message.from, { emailAddress: { name: FROM_NAME, address: SENDER } });
        assert.ok(message.attachments.some((a) => a.contentId === 'logo@alphafour' && a.isInline));
        assert.ok(message.body.content.includes(`${FROM_NAME} &middot; All rights reserved`));
      }
    });
  }
});

describe('GraphMailProvider', () => {
  it('sends both site-visit emails From the sender mailbox, with the inline logo and the calendar invite', async () => {
    const { provider, calls, tokenRequests } = fakeGraph();
    await submit(provider, '/api/enquiries/site-visit', FORMS[1][2]);

    assert.equal(calls.length, 2);
    assert.deepEqual(tokenRequests[0], { scopes: ['https://graph.microsoft.com/.default'], skipCache: false });
    for (const { url, init, body } of calls) {
      assert.equal(url, SEND_URL);
      assert.equal(init.method, 'POST');
      assert.match(init.headers.Authorization, /^Bearer token-\d$/);
      assert.equal(init.headers['Content-Type'], 'application/json');
      assert.equal(body.saveToSentItems, false);
      assert.deepEqual(body.message.from, { emailAddress: { name: FROM_NAME, address: SENDER } });
      assert.equal(body.message.body.contentType, 'HTML');
      assert.match(body.message.body.content, /<img src="cid:logo@alphafour"/);

      const logo = body.message.attachments.find((a) => a.name === 'alphafour-logo.png');
      assert.equal(logo['@odata.type'], '#microsoft.graph.fileAttachment');
      assert.equal(logo.contentType, 'image/png');
      assert.equal(logo.isInline, true);
      assert.equal(logo.contentId, 'logo@alphafour');
      assert.ok(Buffer.from(logo.contentBytes, 'base64').equals(LOGO), 'the logo bytes arrive unchanged');
    }

    const copy = calls[1].body.message;
    const invite = copy.attachments.find((a) => a.name === 'alphafour-private-viewing.ics');
    assert.match(invite.contentType, /^text\/calendar/);
    assert.equal(invite.isInline, undefined, 'the invite is a normal attachment');
    assert.match(Buffer.from(invite.contentBytes, 'base64').toString('utf8'), /BEGIN:VCALENDAR/);
  });

  it('turns every address form the server uses into Graph recipients and leaves out empty lists', () => {
    const { provider } = fakeGraph();
    const message = provider.toGraphMessage({
      from: 'Site Desk <desk@example.com>',
      to: 'Asha Rao <asha@example.com>, ravi@example.com',
      cc: ['c@example.com', { name: 'Director', address: 'd@example.com' }],
      subject: 'Hello',
      text: 'Plain text only',
    });
    assert.deepEqual(message.from, { emailAddress: { name: 'Site Desk', address: SENDER } });
    assert.deepEqual(message.toRecipients, [
      { emailAddress: { name: 'Asha Rao', address: 'asha@example.com' } },
      { emailAddress: { address: 'ravi@example.com' } },
    ]);
    assert.deepEqual(message.ccRecipients, [
      { emailAddress: { address: 'c@example.com' } },
      { emailAddress: { name: 'Director', address: 'd@example.com' } },
    ]);
    assert.deepEqual(message.body, { contentType: 'Text', content: 'Plain text only' });
    for (const key of ['bccRecipients', 'replyTo', 'attachments']) assert.ok(!(key in message), `${key} is left out`);
  });

  it('returns Graph’s request-id and the recipients once Graph accepts the email', async () => {
    const { provider } = fakeGraph();
    const result = await provider.send({ to: 'a@example.com', cc: 'b@example.com', subject: 'S', html: '<p>S</p>' });
    assert.deepEqual(result, { requestId: 'req-1', accepted: ['a@example.com', 'b@example.com'], provider: 'graph' });
  });

  it('a refused send names the Graph error, the mailbox and what to check', async () => {
    const { provider } = fakeGraph({
      replies: [graphError(403, 'ErrorAccessDenied', 'Access is denied. Check credentials and try again.')],
    });
    await assert.rejects(provider.send({ to: 'a@example.com', subject: 'S', html: '<p>S</p>' }), (error) => {
      assert.match(error.message, /^Graph sendMail failed \(403 ErrorAccessDenied\): Access is denied/);
      assert.match(error.message, /may not send as sales@alpha4infra\.com.*Exchange role assignment/);
      assert.equal(error.status, 403);
      assert.equal(error.code, 'ErrorAccessDenied');
      assert.equal(error.requestId, 'req-refused');
      return true;
    });
  });

  it('a non-JSON error page still produces a readable error', async () => {
    const { provider } = fakeGraph({
      replies: [() => new Response('Bad gateway', { status: 502, statusText: 'Bad Gateway' })],
    });
    await assert.rejects(
      provider.send({ to: 'a@example.com', subject: 'S', html: '<p>S</p>' }),
      /^Error: Graph sendMail failed \(502\): Bad gateway$/,
    );
  });

  it('fetches a fresh token once when Graph answers 401', async () => {
    const { provider, calls, tokenRequests } = fakeGraph({
      replies: [graphError(401, 'InvalidAuthenticationToken', 'Access token has expired or is not yet valid.')],
    });
    const result = await provider.send({ to: 'a@example.com', subject: 'S', html: '<p>S</p>' });
    assert.equal(result.requestId, 'req-2');
    assert.deepEqual(
      calls.map((call) => call.init.headers.Authorization),
      ['Bearer token-1', 'Bearer token-2'],
    );
    assert.deepEqual(
      tokenRequests.map((r) => r.skipCache),
      [false, true],
      'only the retry skips the MSAL cache',
    );
  });

  it('a failed sign-in keeps MSAL’s AADSTS message and never calls Graph', async () => {
    const { provider, calls } = fakeGraph({
      token: () => {
        throw new Error('AADSTS7000215: Invalid client secret provided.');
      },
    });
    await assert.rejects(
      provider.send({ to: 'a@example.com', subject: 'S', html: '<p>S</p>' }),
      /^Error: Microsoft sign-in for Graph failed: AADSTS7000215: Invalid client secret provided\.$/,
    );
    assert.equal(calls.length, 0);
  });

  it('verify() signs in and warns when the app was granted Mail.Send in Entra (it could send as anyone)', async () => {
    const scoped = fakeGraph({ token: () => ({ accessToken: fakeToken([]) }) });
    assert.equal(await scoped.provider.verify(), true);
    assert.deepEqual(scoped.logger.warnings, []);

    const tenantWide = fakeGraph({ token: () => ({ accessToken: fakeToken(['Mail.Send']) }) });
    assert.equal(await tenantWide.provider.verify(), true);
    assert.equal(tenantWide.logger.warnings.length, 1);
    assert.match(tenantWide.logger.warnings[0], /Mail\.Send permission.*every mailbox/);
    assert.equal(tenantWide.calls.length, 0, 'verify never sends an email');
  });
});
