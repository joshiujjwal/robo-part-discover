import { CATALOG } from './catalog.js';
import { logInfo } from '../lib/logger.js';

const reviewedCount = CATALOG.parts.filter(
  (part) => part.reviewStatus !== 'pending',
).length;
logInfo(
  `Catalog ${CATALOG.revision}: ${CATALOG.parts.length} validated entries, ${reviewedCount} reviewed entries, ${CATALOG.templates?.length ?? 0} starter references. Part review does not certify a complete build.`,
);
