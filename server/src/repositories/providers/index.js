import { ConsoleMailProvider } from './console.provider.js';
import { GraphMailProvider } from './graph.provider.js';

/**
 * Mail provider factory: selects the transport from MAIL_PROVIDER.
 * @param {ReturnType<typeof import('../../config/mail.config.js').buildMailConfig>} mailConfig
 * @param {{ logger: import('pino').Logger }} deps
 * @returns {import('./mail-provider.interface.js').MailProvider}
 */
export function createMailProvider(mailConfig, { logger }) {
  switch (mailConfig.provider) {
    case 'graph':
      return new GraphMailProvider(mailConfig.graph, { logger });
    case 'console':
    default:
      return new ConsoleMailProvider({ previewDir: mailConfig.previewDir, logger });
  }
}

export { ConsoleMailProvider, GraphMailProvider };
