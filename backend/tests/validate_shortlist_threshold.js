import { SHORTLIST_THRESHOLD } from '../server/services/screeningService.js';

if (SHORTLIST_THRESHOLD === 75) {
  console.log('SHORTLIST_THRESHOLD is correctly set to 75 ✅');
  process.exit(0);
} else {
  console.error('SHORTLIST_THRESHOLD is NOT 75 — current value:', SHORTLIST_THRESHOLD);
  process.exit(2);
}
