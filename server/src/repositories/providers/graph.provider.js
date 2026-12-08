const GRAPH_SCOPE = 'https://graph.microsoft.com/.default';
const GRAPH_API = 'https://graph.microsoft.com/v1.0';
const REQUEST_TIMEOUT_MS = 30_000;

/** What to check when Graph refuses an email, keyed by Graph's error code. `{sender}` is filled in. */
const HINTS = {
  ErrorAccessDenied:
    'The app may not send as {sender}. Check its Exchange role assignment ("Application Mail.Send" scoped to that mailbox); a new or changed assignment can take up to 2 hours to apply.',
  ErrorSendAsDenied: 'The app may not send as {sender}. Check its Exchange role assignment for that mailbox.',
  ErrorInvalidUser: '{sender} is not a mailbox in this Microsoft 365 tenant. Check MAIL_FROM_ADDRESS.',
  MailboxNotEnabledForRESTAPI: '{sender} has no Exchange Online mailbox. Check MAIL_FROM_ADDRESS.',
  ResourceNotFound: '{sender} is not a mailbox in this Microsoft 365 tenant. Check MAIL_FROM_ADDRESS.',
};

/**
 * Microsoft Graph provider: POST /users/{sender}/sendMail with an app-only token (client credentials).
 *
 * The Entra app gets no Mail.Send permission in Entra. Exchange RBAC for Applications grants it
 * "Application Mail.Send" on the sender mailbox only, so the app cannot send as anyone else.
 * MSAL caches the token and fetches a new one shortly before it expires.
 *
 * Every email goes From MAIL_FROM_ADDRESS (Exchange only sends as the mailbox in the URL). The name people
 * see is the mailbox's display name in Microsoft 365: Exchange replaces MAIL_FROM_NAME with it. Attachments become Graph file attachments, and one with a `cid` stays
 * inline, which is how the logo in the email header travels.
 *
 * @implements {import('./mail-provider.interface.js').MailProvider}
 */
export class GraphMailProvider {
  /**
   * @param {{ tenantId: string, clientId: string, clientSecret: string, sender: string }} options
   * @param {{ logger: import('pino').Logger, fetch?: typeof fetch }} deps
   */
  constructor(options, { logger, fetch = globalThis.fetch }) {
    this.name = 'graph';
    this.options = options;
    this.logger = logger.child({ provider: 'graph' });
    this.fetch = fetch;
    this.endpoint = `${GRAPH_API}/users/${encodeURIComponent(options.sender)}/sendMail`;
    this.msalClient = null;
  }

  /** An app-only Graph token. MSAL returns its cached token until shortly before expiry. */
  async getAccessToken(forceRefresh = false) {
    if (!this.msalClient) {
      const { ConfidentialClientApplication } = await import('@azure/msal-node');
      this.msalClient = new ConfidentialClientApplication({
        auth: {
          clientId: this.options.clientId,
          clientSecret: this.options.clientSecret,
          authority: `https://login.microsoftonline.com/${this.options.tenantId}`,
        },
      });
    }
    let result;
    try {
      result = await this.msalClient.acquireTokenByClientCredential({ scopes: [GRAPH_SCOPE], skipCache: forceRefresh });
    } catch (error) {
      // MSAL's message carries the AADSTS code, e.g. AADSTS7000215 for a wrong secret.
      throw new Error(`Microsoft sign-in for Graph failed: ${error instanceof Error ? error.message : String(error)}`, {
        cause: error,
      });
    }
    if (!result?.accessToken) throw new Error('Microsoft sign-in for Graph returned no access token');
    return result.accessToken;
  }

  /**
   * Signs in to Microsoft. Graph has no way to test the right to send without sending,
   * so a refused send still shows up only on the first email.
   */
  async verify() {
    const token = await this.getAccessToken();
    // A Mail.Send granted in Entra shows up in the token and lets the app send as every mailbox.
    if (tokenRoles(token).includes('Mail.Send')) {
      this.logger.warn(
        'The Entra app has the Microsoft Graph Mail.Send permission, so it can send as every mailbox in the organisation. Remove it in Entra (API permissions) and keep only the Exchange role assignment.',
      );
    }
    return true;
  }

  async send(message) {
    const payload = JSON.stringify({ message: this.toGraphMessage(message), saveToSentItems: false });
    let response = await this.#post(payload, await this.getAccessToken());
    // A token revoked or expired early: fetch a fresh one once.
    if (response.status === 401) response = await this.#post(payload, await this.getAccessToken(true));

    const requestId = response.headers.get('request-id') ?? undefined;
    if (response.status !== 202) throw await this.#error(response, requestId);
    const accepted = [message.to, message.cc, message.bcc].flatMap((value) =>
      recipients(value).map((r) => r.emailAddress.address),
    );
    return { requestId, accepted, provider: this.name };
  }

  async close() {}

  /** Converts the message the rest of the server builds (see mail-provider.interface.js) into a Graph message. */
  toGraphMessage(message) {
    const from = typeof message.from === 'string' ? recipients(message.from)[0]?.emailAddress : message.from;
    const fields = {
      subject: message.subject,
      body: message.html
        ? { contentType: 'HTML', content: message.html }
        : { contentType: 'Text', content: message.text ?? '' },
      from: {
        emailAddress: from?.name ? { name: from.name, address: this.options.sender } : { address: this.options.sender },
      },
      toRecipients: recipients(message.to),
      ccRecipients: recipients(message.cc),
      bccRecipients: recipients(message.bcc),
      replyTo: recipients(message.replyTo),
      attachments: (message.attachments ?? []).map(fileAttachment),
    };
    // Graph is happier with a missing list than an empty one.
    return Object.fromEntries(Object.entries(fields).filter(([, value]) => !Array.isArray(value) || value.length > 0));
  }

  #post(body, token) {
    return this.fetch(this.endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  }

  async #error(response, requestId) {
    const text = await response.text().catch(() => '');
    let code;
    let detail = text.slice(0, 300);
    try {
      ({ code, message: detail } = JSON.parse(text).error);
    } catch {
      // Not Graph's JSON error shape (a proxy or gateway page); keep the start of the body.
    }
    const hint = HINTS[code]?.replaceAll('{sender}', this.options.sender);
    const error = new Error(
      [`Graph sendMail failed (${response.status}${code ? ` ${code}` : ''}): ${detail || response.statusText}`, hint]
        .filter(Boolean)
        .join(' '),
    );
    Object.assign(error, { status: response.status, code, requestId });
    return error;
  }
}

/**
 * Addresses → Graph recipients. Accepts "a@b.com", "Name <a@b.com>", comma-separated strings, { name, address }
 * and arrays of these. A name that contains a comma needs the { name, address } form.
 */
function recipients(value) {
  return [value ?? []]
    .flat(Infinity)
    .flatMap((item) => (typeof item === 'string' ? item.split(',').map(parseAddress) : [item]))
    .filter((entry) => entry?.address)
    .map(({ name, address }) => ({ emailAddress: name ? { name, address } : { address } }));
}

function parseAddress(text) {
  const match = text.match(/^\s*"?([^"<]*?)"?\s*<([^<>\s]+)>\s*$/);
  return match ? { name: match[1].trim(), address: match[2] } : { name: '', address: text.trim() };
}

/** @param {import('./mail-provider.interface.js').MailAttachment} attachment */
function fileAttachment(attachment) {
  const inline = Boolean(attachment.cid);
  return {
    '@odata.type': '#microsoft.graph.fileAttachment',
    name: attachment.filename,
    contentType: attachment.contentType ?? 'application/octet-stream',
    contentBytes: Buffer.from(attachment.content).toString('base64'),
    ...(inline ? { isInline: true, contentId: attachment.cid } : {}),
  };
}

/** The app permissions (roles) in a token. The token is only read here, never checked: Graph does that. */
function tokenRoles(token) {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).roles ?? [];
  } catch {
    return [];
  }
}
