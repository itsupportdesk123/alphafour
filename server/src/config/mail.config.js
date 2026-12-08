/**
 * Mail providers
 *   graph   – Microsoft Graph sendMail as the MAIL_FROM_ADDRESS mailbox, signed in as an Entra app
 *             (MS365_TENANT_ID / MS365_CLIENT_ID / MS365_CLIENT_SECRET, client credentials)
 *   console – development and tests: logs each email and writes HTML/text previews to disk, sends nothing
 */
export const MAIL_PROVIDERS = Object.freeze(['graph', 'console']);

/** MAIL_PROVIDER, or graph when the Entra app is configured, otherwise console. */
export const mailProviderOf = (env) => env.MAIL_PROVIDER ?? (env.MS365_CLIENT_ID ? 'graph' : 'console');

/** Derives the mail configuration from validated environment variables. */
export function buildMailConfig(env) {
  const teamTo = env.MAIL_TEAM_TO.length > 0 ? env.MAIL_TEAM_TO : [env.MAIL_FROM_ADDRESS];

  return Object.freeze({
    provider: mailProviderOf(env),
    from: Object.freeze({ name: env.MAIL_FROM_NAME, address: env.MAIL_FROM_ADDRESS }),
    teamTo,
    teamCc: env.MAIL_TEAM_CC,
    replyTo: env.MAIL_REPLY_TO ?? env.MAIL_FROM_ADDRESS,
    verifyOnStartup: env.MAIL_VERIFY_ON_STARTUP,
    previewDir: env.MAIL_PREVIEW_DIR,
    retry: Object.freeze({ attempts: 3, baseDelayMs: env.NODE_ENV === 'test' ? 5 : 500 }),
    graph: Object.freeze({
      tenantId: env.MS365_TENANT_ID,
      clientId: env.MS365_CLIENT_ID,
      clientSecret: env.MS365_CLIENT_SECRET,
      sender: env.MAIL_FROM_ADDRESS,
    }),
  });
}
