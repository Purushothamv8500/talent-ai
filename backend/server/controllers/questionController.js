import { getDb } from '../db.js';
import { generateQuestions } from '../services/aiQuestionService.js';
import { prisma } from '../db.js';

/**
 * GET /api/questions
 * Returns all questions from the question bank (seeded + AI-generated)
 */
export async function getQuestionBank(req, res) {
  try {
    const [commQ, techQ, codingQ, categories] = await Promise.all([
      prisma.communicationQuestion.findMany({ orderBy: { category: 'asc' } }),
      prisma.technicalQuestion.findMany({ orderBy: { category: 'asc' } }),
      prisma.codingQuestion.findMany({ orderBy: { category: 'asc' } }),
      prisma.questionCategory.findMany()
    ]);

    // Normalize technical questions (MCQ) into a flat structure the frontend expects
    const technicalNormalized = techQ.map(q => ({
      id: q.id,
      question: q.question,
      category: q.category,
      difficulty: q.difficulty,
      options: q.metadata?.options || [],
      correct_answer: q.metadata?.correct_answer || '',
      type: 'mcq'
    }));

    // Normalize coding questions
    const codingNormalized = codingQ.map(q => ({
      id: q.id,
      title: q.question,
      question: q.question,
      category: q.category,
      difficulty: q.difficulty,
      description: q.metadata?.description || '',
      test_cases: q.metadata?.test_cases || [],
      type: 'coding'
    }));

    // Normalize communication questions
    const commNormalized = commQ.map(q => ({
      id: q.id,
      question: q.question,
      category: q.category,
      difficulty: q.difficulty,
      type: 'communication'
    }));

    res.json({
      communication: commNormalized,
      technical: technicalNormalized,
      coding: codingNormalized,
      categories
    });
  } catch (err) {
    console.error('Error fetching question bank:', err);
    res.status(500).json({ message: err.message });
  }
}

/**
 * POST /api/questions/generate
 * AI-powered question generation
 */
export async function generateNewQuestions(req, res) {
  try {
    const { role, skills, experience, difficulty, commCount, techCount, codingCount } = req.body;
    const questions = await generateQuestions({ role, skills, experience, difficulty, commCount, techCount, codingCount });
    res.json(questions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/**
 * POST /api/questions/save
 * Save AI-generated questions to the question bank
 */
export async function saveGeneratedQuestions(req, res) {
  try {
    const { communication, technical, coding } = req.body;

    const saved = { communication: [], technical: [], coding: [] };

    if (communication?.length) {
      for (const q of communication) {
        const rec = await prisma.communicationQuestion.create({
          data: {
            question: q.question,
            category: q.category || 'General',
            difficulty: q.difficulty || 'Medium',
            metadata: { type: 'communication', role: q.role, skills: q.skills }
          }
        });
        saved.communication.push(rec.id);
      }
    }

    if (technical?.length) {
      for (const q of technical) {
        const rec = await prisma.technicalQuestion.create({
          data: {
            question: q.question,
            category: q.category || 'General',
            difficulty: q.difficulty || 'Medium',
            metadata: {
              type: 'mcq',
              options: q.options || [],
              correct_answer: q.correct_answer || '',
              role: q.role,
              skills: q.skills
            }
          }
        });
        saved.technical.push(rec.id);
      }
    }

    if (coding?.length) {
      for (const q of coding) {
        const rec = await prisma.codingQuestion.create({
          data: {
            question: q.title || q.question,
            category: q.category || 'Algorithms',
            difficulty: q.difficulty || 'Medium',
            metadata: {
              type: 'coding',
              description: q.description || '',
              test_cases: typeof q.test_cases === 'string' ? JSON.parse(q.test_cases) : (q.test_cases || []),
              starter_code: q.starter_code || '',
              solution: q.solution || ''
            }
          }
        });
        saved.coding.push(rec.id);
      }
    }

    res.json({ message: 'Questions saved successfully', savedIds: saved });
  } catch (err) {
    console.error('Error saving questions:', err);
    res.status(500).json({ message: err.message });
  }
}
