/**
 * AI Resume Screening Service
 * Primary: keyword frequency match (fast, free)
 * Enhancement: OpenAI GPT scoring (if OPENAI_API_KEY is set)
 */

const SHORTLIST_THRESHOLD = 75;

/**
 * Normalize text for comparison
 */
function normalizeText(text) {
  return (text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Extract skill tokens from a skills array or string
 */
function parseSkills(skills) {
  if (Array.isArray(skills)) {
    return skills.map(s => normalizeText(s)).filter(Boolean);
  }
  if (typeof skills === 'string') {
    return skills.split(/[,;\n]/).map(s => normalizeText(s)).filter(Boolean);
  }
  return [];
}

/**
 * Local keyword-based scoring algorithm
 * Returns score 0-100, matched/missing skill arrays
 */
function localKeywordScore(resumeText, jobSkills, jobDescription) {
  const normalizedResume = normalizeText(resumeText);
  const skillList = parseSkills(jobSkills);

  if (skillList.length === 0) {
    // Fallback: description keyword overlap
    const descWords = normalizeText(jobDescription || '').split(' ').filter(w => w.length > 4);
    const uniqueWords = [...new Set(descWords)];
    if (uniqueWords.length === 0) return { score: 50, matchedSkills: [], missingSkills: [] };
    const matched = uniqueWords.filter(w => normalizedResume.includes(w));
    const score = Math.round((matched.length / uniqueWords.length) * 100);
    return { score: Math.min(score, 100), matchedSkills: matched.slice(0, 10), missingSkills: [] };
  }

  const matched = [];
  const missing = [];

  for (const skill of skillList) {
    // Check multi-word skills and abbreviations
    const tokens = skill.split(' ');
    const found = tokens.every(token => normalizedResume.includes(token)) ||
      normalizedResume.includes(skill);
    if (found) {
      matched.push(skill);
    } else {
      missing.push(skill);
    }
  }

  // Base score: skill match ratio (70% weight)
  const skillScore = Math.round((matched.length / skillList.length) * 70);

  // Bonus: resume length & richness (30% weight)
  const wordCount = normalizedResume.split(' ').length;
  const richnessScore = Math.min(30, Math.round((wordCount / 300) * 30));

  const total = Math.min(100, skillScore + richnessScore);

  return {
    score: total,
    matchedSkills: matched,
    missingSkills: missing
  };
}

/**
 * OpenAI GPT-based resume scoring (optional enhancement)
 */
async function gptScore(resumeText, jobTitle, jobDescription, jobSkills) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  try {
    const skillsStr = Array.isArray(jobSkills) ? jobSkills.join(', ') : (jobSkills || '');
    const prompt = `You are a professional ATS (Applicant Tracking System) evaluator.

Job Title: ${jobTitle}
Required Skills: ${skillsStr}
Job Description: ${jobDescription?.substring(0, 500) || 'Not provided'}

Candidate Resume:
${resumeText?.substring(0, 1500) || 'No resume text provided'}

Evaluate the resume and respond ONLY with valid JSON in this exact format:
{
  "score": <integer 0-100>,
  "summary": "<2-3 sentence evaluation>",
  "matchedSkills": ["skill1", "skill2"],
  "missingSkills": ["skill3", "skill4"]
}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 400
      })
    });

    if (!response.ok) return null;

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim();
    const parsed = JSON.parse(content);

    if (typeof parsed.score === 'number' && parsed.score >= 0 && parsed.score <= 100) {
      return parsed;
    }
    return null;
  } catch (err) {
    console.warn('[SCREENING] GPT scoring failed, falling back to local:', err.message);
    return null;
  }
}

/**
 * Generate human-readable AI summary from local scoring
 */
function generateLocalSummary(score, matchedSkills, missingSkills, jobTitle) {
  const level = score >= 80 ? 'Strong' : score >= 60 ? 'Moderate' : 'Weak';
  const matchedStr = matchedSkills.length > 0
    ? `Candidate demonstrates proficiency in: ${matchedSkills.slice(0, 5).join(', ')}.`
    : 'No specific required skills were detected.';
  const missingStr = missingSkills.length > 0
    ? `Skills gaps identified: ${missingSkills.slice(0, 4).join(', ')}.`
    : 'All required skills appear to be present.';

  return `${level} match for ${jobTitle || 'this position'}. ${matchedStr} ${missingStr} Overall compatibility score: ${score}/100.`;
}

/**
 * Main screening function — call this from careersController
 */
export async function screenResume({ resumeText, jobTitle, jobDescription, jobSkills }) {
  console.log(`[SCREENING] Starting AI screening for "${jobTitle}" — resume length: ${(resumeText || '').length} chars`);

  // 1. Run local scoring first (always)
  const local = localKeywordScore(resumeText, jobSkills, jobDescription);

  // 2. Attempt GPT enhancement
  const gpt = await gptScore(resumeText, jobTitle, jobDescription, jobSkills);

  let finalScore, finalSummary, finalMatched, finalMissing;

  if (gpt) {
    // Blend: 60% GPT + 40% local for reliability
    finalScore = Math.round(gpt.score * 0.6 + local.score * 0.4);
    finalSummary = gpt.summary;
    finalMatched = gpt.matchedSkills || local.matchedSkills;
    finalMissing = gpt.missingSkills || local.missingSkills;
    console.log(`[SCREENING] GPT+Local blended score: ${finalScore}`);
  } else {
    finalScore = local.score;
    finalSummary = generateLocalSummary(local.score, local.matchedSkills, local.missingSkills, jobTitle);
    finalMatched = local.matchedSkills;
    finalMissing = local.missingSkills;
    console.log(`[SCREENING] Local-only score: ${finalScore}`);
  }

  const status = finalScore >= SHORTLIST_THRESHOLD ? 'shortlisted' : 'rejected';

  console.log(`[SCREENING] Result: ${finalScore}/100 → ${status}`);

  return {
    score: finalScore,
    summary: finalSummary,
    matchedSkills: finalMatched,
    missingSkills: finalMissing,
    status,
    threshold: SHORTLIST_THRESHOLD
  };
}

export { SHORTLIST_THRESHOLD };
