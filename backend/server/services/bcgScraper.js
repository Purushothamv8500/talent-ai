import fetch from 'node-fetch';
import * as cheerio from 'cheerio';

// Helper to ensure absolute URL
const absoluteUrl = (path) => {
  if (!path) return null;
  return path.startsWith('http') ? path : `https://careers.bcg.com${path}`;
};

/**
 * Scrape BCG Design Strategy job listings page and return a structured array.
 * The site does not expose applicant data publicly; we treat each job listing as a placeholder "candidate"
 * with fields compatible with our Candidate UI.
 */
export async function scrapeBcgApplicants() {
  const url = 'https://careers.bcg.com/global/en/c/design-strategy-jobs';
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch BCG page: ${response.status}`);
  }
  const html = await response.text();
  const $ = cheerio.load(html);

  const items = [];
  // The BCG site uses a list of job cards. Adjust selectors if the markup changes.
  $('.job-result-card, .job-card, .job-listing').each((_, el) => {
    const title = $(el).find('.job-title, .title, h2, h3').first().text().trim();
    const location = $(el).find('.job-location, .location').first().text().trim();
    const posted = $(el).find('.posted-date, .date, time').first().text().trim();
    const linkPath = $(el).find('a').first().attr('href');
    const link = absoluteUrl(linkPath);

    // Populate placeholder fields to match Candidate schema.
    items.push({
      id: items.length + 1,
      name: title || 'Untitled',
      location: location || 'Location TBD',
      experience: posted || 'N/A',
      applyDate: new Date().toISOString().split('T')[0],
      aiScore: 0,
      status: 'Posted',
      profileUrl: link
    });
  });
  return items;
}
