/**
 * Seed Questions Script
 * Adds MCQ (Python, Java, SQL), Coding, and Communication questions to the DB
 */
import 'dotenv/config';
import { prisma } from '../db.js';

// ─── MCQ QUESTIONS ────────────────────────────────────────────────────────────
const mcqQuestions = [

  // ── PYTHON ──────────────────────────────────────────────────────────────────
  { category: 'Python', difficulty: 'Easy', question: 'What is the output of: print(type([]) is list)?', options: ['True', 'False', 'None', 'Error'], correct_answer: 'True' },
  { category: 'Python', difficulty: 'Easy', question: 'Which of the following is used to define a function in Python?', options: ['function', 'def', 'fun', 'define'], correct_answer: 'def' },
  { category: 'Python', difficulty: 'Easy', question: 'What does len("Hello") return?', options: ['4', '5', '6', 'Error'], correct_answer: '5' },
  { category: 'Python', difficulty: 'Easy', question: 'Which data type is immutable in Python?', options: ['list', 'dict', 'tuple', 'set'], correct_answer: 'tuple' },
  { category: 'Python', difficulty: 'Easy', question: 'What is the correct way to create a dictionary in Python?', options: ['d = []', 'd = ()', 'd = {}', 'd = <>'], correct_answer: 'd = {}' },
  { category: 'Python', difficulty: 'Medium', question: 'What is the output of: [x**2 for x in range(5) if x % 2 == 0]?', options: ['[0, 4, 16]', '[0, 1, 4, 9, 16]', '[4, 16]', '[0, 4]'], correct_answer: '[0, 4, 16]' },
  { category: 'Python', difficulty: 'Medium', question: 'What does the *args syntax allow in a Python function?', options: ['A single argument', 'Keyword arguments', 'Multiple positional arguments', 'Default arguments'], correct_answer: 'Multiple positional arguments' },
  { category: 'Python', difficulty: 'Medium', question: 'What is the output of: print("abc".upper()[::-1])?', options: ['ABC', 'CBA', 'abc', 'cba'], correct_answer: 'CBA' },
  { category: 'Python', difficulty: 'Medium', question: 'Which module provides support for regular expressions in Python?', options: ['regex', 're', 'regexp', 'rx'], correct_answer: 're' },
  { category: 'Python', difficulty: 'Hard', question: 'What is the time complexity of searching in a Python dictionary?', options: ['O(n)', 'O(log n)', 'O(1) average', 'O(n²)'], correct_answer: 'O(1) average' },
  { category: 'Python', difficulty: 'Hard', question: 'What does the @staticmethod decorator do in Python?', options: ['Creates a class method', 'Creates a method with no self or cls parameter', 'Makes a method private', 'Overrides the parent method'], correct_answer: 'Creates a method with no self or cls parameter' },
  { category: 'Python', difficulty: 'Hard', question: 'What is the output of: lambda x, y: x if x > y else y applied to (3, 7)?', options: ['3', '7', 'None', 'Error'], correct_answer: '7' },

  // ── JAVA ────────────────────────────────────────────────────────────────────
  { category: 'Java', difficulty: 'Easy', question: 'Which keyword is used to define a class in Java?', options: ['define', 'struct', 'class', 'object'], correct_answer: 'class' },
  { category: 'Java', difficulty: 'Easy', question: 'What is the default value of an int variable in Java?', options: ['null', '0', '1', 'undefined'], correct_answer: '0' },
  { category: 'Java', difficulty: 'Easy', question: 'Which of the following is NOT a Java primitive type?', options: ['int', 'boolean', 'String', 'char'], correct_answer: 'String' },
  { category: 'Java', difficulty: 'Easy', question: 'What does JVM stand for?', options: ['Java Variable Machine', 'Java Virtual Machine', 'Java Verified Module', 'Just Verbose Mode'], correct_answer: 'Java Virtual Machine' },
  { category: 'Java', difficulty: 'Easy', question: 'Which method is the entry point of a Java application?', options: ['run()', 'start()', 'main()', 'init()'], correct_answer: 'main()' },
  { category: 'Java', difficulty: 'Medium', question: 'What is the difference between == and .equals() in Java?', options: ['No difference', '== compares references; .equals() compares values', '== compares values; .equals() compares references', '.equals() works only with primitives'], correct_answer: '== compares references; .equals() compares values' },
  { category: 'Java', difficulty: 'Medium', question: 'Which collection class allows duplicate elements and maintains insertion order?', options: ['HashSet', 'TreeSet', 'ArrayList', 'HashMap'], correct_answer: 'ArrayList' },
  { category: 'Java', difficulty: 'Medium', question: 'What does the "final" keyword do when applied to a variable?', options: ['Makes it thread-safe', 'Makes it a constant', 'Makes it static', 'Makes it private'], correct_answer: 'Makes it a constant' },
  { category: 'Java', difficulty: 'Medium', question: 'Which interface must be implemented to make a class iterable in Java?', options: ['Runnable', 'Comparable', 'Iterable', 'Serializable'], correct_answer: 'Iterable' },
  { category: 'Java', difficulty: 'Hard', question: 'What is the output of: System.out.println(10 + 20 + "30")?', options: ['"102030"', '"3030"', '"30"', '3030'], correct_answer: '"3030"' },
  { category: 'Java', difficulty: 'Hard', question: 'In Java, which garbage collector is optimized for low-latency applications?', options: ['Serial GC', 'Parallel GC', 'G1 GC', 'ZGC'], correct_answer: 'ZGC' },
  { category: 'Java', difficulty: 'Hard', question: 'What does the volatile keyword guarantee in Java multithreading?', options: ['Mutual exclusion', 'Visibility of changes across threads', 'Atomicity of operations', 'Thread synchronization'], correct_answer: 'Visibility of changes across threads' },

  // ── SQL ─────────────────────────────────────────────────────────────────────
  { category: 'SQL', difficulty: 'Easy', question: 'Which SQL statement is used to retrieve data from a database?', options: ['INSERT', 'UPDATE', 'SELECT', 'DELETE'], correct_answer: 'SELECT' },
  { category: 'SQL', difficulty: 'Easy', question: 'What does NULL represent in SQL?', options: ['Zero', 'Empty string', 'Unknown or missing value', 'False'], correct_answer: 'Unknown or missing value' },
  { category: 'SQL', difficulty: 'Easy', question: 'Which clause is used to filter rows in a SELECT query?', options: ['HAVING', 'GROUP BY', 'WHERE', 'ORDER BY'], correct_answer: 'WHERE' },
  { category: 'SQL', difficulty: 'Easy', question: 'What is the correct SQL syntax to select all records from a "Users" table?', options: ['SELECT all FROM Users', 'SELECT * FROM Users', 'GET * FROM Users', 'FETCH Users'], correct_answer: 'SELECT * FROM Users' },
  { category: 'SQL', difficulty: 'Easy', question: 'Which SQL command is used to add a new row to a table?', options: ['ADD', 'APPEND', 'INSERT INTO', 'UPDATE'], correct_answer: 'INSERT INTO' },
  { category: 'SQL', difficulty: 'Medium', question: 'What is the difference between INNER JOIN and LEFT JOIN?', options: ['No difference', 'INNER JOIN returns only matching rows; LEFT JOIN returns all rows from the left table', 'LEFT JOIN returns only non-matching rows', 'INNER JOIN is faster than LEFT JOIN always'], correct_answer: 'INNER JOIN returns only matching rows; LEFT JOIN returns all rows from the left table' },
  { category: 'SQL', difficulty: 'Medium', question: 'Which aggregate function returns the number of rows?', options: ['SUM()', 'AVG()', 'MAX()', 'COUNT()'], correct_answer: 'COUNT()' },
  { category: 'SQL', difficulty: 'Medium', question: 'What does the DISTINCT keyword do in SQL?', options: ['Removes duplicate rows from results', 'Sorts results', 'Filters NULL values', 'Groups results'], correct_answer: 'Removes duplicate rows from results' },
  { category: 'SQL', difficulty: 'Medium', question: 'Which clause is used to filter groups after GROUP BY?', options: ['WHERE', 'HAVING', 'FILTER', 'ORDER BY'], correct_answer: 'HAVING' },
  { category: 'SQL', difficulty: 'Hard', question: 'What is a correlated subquery?', options: ['A subquery that runs once', 'A subquery that references columns from the outer query', 'A subquery in the FROM clause', 'A subquery with GROUP BY'], correct_answer: 'A subquery that references columns from the outer query' },
  { category: 'SQL', difficulty: 'Hard', question: 'What is the difference between DELETE and TRUNCATE in SQL?', options: ['No difference', 'TRUNCATE can be rolled back; DELETE cannot', 'DELETE can be rolled back; TRUNCATE cannot (in most DBs)', 'TRUNCATE deletes specific rows; DELETE removes all'], correct_answer: 'DELETE can be rolled back; TRUNCATE cannot (in most DBs)' },
  { category: 'SQL', difficulty: 'Hard', question: 'What does a window function like ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC) return?', options: ['Total rows per dept', 'Row number within each dept ordered by salary', 'Rank of each employee globally', 'Count of employees'], correct_answer: 'Row number within each dept ordered by salary' },
];

// ─── CODING QUESTIONS ─────────────────────────────────────────────────────────
const codingQuestions = [
  {
    category: 'Arrays',
    difficulty: 'Easy',
    question: 'Two Sum',
    description: `Given an array of integers nums and an integer target, return the indices of the two numbers that add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

Example:
Input: nums = [2, 7, 11, 15], target = 9
Output: [0, 1]   →  nums[0] + nums[1] = 2 + 7 = 9`,
    test_cases: [
      { input: '2 7 11 15\n9', output: '[0, 1]' },
      { input: '3 2 4\n6', output: '[1, 2]' },
      { input: '3 3\n6', output: '[0, 1]' }
    ]
  },
  {
    category: 'Strings',
    difficulty: 'Easy',
    question: 'Reverse Words in a String',
    description: `Given a string s, reverse the order of words.

A word is defined as a sequence of non-space characters. Remove extra spaces.

Example:
Input: "  hello world  "
Output: "world hello"`,
    test_cases: [
      { input: 'the sky is blue', output: 'blue is sky the' },
      { input: '  hello world  ', output: 'world hello' },
      { input: 'a good   example', output: 'example good a' }
    ]
  },
  {
    category: 'Mathematics',
    difficulty: 'Medium',
    question: 'FizzBuzz Summation',
    description: `Given a number N, calculate the sum of all numbers from 1 to N that are divisible by 3 or 5.

Return the sum as an integer.

Example:
Input: N = 10
Output: 33   →  (3 + 5 + 6 + 9 + 10 = 33)`,
    test_cases: [
      { input: '10', output: '33' },
      { input: '15', output: '60' },
      { input: '20', output: '98' },
      { input: '100', output: '2418' }
    ]
  },
  {
    category: 'Arrays',
    difficulty: 'Medium',
    question: 'Find Maximum Subarray Sum',
    description: `Given an integer array nums, find the contiguous subarray (containing at least one number) which has the largest sum and return its sum. (Kadane's Algorithm)

Example:
Input: [-2, 1, -3, 4, -1, 2, 1, -5, 4]
Output: 6   →  [4, -1, 2, 1]`,
    test_cases: [
      { input: '-2 1 -3 4 -1 2 1 -5 4', output: '6' },
      { input: '1', output: '1' },
      { input: '5 4 -1 7 8', output: '23' }
    ]
  },
  {
    category: 'Strings',
    difficulty: 'Medium',
    question: 'Valid Parentheses',
    description: `Given a string s containing only '(', ')', '{', '}', '[', ']', determine if the input string is valid.

Rules:
- Open brackets must be closed by the same type of bracket.
- Open brackets must be closed in the correct order.

Example:
Input: "()[]{}"
Output: true

Input: "(]"
Output: false`,
    test_cases: [
      { input: '()', output: 'true' },
      { input: '()[{}]', output: 'true' },
      { input: '(]', output: 'false' },
      { input: '([)]', output: 'false' }
    ]
  },
  {
    category: 'Dynamic Programming',
    difficulty: 'Hard',
    question: 'Longest Increasing Subsequence',
    description: `Given an integer array nums, return the length of the longest strictly increasing subsequence.

Example:
Input: [10, 9, 2, 5, 3, 7, 101, 18]
Output: 4   →  [2, 3, 7, 101]`,
    test_cases: [
      { input: '10 9 2 5 3 7 101 18', output: '4' },
      { input: '0 1 0 3 2 3', output: '4' },
      { input: '7 7 7 7 7', output: '1' }
    ]
  }
];

// ─── COMMUNICATION QUESTIONS ──────────────────────────────────────────────────
const communicationQuestions = [
  // Introduction & Background
  { category: 'Introduction', difficulty: 'Easy', question: 'Tell me about yourself and your professional background.' },
  { category: 'Introduction', difficulty: 'Easy', question: 'Why are you interested in this position and our company?' },
  { category: 'Introduction', difficulty: 'Easy', question: 'What are your key strengths that make you a good fit for this role?' },

  // Behavioral
  { category: 'Behavioral', difficulty: 'Medium', question: 'Describe a challenging project you worked on. How did you overcome the difficulties?' },
  { category: 'Behavioral', difficulty: 'Medium', question: 'Tell me about a time you had to work under pressure to meet a deadline. What was your approach?' },
  { category: 'Behavioral', difficulty: 'Medium', question: 'Give an example of a conflict you had with a team member and how you resolved it.' },
  { category: 'Behavioral', difficulty: 'Medium', question: 'Describe a situation where you had to learn a new technology or skill quickly. How did you handle it?' },
  { category: 'Behavioral', difficulty: 'Hard', question: 'Tell me about a time you made a significant mistake. What did you learn from it?' },

  // Technical Communication
  { category: 'Technical', difficulty: 'Medium', question: 'How would you explain a complex technical concept to a non-technical stakeholder?' },
  { category: 'Technical', difficulty: 'Medium', question: 'Describe your experience with version control systems like Git. How do you manage branches in a team?' },
  { category: 'Technical', difficulty: 'Hard', question: 'Walk me through how you would design a scalable system for a high-traffic web application.' },
  { category: 'Technical', difficulty: 'Hard', question: 'How do you approach debugging a production issue that is causing system downtime?' },

  // Career Goals
  { category: 'Career', difficulty: 'Easy', question: 'Where do you see yourself professionally in the next 3-5 years?' },
  { category: 'Career', difficulty: 'Easy', question: 'What motivates you in your work and what kind of work environment helps you thrive?' },
  { category: 'Career', difficulty: 'Medium', question: 'How do you stay updated with the latest trends and technologies in your field?' },

  // Problem Solving
  { category: 'Problem Solving', difficulty: 'Medium', question: 'How do you prioritize tasks when you have multiple urgent deadlines?' },
  { category: 'Problem Solving', difficulty: 'Hard', question: 'Describe your approach when you are given an ambiguous problem with unclear requirements.' },
];

// ─── SEED FUNCTION ────────────────────────────────────────────────────────────
async function seed() {
  console.log('🌱 Starting question bank seeder...\n');

  // Seed MCQ Questions
  let mcqAdded = 0;
  for (const q of mcqQuestions) {
    await prisma.technicalQuestion.upsert({
      where: { id: `mcq-${q.category.toLowerCase()}-${q.question.slice(0, 30).replace(/\s+/g, '-').toLowerCase()}` },
      update: {},
      create: {
        id: `mcq-${q.category.toLowerCase()}-${q.question.slice(0, 30).replace(/\s+/g, '-').toLowerCase()}`,
        question: q.question,
        category: q.category,
        difficulty: q.difficulty,
        metadata: {
          options: q.options,
          correct_answer: q.correct_answer,
          type: 'mcq'
        }
      }
    });
    mcqAdded++;
  }
  console.log(`✅ Seeded ${mcqAdded} MCQ questions (Python: 12, Java: 12, SQL: 12)`);

  // Seed Coding Questions
  let codingAdded = 0;
  for (const q of codingQuestions) {
    await prisma.codingQuestion.upsert({
      where: { id: `coding-${q.question.replace(/\s+/g, '-').toLowerCase()}` },
      update: {},
      create: {
        id: `coding-${q.question.replace(/\s+/g, '-').toLowerCase()}`,
        question: q.question,
        category: q.category,
        difficulty: q.difficulty,
        metadata: {
          description: q.description,
          test_cases: q.test_cases,
          type: 'coding'
        }
      }
    });
    codingAdded++;
  }
  console.log(`✅ Seeded ${codingAdded} coding questions`);

  // Seed Communication Questions
  let commAdded = 0;
  for (const q of communicationQuestions) {
    await prisma.communicationQuestion.upsert({
      where: { id: `comm-${q.category.toLowerCase()}-${q.question.slice(0, 30).replace(/\s+/g, '-').toLowerCase()}` },
      update: {},
      create: {
        id: `comm-${q.category.toLowerCase()}-${q.question.slice(0, 30).replace(/\s+/g, '-').toLowerCase()}`,
        question: q.question,
        category: q.category,
        difficulty: q.difficulty,
        metadata: { type: 'communication' }
      }
    });
    commAdded++;
  }
  console.log(`✅ Seeded ${commAdded} communication questions`);

  // Fetch all seeded technical questions
  const allTechQuestions = await prisma.technicalQuestion.findMany();
  
  // Format them for mcqQuestions field in assessments (with correct answer included, sanitized on candidate API retrieve)
  const formattedMcqQuestions = allTechQuestions.map((q, idx) => ({
    id: idx + 1,
    question: q.question,
    options: q.metadata?.options || [],
    correct_answer: q.metadata?.correct_answer || '',
    category: q.category,
    difficulty: q.difficulty
  }));

  // Update existing assessments
  const assessments = await prisma.assessment.findMany();
  for (const assessment of assessments) {
    await prisma.assessment.update({
      where: { id: assessment.id },
      data: {
        mcqQuestions: formattedMcqQuestions,
        mcqCount: formattedMcqQuestions.length
      }
    });
  }
  console.log(`✅ Updated ${assessments.length} assessment templates with seeded MCQ questions.`);

  console.log('\n🎉 Question bank seeding complete!');
  console.log(`   Total: ${mcqAdded + codingAdded + commAdded} questions added`);

  await prisma.$disconnect();
}

seed().catch(e => {
  console.error('❌ Seeder failed:', e.message);
  process.exit(1);
});
