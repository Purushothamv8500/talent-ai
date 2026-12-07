import { scrapeBcgApplicants } from '../services/bcgScraper.js';

/**
 * GET /api/candidates/bcg
 * Returns a list of scraped BCG job listings formatted as candidate-like objects.
 */
export async function getBcgApplicants(req, res) {
  try {
    const applicants = await scrapeBcgApplicants();
    res.json(applicants);
  } catch (err) {
    console.error('Error scraping BCG applicants:', err);
    res.status(500).json({ message: 'Failed to fetch BCG applicants' });
  }
}
