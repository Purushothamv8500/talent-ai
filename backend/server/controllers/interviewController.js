import { getDb } from '../db.js';

const KEYWORDS_BY_DEPT = {
  Engineering: ['react', 'state', 'props', 'redux', 'context', 'async', 'await', 'promise', 'optimize', 'performance', 'webpack', 'database', 'api', 'server', 'microservice', 'testing', 'cypress', 'git', 'node', 'javascript', 'css', 'html'],
  Product: ['priority', 'prioritize', 'roadmap', 'stakeholder', 'launch', 'metric', 'kpi', 'user', 'search', 'feedback', 'okr', 'agile', 'feature', 'requirement', 'strategy'],
  Design: ['figma', 'ux', 'ui', 'component', 'design system', 'consistency', 'prototype', 'usability', 'research', 'user', 'visual', 'wireframe', 'flow'],
  Marketing: ['seo', 'growth', 'channel', 'campaign', 'metric', 'roi', 'traffic', 'ad', 'ctr', 'social media', 'content', 'analytics', 'acquisition'],
  'Data Science': ['model', 'bias', 'variance', 'dataset', 'clean', 'missing', 'pandas', 'sql', 'python', 'math', 'statistics', 'ml', 'algorithm', 'data']
};

const BEHAVIORAL_KEYWORDS = ['lead', 'owner', 'ownership', 'team', 'collaborate', 'colleague', 'responsible', 'resolved', 'learned', 'pivot', 'shared', 'adapt', 'challenge', 'conflict', 'solution'];
const FILLER_WORDS = ['um', 'uh', 'like', 'you know', 'actually', 'basically', 'sort of', 'kind of'];

function safeJsonParse(value) {
  if (!value) return [];
  try {
    return typeof value === 'string' ? JSON.parse(value) : value;
  } catch {
    return Array.isArray(value) ? value : [];
  }
}

export async function createInterviewReport(req, res) {
  const { jobId, questions, answers, mcqScore, mcqQuestions, mcqAnswers } = req.body;

  if (!questions || !answers || !Array.isArray(questions) || !Array.isArray(answers)) {
    return res.status(400).json({ message: 'Questions and answers are required and must be arrays.' });
  }

  if (questions.length === 0 || answers.length === 0) {
    return res.status(400).json({ message: 'Interview analysis incomplete. No answers submitted.' });
  }

  const candidateId = req.user?.id ?? null;

  try {
    const db = await getDb();
    let department = 'Engineering';
    let jobRoleName = 'Senior Developer';
    let job = null;
    if (jobId) {
      job = await db.job.findUnique({ where: { id: jobId } });
    }

    if (job) {
      department = job.department ?? 'Engineering';
      jobRoleName = job.title;
    }

    const techKeywords = KEYWORDS_BY_DEPT[department] ?? KEYWORDS_BY_DEPT['Engineering'];

    let evaluation = null;

    try {
      const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
      if (OPENAI_API_KEY) {
        const gptRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'system',
                content: 'You are an expert technical interviewer. Evaluate the candidate responses and return a structured JSON report.'
              },
              {
                role: 'user',
                content: `Analyze responses for the job role "${jobRoleName}" in department "${department}".\nQuestions:\n${questions.map((q, idx) => `Q${idx + 1}: ${q}`).join('\n')}\n\nAnswers:\n${answers.map((a, idx) => `A${idx + 1}: ${a}`).join('\n')}\n\nReturn a JSON object with questionScores and the overall metrics as described in the application.`
              }
            ]
          })
        });

        if (gptRes.ok) {
          const gptData = await gptRes.json();
          const text = gptData?.choices?.[0]?.message?.content;
          evaluation = text ? JSON.parse(text) : null;
        } else {
          const errJson = await gptRes.json();
          console.error('OpenAI evaluation error:', errJson);
        }
      }
    } catch (err) {
      console.error('Failed to get OpenAI evaluation:', err);
    }

    if (!evaluation) {
      let totalTech = 0;
      let totalComm = 0;
      let totalConf = 0;
      let totalBehav = 0;

      const parsedQuestionScores = answers.map((answerText, idx) => {
        const ansLower = answerText.toLowerCase();
        let techScore = 40;
        if (ansLower.length < 20) {
          techScore = 15;
        } else {
          const foundKeywords = techKeywords.filter(kw => ansLower.includes(kw));
          techScore += foundKeywords.length * 15;
        }
        techScore = Math.min(100, Math.max(0, techScore));

        let commScore = 50;
        if (ansLower.length >= 20) {
          const hasPunctuation = /[.!?]$/.test(answerText.trim());
          const hasCapital = /^[A-Z]/.test(answerText.trim());
          if (hasPunctuation) commScore += 10;
          if (hasCapital) commScore += 10;
          const words = answerText.trim().split(/\s+/);
          const uniqueWords = new Set(words.map(w => w.toLowerCase()));
          const uniqueRatio = uniqueWords.size / words.length;
          if (uniqueRatio > 0.6) commScore += 15;
          if (words.length > 25) commScore += 15;
        } else {
          commScore = 20;
        }
        commScore = Math.min(100, Math.max(0, commScore));

        let confScore = 100;
        if (ansLower.length >= 20) {
          let fillerCount = 0;
          FILLER_WORDS.forEach(fw => {
            const regex = new RegExp(`\\b${fw}\\b`, 'gi');
            const matches = answerText.match(regex);
            if (matches) fillerCount += matches.length;
          });
          confScore -= fillerCount * 8;
        } else {
          confScore = 30;
        }
        confScore = Math.min(100, Math.max(30, confScore));

        let behavScore = 50;
        if (ansLower.length >= 20) {
          const foundBehav = BEHAVIORAL_KEYWORDS.filter(kw => ansLower.includes(kw));
          behavScore += foundBehav.length * 15;
        } else {
          behavScore = 15;
        }
        behavScore = Math.min(100, Math.max(0, behavScore));

        totalTech += techScore;
        totalComm += commScore;
        totalConf += confScore;
        totalBehav += behavScore;

        return {
          questionIndex: idx,
          technical: techScore,
          communication: commScore,
          confidence: confScore,
          problemSolving: Math.round(techScore * 0.9 + commScore * 0.1),
          relevance: ansLower.length >= 20 ? 80 : 30,
          completeness: ansLower.length >= 40 ? 90 : ansLower.length >= 20 ? 60 : 20,
          strengths: 'Communicated vocabulary relevant to the field and provided direct answers.',
          weaknesses: ansLower.length < 35 ? 'Response is slightly brief. Try adding more concrete technical examples.' : 'Could include more specific domain keywords and architectural details.',
          suggestions: 'Practice structuring your answers (e.g. using STAR method) to detail technical bottlenecks and resolutions.'
        };
      });

      const numQ = questions.length;
      const finalTech = Math.round(totalTech / numQ);
      const finalComm = Math.round(totalComm / numQ);
      const finalConf = Math.round(totalConf / numQ);
      const finalBehav = Math.round(totalBehav / numQ);
      const overallScore = Math.round(finalTech * 0.40 + finalComm * 0.20 + finalConf * 0.20 + finalBehav * 0.20);

      let recommendation = 'No Hire';
      if (overallScore >= 90) recommendation = 'Strong Hire';
      else if (overallScore >= 75) recommendation = 'Hire';
      else if (overallScore >= 60) recommendation = 'Borderline';

      let behavioralAssessment = 'Candidate shows average ownership mindset. Focus on team collaboration metrics is standard.';
      if (finalBehav >= 85) {
        behavioralAssessment = 'Outstanding leadership potential, proactive ownership, and excellent adaptability characteristics.';
      } else if (finalBehav >= 70) {
        behavioralAssessment = 'Strong collaborative values and problem ownership traits. Fits team environments perfectly.';
      }

      evaluation = {
        questionScores: parsedQuestionScores,
        finalTech,
        finalComm,
        finalConf,
        finalBehav,
        overallScore,
        aiRecommendation: recommendation,
        behavioralAssessment
      };
    }

    const report = await db.interviewReport.create({
      data: {
        candidateId,
        jobId: job?.id ?? null,
        jobRole: jobRoleName,
        questions,
        answers,
        communicationScore: evaluation.finalComm,
        technicalScore: evaluation.finalTech,
        confidenceScore: evaluation.finalConf,
        behaviorScore: evaluation.finalBehav,
        overallScore: evaluation.overallScore,
        aiRecommendation: evaluation.aiRecommendation,
        behavioralAssessment: evaluation.behavioralAssessment,
        audioRecordings: [],
        videoRecordings: [],
        mcqScore: mcqScore ?? null,
        mcqQuestions: mcqQuestions ?? null,
        mcqAnswers: mcqAnswers ?? null,
        questionScores: evaluation.questionScores,
        fullReport: evaluation
      }
    });

    return res.status(201).json({ message: 'Interview report saved successfully!', report });
  } catch (error) {
    console.error('Error saving interview report:', error);
    return res.status(500).json({ message: 'Unable to generate interview report. Session incomplete.' });
  }
}

export async function getAssessments(req, res) {
  try {
    const db = await getDb();
    const companyId = req.user?.companyId;

    const jobWhere = companyId ? { companyId } : { recruiterId: req.user.id };
    const companyJobs = await db.job.findMany({
      where: jobWhere,
      select: { id: true }
    });
    const jobIds = companyJobs.map(j => j.id);

    const reports = await db.interviewReport.findMany({
      where: {
        OR: [
          { jobId: { in: jobIds } },
          {
            jobId: null,
            candidate: {
              applications: {
                some: {
                  job: {
                    companyId
                  }
                }
              }
            }
          }
        ]
      },
      orderBy: { createdAt: 'desc' },
      include: {
        candidate: { select: { id: true, name: true, email: true } },
        job: { select: { id: true, title: true } }
      }
    });

    const parsed = reports.map(report => ({
      ...report,
      candidate_name: report.candidate?.name ?? 'Unknown Candidate',
      candidate_email: report.candidate?.email ?? '',
      job_title: report.job?.title ?? 'General Practice'
    }));

    return res.json(parsed);
  } catch (error) {
    console.error('Error fetching assessments:', error);
    return res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
}
