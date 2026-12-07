import fetch from 'node-fetch';
import { prisma } from '../db.js';

export async function generateQuestions(params) {
  const { role, skills, experience, difficulty, commCount = 10, techCount = 30, codingCount = 2 } = params;

  const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
  
  let baseQuestions = null;
  if (OPENAI_API_KEY && OPENAI_API_KEY.startsWith('sk-') && !OPENAI_API_KEY.includes('proj-DkiFqbckpXduiLBghE3FJUJbPnNKTFNTUCym1rHev3LiQKDEKiQ7c7ZQGpKmawtXskwRjJJ4g9T3BlbkFJcWsMnGzXIxPoG0dTTCsGGSXgszaumHOMZDz46Z46Uobu7FdKjOp_rCiMDFhHKtk-6efgPMxdwA')) {
    try {
      baseQuestions = await generateFromOpenAI(role, skills, experience, difficulty, commCount, techCount, codingCount, OPENAI_API_KEY);
    } catch (e) {
      console.warn("OpenAI API failed, falling back to pseudo-generator.", e);
    }
  }

  if (!baseQuestions) {
    baseQuestions = generatePseudoQuestions(role, skills, experience, difficulty, commCount, techCount, codingCount);
  }

  // Overwrite or populate technical questions with real Python, Java, SQL database questions if requested
  try {
    const normalizedSkills = (skills || []).map(s => s.trim().toLowerCase());
    const targetCategories = ['python', 'java', 'sql'];
    const hasTargetSkill = normalizedSkills.some(s => targetCategories.includes(s));

    if (hasTargetSkill) {
      const allTechQuestions = await prisma.technicalQuestion.findMany();
      // Filter for requested categories
      let matchingDbQuestions = allTechQuestions.filter(q => {
        const cat = q.category?.toLowerCase() || '';
        return normalizedSkills.includes(cat) || targetCategories.includes(cat);
      });

      if (matchingDbQuestions.length > 0) {
        // Shuffle matching questions
        matchingDbQuestions.sort(() => 0.5 - Math.random());
        
        // Take up to techCount
        const realQuestions = matchingDbQuestions.slice(0, techCount).map(q => ({
          question: q.question,
          options: q.metadata?.options || [],
          correct_answer: q.metadata?.correct_answer || '',
          category: q.category || 'General',
          difficulty: q.difficulty || 'Medium',
          role,
          skills: [q.category]
        }));

        // Replace the generated technical questions with our real DB questions
        baseQuestions.technical = realQuestions;

        // If we still need more to satisfy techCount, generate mock questions for the difference
        const diff = techCount - realQuestions.length;
        if (diff > 0) {
          const extraQuestions = generatePseudoQuestions(role, skills, experience, difficulty, 0, diff, 0).technical;
          baseQuestions.technical = [...baseQuestions.technical, ...extraQuestions];
        }
      }
    }
  } catch (err) {
    console.error("Error populating technical questions from DB:", err);
  }

  return baseQuestions;
}

async function generateFromOpenAI(role, skills, experience, difficulty, commCount, techCount, codingCount, key) {
  const prompt = `You are an expert technical recruiter. Generate an assessment for a ${experience} ${role}.
Required skills: ${skills.join(', ')}. Difficulty: ${difficulty}.
Return exactly a JSON object with this schema:
{
  "communication": [ { "question": "...", "category": "...", "difficulty": "...", "role": "...", "skills": [...] } ], // ${commCount} questions
  "technical": [ { "question": "...", "options": ["...", "...", "...", "..."], "correct_answer": "...", "category": "...", "difficulty": "...", "role": "...", "skills": [...] } ], // ${techCount} questions
  "coding": [ { "title": "...", "description": "...", "difficulty": "...", "role": "...", "skills": [...], "starter_code": "...", "solution": "...", "test_cases": "[{input: '...', expected: '...'}]" } ] // ${codingCount} questions
}`;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo-1106',
      response_format: { type: "json_object" },
      messages: [{ role: 'user', content: prompt }]
    })
  });

  if (!res.ok) throw new Error("OpenAI API error");
  const data = await res.json();
  return JSON.parse(data.choices[0].message.content);
}

function generatePseudoQuestions(role, skills, experience, difficulty, commCount, techCount, codingCount) {
  const communication = [];
  const technical = [];
  const coding = [];

  const mainSkill = skills[0] || 'Software Engineering';

  // Generate Communication Questions
  const commCategories = ['Behavioral', 'Leadership', 'Situational', 'Teamwork', 'Communication', 'Problem Solving', 'Technical Communication'];
  for (let i = 0; i < commCount; i++) {
    communication.push({
      question: `Tell me about a time you had to use ${mainSkill} to solve a complex ${difficulty} problem in a ${role} position.`,
      category: commCategories[Math.floor(Math.random() * commCategories.length)],
      difficulty,
      role,
      skills
    });
  }

  // Generate Technical Questions
  const techCategories = ['Frontend', 'Backend', 'Full Stack', 'AI/ML', 'DevOps', 'Cloud', 'Data Science', 'Cyber Security'];
  for (let i = 0; i < techCount; i++) {
    const s = skills[Math.floor(Math.random() * skills.length)] || mainSkill;
    technical.push({
      question: `Which of the following is a core concept of ${s} suitable for a ${experience} level?`,
      options: [
        `Option A relates to ${s} state management`,
        `Option B relates to ${s} build tools`,
        `Option C relates to advanced ${s} architecture`,
        `Option D is an incorrect anti-pattern for ${s}`
      ],
      correct_answer: `Option C relates to advanced ${s} architecture`,
      category: techCategories[Math.floor(Math.random() * techCategories.length)],
      difficulty,
      role,
      skills: [s]
    });
  }

  // Generate Coding Questions
  const codingCategories = ['Arrays', 'Strings', 'Linked Lists', 'Trees', 'Graphs', 'Dynamic Programming', 'System Design'];
  for (let i = 0; i < codingCount; i++) {
    const s = skills[Math.floor(Math.random() * skills.length)] || mainSkill;
    coding.push({
      title: `${difficulty} ${s} Challenge ${i + 1}`,
      description: `Write a function in ${s} to parse and optimize a generic payload. Time complexity must be strictly monitored.`,
      difficulty,
      role,
      skills: [s],
      starter_code: `function solve(input) {\n  // your code here\n}`,
      solution: `function solve(input) {\n  return input.optimized();\n}`,
      test_cases: JSON.stringify([{ input: "test", expected: "test_optimized" }])
    });
  }

  return { communication, technical, coding };
}
