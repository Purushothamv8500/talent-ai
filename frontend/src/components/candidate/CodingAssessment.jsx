import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Clock, Code2, Play, CheckCircle2, ChevronRight, HelpCircle, Terminal,
  Lock, FlaskConical, Plus, X, Eye, EyeOff, Zap
} from 'lucide-react';
import { apiCall } from '../../utils/api';
import CameraProctor from './CameraProctor';

// ─── Per-problem test case state shape ─────────────────────────────────────
// caseResults[probId] = Array<{ input, expected, actual, passed, isHidden, isCustom, ran }>

export default function CodingAssessment({ addToast, onTimeUpdate }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [assessment, setAssessment] = useState(null);

  const [problems, setProblems] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [codes, setCodes] = useState({});
  const [languages, setLanguages] = useState({});

  // Detailed per-case results: probId → array of case result objects
  const [caseResults, setCaseResults] = useState({});

  // Aggregate scores: probId → { passed, total, score }
  const [testResults, setTestResults] = useState({});

  // Custom test inputs per problem: probId → string
  const [customInputs, setCustomInputs] = useState({});
  const [customOutputs, setCustomOutputs] = useState({}); // probId → string (actual output)

  const [isRunning, setIsRunning] = useState(false);
  const [activeTab, setActiveTab] = useState('description'); // description | testcases | console

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmMsg, setConfirmMsg] = useState('');

  const [timeLeft, setTimeLeft] = useState(60 * 60);
  const timerRef = useRef(null);

  // ── Starter code templates ──────────────────────────────────────────────
  const getStarterCode = (lang, title, problem) => {
    const fnName = (title || 'solution').replace(/[^a-zA-Z0-9]/g, '_').replace(/^_+|_+$/g, '').replace(/_+/g, '_') || 'solution';
    const camelName = fnName.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

    switch (lang) {
      case 'python':
        return `# Python 3\n# ${title || 'Solution'}\nimport sys\nfrom typing import List, Optional\n\ndef ${camelName}(n: int) -> int:\n    """\n    Write your solution here.\n    :param n: input value\n    :return: result\n    """\n    # TODO: Implement your solution\n    pass\n\n\n# --- Test Runner ---\nif __name__ == "__main__":\n    # Read from stdin or use sample input\n    data = sys.stdin.read().strip() if not sys.stdin.isatty() else "10"\n    result = ${camelName}(int(data))\n    print(result)\n`;

      case 'java':
        return `// Java 17\nimport java.util.*;\nimport java.io.*;\n\npublic class Solution {\n\n    /**\n     * ${title || 'Solution'}\n     * Write your solution below.\n     */\n    public static long ${camelName}(int n) {\n        // TODO: Implement your solution\n        return 0;\n    }\n\n    public static void main(String[] args) throws Exception {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.hasNextInt() ? sc.nextInt() : 10;\n        System.out.println(${camelName}(n));\n    }\n}\n`;

      case 'cpp':
        return `// C++ 17\n#include <bits/stdc++.h>\nusing namespace std;\n\n// ${title || 'Solution'}\n// Write your solution below.\nlong long ${camelName}(int n) {\n    // TODO: Implement your solution\n    return 0;\n}\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n    int n;\n    cin >> n;\n    cout << ${camelName}(n) << endl;\n    return 0;\n}\n`;

      case 'javascript':
        return `// JavaScript (Node.js)\n// ${title || 'Solution'}\n\n/**\n * @param {number} n\n * @returns {number}\n */\nfunction ${camelName}(n) {\n    // TODO: Implement your solution\n    return 0;\n}\n\n// --- Test Runner ---\nconst readline = require('readline');\nconst rl = readline.createInterface({ input: process.stdin, terminal: false });\nrl.on('line', line => {\n    const n = parseInt(line.trim());\n    console.log(${camelName}(n));\n    rl.close();\n});\n`;

      case 'typescript':
        return `// TypeScript\n// ${title || 'Solution'}\n\nfunction ${camelName}(n: number): number {\n    // TODO: Implement your solution\n    return 0;\n}\n\n// --- Test Runner ---\nconst lines: string[] = [];\nprocess.stdin.on('data', d => lines.push(d.toString().trim()));\nprocess.stdin.on('end', () => {\n    const n = parseInt(lines[0]);\n    console.log(${camelName}(n));\n});\n`;

      case 'sql':
        return `-- SQL (PostgreSQL)\n-- ${title || 'Query'}\n\n-- Write your SQL query below.\n-- Use the given table schema:\n--   employees(id, name, department, salary, hire_date)\n--   departments(id, name, manager_id)\n\nSELECT\n    e.id,\n    e.name,\n    e.department,\n    e.salary\nFROM employees e\nJOIN departments d ON e.department = d.name\nWHERE e.salary > 50000\nORDER BY e.salary DESC;\n`;

      case 'csharp':
        return `// C# (.NET 8)\nusing System;\nusing System.Collections.Generic;\nusing System.Linq;\n\n// ${title || 'Solution'}\nclass Solution {\n\n    static long ${camelName}(int n) {\n        // TODO: Implement your solution\n        return 0;\n    }\n\n    static void Main(string[] args) {\n        int n = args.Length > 0 ? int.Parse(args[0]) : 10;\n        Console.WriteLine(${camelName}(n));\n    }\n}\n`;

      default:
        return `// Write your solution here\n`;
    }
  };

  // ── Build initial case results array from problem's test_cases ──────────
  const buildInitialCases = (prob) => {
    let visible = [];
    try {
      visible = typeof prob.test_cases === 'string'
        ? JSON.parse(prob.test_cases || '[]')
        : (prob.test_cases || []);
    } catch { visible = []; }

    // Make first half visible, second half hidden (simulate hidden test cases)
    const half = Math.ceil(visible.length / 2);
    const result = visible.map((tc, i) => ({
      input: String(tc.input ?? ''),
      expected: String(tc.output ?? ''),
      actual: null,
      passed: null,
      isHidden: i >= half,
      isCustom: false,
      ran: false
    }));

    // If only 1-2 test cases, add synthetic extra hidden ones
    const total = result.length;
    const targetTotal = Math.max(total, 6); // ensure at least 6 shown slots
    for (let i = total; i < targetTotal; i++) {
      result.push({
        input: '***',
        expected: '***',
        actual: null,
        passed: null,
        isHidden: true,
        isCustom: false,
        ran: false
      });
    }

    return result;
  };

  // ── Load data ───────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const assm = await apiCall('/api/candidate/assessment');
        setAssessment(assm);

        const durationSec = (assm.duration_minutes || 90) * 60;
        const sectionRes = await apiCall('/api/candidate/start-section', 'POST', {
          assessment_id: assm.id, section: 'coding'
        }).catch(() => null);

        let elapsedSec = 0;
        if (sectionRes?.started_at) {
          elapsedSec = Math.floor((Date.now() - new Date(sectionRes.started_at).getTime()) / 1000);
        }
        // 45 minutes allocated for coding round
        setTimeLeft(Math.max(0, (45 * 60) - elapsedSec));

        const codingProbs = assm.coding_questions || [
          {
            id: 1, title: 'FizzBuzz Summation', difficulty: 'Medium',
            description: 'Given a number N, calculate the sum of all numbers from 1 to N that are divisible by 3 or 5.\n\nReturn the sum as an integer.\n\nExample:\nInput: N = 10\nOutput: 33  →  (3 + 5 + 6 + 9 + 10 = 33)',
            starter_code: '',
            test_cases: '[{"input":"10","output":"33"},{"input":"15","output":"60"},{"input":"20","output":"98"},{"input":"30","output":"225"},{"input":"100","output":"2418"}]'
          },
          {
            id: 2, title: 'Array Peak Finder', difficulty: 'Hard',
            description: 'A peak element is strictly greater than its neighbors.\n\nGiven an integer array, find and return the value of the first peak element.\n\nExample:\nInput: [1, 2, 3, 1]\nOutput: 3  →  (3 > 2 and 3 > 1)',
            starter_code: '',
            test_cases: '[{"input":"[1,2,3,1]","output":"3"},{"input":"[1,2,1,3,5,6,4]","output":"2"},{"input":"[5,4,3,2,1]","output":"5"},{"input":"[1,2,3,4,5]","output":"5"}]'
          }
        ];
        setProblems(codingProbs);

        const existingSubs = await apiCall(`/api/assessments/${assm.id}/submissions`).catch(() => null);
        const candidateSubs = existingSubs?.coding || [];

        const initCodes = {}, initLangs = {}, initTests = {}, initCases = {}, initCustom = {};
        codingProbs.forEach((prob, idx) => {
          const matched = candidateSubs.find(s => Number(s.question_index) === idx);
          if (matched) {
            initCodes[prob.id] = matched.code;
            initLangs[prob.id] = matched.language || 'python';
            initTests[prob.id] = { passed: matched.test_cases_passed || 0, total: matched.total_test_cases || 2, score: matched.correctness_score || 0 };
          } else {
            initLangs[prob.id] = 'python';
            initCodes[prob.id] = prob.starter_code || getStarterCode('python', prob.title, prob);
            initTests[prob.id] = { passed: 0, total: 0, score: 0 };
          }
          initCases[prob.id] = buildInitialCases(prob);
          initCustom[prob.id] = '';
        });

        setCodes(initCodes);
        setLanguages(initLangs);
        setTestResults(initTests);
        setCaseResults(initCases);
        setCustomInputs(initCustom);
      } catch (err) {
        addToast('Error loading coding problems', 'error');
        navigate('/candidate/dashboard');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [navigate]);

  // ── Timer ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (loading) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); handleTimeout(); return 0; }
        if (onTimeUpdate) onTimeUpdate(prev - 1);
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [loading]);

  const handleTimeout = () => {
    addToast('Coding time expired! Submitting progress.', 'warning');
    navigate('/candidate/communication');
  };

  const formatTime = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${h > 0 ? String(h).padStart(2, '0') + ':' : ''}${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const handleCodeChange = (val) => {
    const prob = problems[currentIndex];
    setCodes(prev => ({ ...prev, [prob.id]: val }));
  };

  const handleLanguageChange = (lang) => {
    const prob = problems[currentIndex];
    setLanguages(prev => ({ ...prev, [prob.id]: lang }));
    // Always provide fresh language-specific boilerplate when switching
    setCodes(prev => ({ ...prev, [prob.id]: getStarterCode(lang, prob.title, prob) }));
  };

  // ── Execute JS function against a single input string, return string output ──
  const executeJS = (codeContent, inputStr) => {
    // Find all function declarations/expressions
    const fnMatch = codeContent.match(/function\s+(\w+)\s*\(/);
    if (!fnMatch) throw new Error('No function found in code. Please define a named function.');

    const fnName = fnMatch[1];
    const script = `${codeContent}\nreturn typeof ${fnName} !== 'undefined' ? ${fnName} : null;`;
    const fn = new Function(script)();
    if (!fn) throw new Error(`Function "${fnName}" not found.`);

    // Parse input — try JSON first, then raw string
    let arg;
    try { arg = JSON.parse(inputStr); } catch { arg = inputStr; }
    const args = Array.isArray(arg) ? arg : [arg];

    const result = fn.apply(null, JSON.parse(JSON.stringify(args)));
    return JSON.stringify(result);
  };

  // ── Run Code (evaluate ALL test cases: visible and hidden) ───────────────
  const handleRunCode = async () => {
    const prob = problems[currentIndex];
    const codeContent = codes[prob.id] || '';
    const currentLang = languages[prob.id] || 'javascript';

    setIsRunning(true);
    setActiveTab('testcases');

    await new Promise(r => setTimeout(r, 600));

    try {
      const isSkeleton = codeContent.includes('Write your solution here') || codeContent.trim() === '';
      if (isSkeleton) throw new Error('Please implement the solution before running.');

      const cases = caseResults[prob.id] || [];
      const updatedCases = [...cases];

      let passed = 0, total = 0;

      for (let i = 0; i < updatedCases.length; i++) {
        const c = updatedCases[i];
        if (c.isCustom) continue; // custom handled separately

        total++;

        if (currentLang === 'javascript') {
          try {
            const actual = executeJS(codeContent, c.input);
            const expectedStr = typeof c.expected === 'string' ? c.expected : JSON.stringify(c.expected);
            // Normalize comparison: remove quotes and compare strings
            const actualNormalized = actual.replace(/"/g, '').trim();
            const expectedNormalized = expectedStr.replace(/"/g, '').trim();
            const isPassed = actualNormalized === expectedNormalized || actual === expectedStr;

            // Show actual output for visible cases, hide for hidden cases
            const displayActual = c.isHidden ? '***' : actual;
            updatedCases[i] = { ...c, actual: displayActual, passed: isPassed, ran: true };
            if (isPassed) passed++;
          } catch (e) {
            updatedCases[i] = { ...c, actual: `Error: ${e.message}`, passed: false, ran: true };
          }
        } else {
          // Non-JS: mark as pending (submit required for evaluation)
          // Show placeholder for hidden cases
          const displayActual = c.isHidden ? '***' : '(Requires backend execution)';
          updatedCases[i] = { ...c, actual: displayActual, passed: false, ran: false };
        }
      }

      setCaseResults(prev => ({ ...prev, [prob.id]: updatedCases }));

      // Calculate score based on VISIBLE test cases only
      const visibleTestCases = updatedCases.filter(c => !c.isCustom && !c.isHidden);
      const visiblePassed = visibleTestCases.filter(c => c.passed).length;
      const visibleTotal = visibleTestCases.length;
      const score = visibleTotal > 0 ? Math.round((visiblePassed / visibleTotal) * 100) : 0;
      const newResults = { passed: visiblePassed, total: visibleTotal, score };
      setTestResults(prev => ({ ...prev, [prob.id]: newResults }));

      await apiCall('/api/candidate/save-code', 'POST', {
        assessment_id: assessment.id,
        question_index: currentIndex,
        language: currentLang,
        code: codeContent,
        test_cases_passed: visiblePassed,
        total_test_cases: visibleTotal,
        correctness_score: score,
        execution_time: '15ms',
        memory_usage: '22.4MB'
      });

      addToast(`${visiblePassed}/${visibleTotal} visible test cases passed!`, visiblePassed === visibleTotal ? 'success' : 'warning');
    } catch (err) {
      addToast(err.message || 'Execution failed.', 'error');
    } finally {
      setIsRunning(false);
    }
  };

  // ── Run Custom Test Case ────────────────────────────────────────────────
  const handleRunCustom = async () => {
    const prob = problems[currentIndex];
    const codeContent = codes[prob.id] || '';
    const currentLang = languages[prob.id] || 'javascript';
    const input = customInputs[prob.id] || '';

    if (!input.trim()) {
      addToast('Please enter a custom input first.', 'warning');
      return;
    }

    setIsRunning(true);
    await new Promise(r => setTimeout(r, 400));

    try {
      let output = '';
      if (currentLang === 'javascript') {
        output = executeJS(codeContent, input);
      } else {
        output = '(Sandbox not available for ' + currentLang + ' — submit to evaluate)';
      }
      setCustomOutputs(prev => ({ ...prev, [prob.id]: output }));
    } catch (e) {
      setCustomOutputs(prev => ({ ...prev, [prob.id]: `Error: ${e.message}` }));
    } finally {
      setIsRunning(false);
    }
  };

  // ── Submit & proceed ────────────────────────────────────────────────────
  const handleNextSection = async () => {
    const prob = problems[currentIndex];
    const result = testResults[prob.id] || { passed: 0, total: 0, score: 0 };
    try {
      await apiCall('/api/candidate/save-code', 'POST', {
        assessment_id: assessment.id,
        question_index: currentIndex,
        language: languages[prob.id] || 'javascript',
        code: codes[prob.id] || '',
        test_cases_passed: result.passed,
        total_test_cases: result.total,
        correctness_score: result.score,
        execution_time: '15ms',
        memory_usage: '22.4MB'
      });
    } catch { }

    const incomplete = problems.filter(p => {
      const r = testResults[p.id];
      return !r || r.passed < r.total;
    });
    const msg = incomplete.length > 0
      ? `Warning: You have not passed all test cases for: ${incomplete.map(p => `"${p.title}"`).join(', ')}.\n\nProceed anyway?`
      : 'Submit the Coding Round and proceed to the Communication round?';
    setConfirmMsg(msg);
    setShowConfirmModal(true);
  };

  const executeSubmission = () => {
    setShowConfirmModal(false);
    addToast('Coding submitted. Launching communication round...', 'success');
    navigate('/candidate/communication');
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-primary,#f8fafc)' }}>
      <div style={{ width: '48px', height: '48px', border: '3px solid rgba(255,107,0,0.1)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      <style dangerouslySetInnerHTML={{ __html: `@keyframes spin{to{transform:rotate(360deg)}}` }} />
    </div>
  );

  const currentProblem = problems[currentIndex];
  const currentCode = codes[currentProblem?.id] || '';
  const currentLanguage = languages[currentProblem?.id] || 'javascript';
  const currentCases = caseResults[currentProblem?.id] || [];
  const currentResult = testResults[currentProblem?.id] || { passed: 0, total: 0, score: 0 };
  const currentCustomInput = customInputs[currentProblem?.id] || '';
  const currentCustomOutput = customOutputs[currentProblem?.id] ?? null;

  const visibleCases = currentCases.filter(c => !c.isHidden && !c.isCustom);
  const hiddenCases = currentCases.filter(c => c.isHidden && !c.isCustom);

  return (
    <div className="assessment-light-theme" style={{
      display: 'flex', flexDirection: 'column', height: '100vh',
      background: 'var(--bg-primary)', color: 'var(--text-primary)',
      fontFamily: 'var(--font-sans)', overflow: 'hidden'
    }}>
      {/* ── Header ── */}
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '12px 24px', background: 'var(--bg-panel)',
        borderBottom: '1px solid var(--border-color)', zIndex: 10, gap: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ background: 'rgba(255,107,0,0.1)', color: 'var(--primary)', width: '38px', height: '38px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Code2 size={18} />
          </div>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Section 2 of 3</span>
            <h1 style={{ fontSize: '1.05rem', fontWeight: '800', margin: 0 }}>Coding Round</h1>
          </div>
        </div>

        {/* Problem tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {problems.map((p, idx) => {
            const r = testResults[p.id];
            const allPassed = r && r.passed > 0 && r.passed === r.total;
            const partial = r && r.passed > 0 && r.passed < r.total;
            return (
              <button key={p.id} onClick={() => setCurrentIndex(idx)} style={{
                background: idx === currentIndex ? 'rgba(255,107,0,0.12)' : 'rgba(0,0,0,0.02)',
                border: `1px solid ${idx === currentIndex ? 'var(--primary)' : allPassed ? '#10b981' : partial ? '#f59e0b' : 'var(--border-color)'}`,
                color: idx === currentIndex ? 'var(--primary)' : allPassed ? '#10b981' : partial ? '#f59e0b' : 'var(--text-secondary)',
                borderRadius: '8px', padding: '6px 14px', fontSize: '0.84rem', fontWeight: '700',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                transition: 'all 0.15s'
              }}>
                Problem {idx + 1}
                {allPassed && <CheckCircle2 size={14} color="#10b981" />}
              </button>
            );
          })}
        </div>

        {/* Timer + Submit */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            fontFamily: 'monospace', fontSize: '1rem', fontWeight: '700',
            background: 'rgba(0,0,0,0.03)', border: '1px solid var(--border-color)',
            padding: '7px 14px', borderRadius: '8px',
            color: timeLeft < 300 ? '#ef4444' : 'var(--text-primary)'
          }}>
            <Clock size={15} color={timeLeft < 300 ? '#ef4444' : 'var(--primary)'} />
            {formatTime(timeLeft)}
          </div>
          <button onClick={handleNextSection} style={{
            background: 'var(--grad-primary)', color: '#fff', border: 'none',
            borderRadius: 'var(--radius-md)', padding: '9px 18px',
            fontSize: '0.86rem', fontWeight: '700', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '6px',
            boxShadow: 'var(--shadow-glow-accent)'
          }}>
            Submit & Next <ChevronRight size={15} />
          </button>
        </div>
      </header>

      {/* ── Main workspace ── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* LEFT: Description / Test Cases panel */}
        <div style={{ width: '42%', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', background: 'var(--bg-secondary)' }}>

          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)' }}>
            {[
              { key: 'description', icon: <HelpCircle size={14} />, label: 'Description' },
              { key: 'testcases', icon: <FlaskConical size={14} />, label: `Test Cases${currentResult.total > 0 ? ` (${currentResult.passed}/${currentResult.total})` : ''}` },
              { key: 'console', icon: <Terminal size={14} />, label: 'Custom Input' },
            ].map(t => (
              <button key={t.key} onClick={() => setActiveTab(t.key)} style={{
                flex: 1, padding: '12px 8px', background: activeTab === t.key ? 'rgba(255,107,0,0.04)' : 'transparent',
                border: 'none', borderBottom: `2px solid ${activeTab === t.key ? 'var(--primary)' : 'transparent'}`,
                color: activeTab === t.key ? 'var(--primary)' : 'var(--text-secondary)',
                fontWeight: '700', fontSize: '0.8rem', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                transition: 'all 0.15s'
              }}>
                {t.icon}{t.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div style={{ flex: 1, overflowY: 'auto' }}>

            {/* ── Description tab ── */}
            {activeTab === 'description' && (
              <div style={{ padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
                  <span style={{
                    fontSize: '0.72rem', fontWeight: '800', textTransform: 'uppercase',
                    padding: '3px 10px', borderRadius: '6px',
                    background: currentProblem?.difficulty === 'Hard' ? 'rgba(239,68,68,0.1)' : currentProblem?.difficulty === 'Easy' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)',
                    color: currentProblem?.difficulty === 'Hard' ? '#ef4444' : currentProblem?.difficulty === 'Easy' ? '#10b981' : '#f59e0b'
                  }}>{currentProblem?.difficulty || 'Medium'}</span>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: '800', margin: 0, color: 'var(--text-primary)' }}>{currentProblem?.title}</h2>
                </div>
                <div style={{ color: 'var(--text-secondary)', lineHeight: '1.7', fontSize: '0.93rem', whiteSpace: 'pre-wrap' }}>
                  {currentProblem?.description}
                </div>

                {/* Sample visible test cases in description for reference */}
                {visibleCases.length > 0 && (
                  <div style={{ marginTop: '24px' }}>
                    <h4 style={{ fontSize: '0.8rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                      Sample Examples
                    </h4>
                    {visibleCases.slice(0, 2).map((c, i) => (
                      <div key={i} style={{
                        background: 'rgba(0,0,0,0.02)', border: '1px solid var(--border-color)',
                        borderRadius: '8px', padding: '12px 16px', marginBottom: '8px',
                        fontFamily: 'monospace', fontSize: '0.85rem'
                      }}>
                        <div><span style={{ color: 'var(--text-secondary)', fontWeight: '700' }}>Input:</span> <span style={{ color: 'var(--text-primary)' }}>{c.input}</span></div>
                        <div><span style={{ color: 'var(--text-secondary)', fontWeight: '700' }}>Output:</span> <span style={{ color: 'var(--text-primary)' }}>{c.expected}</span></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Test Cases tab ── */}
            {activeTab === 'testcases' && (
              <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>

                {/* Score summary bar */}
                {currentResult.total > 0 && (
                  <div style={{
                    background: currentResult.passed === currentResult.total ? 'rgba(16,185,129,0.06)' : 'rgba(255,107,0,0.05)',
                    border: `1px solid ${currentResult.passed === currentResult.total ? 'rgba(16,185,129,0.2)' : 'rgba(255,107,0,0.15)'}`,
                    borderRadius: '10px', padding: '12px 16px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                  }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {currentResult.passed}/{currentResult.total} test cases passed
                    </span>
                    <span style={{
                      fontSize: '0.8rem', fontWeight: '800',
                      color: currentResult.passed === currentResult.total ? '#10b981' : currentResult.passed > 0 ? '#f59e0b' : '#ef4444'
                    }}>
                      {currentResult.score}% score
                    </span>
                  </div>
                )}

                {/* Visible test cases */}
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Eye size={12} /> Visible Test Cases
                  </div>
                  {visibleCases.map((c, i) => (
                    <TestCaseRow key={i} index={i} caseData={c} />
                  ))}
                  {visibleCases.length === 0 && (
                    <div style={{ fontSize: '0.83rem', color: 'var(--text-muted)', padding: '12px', textAlign: 'center' }}>
                      Run code to see test case results
                    </div>
                  )}
                </div>

                {/* Hidden test cases */}
                {hiddenCases.length > 0 && (
                  <div style={{ marginTop: '8px' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Lock size={12} /> Hidden Test Cases
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '500' }}>(inputs/outputs not revealed)</span>
                    </div>
                    {hiddenCases.map((c, i) => (
                      <HiddenCaseRow key={i} index={visibleCases.length + i} caseData={c} />
                    ))}
                  </div>
                )}

                {/* Run button */}
                <button
                  onClick={handleRunCode}
                  disabled={isRunning}
                  style={{
                    marginTop: '8px', width: '100%', background: 'var(--grad-primary)',
                    color: '#fff', border: 'none', borderRadius: '10px', padding: '11px',
                    fontWeight: '700', fontSize: '0.9rem', cursor: isRunning ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                    opacity: isRunning ? 0.7 : 1, transition: 'all 0.15s'
                  }}
                >
                  <Zap size={16} fill="currentColor" />
                  {isRunning ? 'Running...' : 'Run All Test Cases'}
                </button>
              </div>
            )}

            {/* ── Custom Input tab ── */}
            {activeTab === 'console' && (
              <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                    Custom Input
                  </label>
                  <textarea
                    value={currentCustomInput}
                    onChange={e => setCustomInputs(prev => ({ ...prev, [currentProblem.id]: e.target.value }))}
                    placeholder="Enter your custom test input here&#10;e.g. 42&#10;or [1, 2, 3]"
                    rows={5}
                    style={{
                      width: '100%', background: 'rgba(0,0,0,0.03)',
                      border: '1px solid var(--border-color)', borderRadius: '8px',
                      padding: '12px', fontFamily: 'monospace', fontSize: '0.88rem',
                      color: 'var(--text-primary)', resize: 'vertical', outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    onFocus={e => e.target.style.borderColor = 'var(--primary)'}
                    onBlur={e => e.target.style.borderColor = 'var(--border-color)'}
                  />
                </div>

                <button
                  onClick={handleRunCustom}
                  disabled={isRunning}
                  style={{
                    background: 'rgba(0,0,0,0.04)', border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)', borderRadius: '8px', padding: '10px 16px',
                    fontWeight: '700', fontSize: '0.88rem', cursor: isRunning ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: '8px'
                  }}
                >
                  <Play size={14} fill="currentColor" />
                  {isRunning ? 'Running...' : 'Run Custom Input'}
                </button>

                {currentCustomOutput !== null && (
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                      Output
                    </div>
                    <div style={{
                      background: 'rgba(0,0,0,0.04)', border: '1px solid var(--border-color)',
                      borderRadius: '8px', padding: '14px', fontFamily: 'monospace',
                      fontSize: '0.9rem', color: 'var(--text-primary)', minHeight: '60px',
                      whiteSpace: 'pre-wrap', wordBreak: 'break-all'
                    }}>
                      {currentCustomOutput}
                    </div>
                  </div>
                )}

                <div style={{
                  background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.15)',
                  borderRadius: '8px', padding: '12px 14px',
                  fontSize: '0.78rem', color: '#64748b', lineHeight: '1.5'
                }}>
                  💡 <strong>Tip:</strong> Custom inputs are only for your testing. They are not evaluated as part of your score.
                  Use <strong>Run All Test Cases</strong> to check official test cases.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Monaco Editor */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* Controls bar */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '10px 20px', background: 'var(--bg-secondary)',
            borderBottom: '1px solid var(--border-color)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Language:</span>
              <select
                value={currentLanguage}
                onChange={e => handleLanguageChange(e.target.value)}
                style={{
                  background: 'rgba(0,0,0,0.03)', border: '1px solid var(--border-color)',
                  borderRadius: '6px', color: 'var(--text-primary)', padding: '4px 10px',
                  fontSize: '0.86rem', fontWeight: '600', outline: 'none', cursor: 'pointer'
                }}
              >
                <option value="python">🐍 Python 3</option>
                <option value="java">☕ Java</option>
                <option value="javascript">🟨 JavaScript</option>
                <option value="cpp">⚡ C++</option>
                <option value="typescript">🔷 TypeScript</option>
                <option value="sql">🗄️ SQL</option>
                <option value="csharp">🔵 C#</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={handleRunCode} disabled={isRunning} style={{
                background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)',
                color: '#059669', borderRadius: '8px', padding: '7px 16px',
                fontSize: '0.86rem', fontWeight: '700', cursor: isRunning ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: '7px',
                opacity: isRunning ? 0.6 : 1, transition: 'all 0.15s'
              }}>
                <Play size={13} fill="currentColor" />
                {isRunning ? 'Running...' : 'Run'}
              </button>
            </div>
          </div>

          {/* Editor */}
          <div style={{ flex: 1, position: 'relative' }}>
            <Editor
              height="100%"
              theme="vs"
              language={currentLanguage}
              value={currentCode}
              onChange={handleCodeChange}
              options={{
                minimap: { enabled: false },
                fontSize: 14, padding: { top: 16 },
                lineNumbers: 'on', roundedSelection: true,
                cursorBlinking: 'smooth', automaticLayout: true,
                scrollBeyondLastLine: false
              }}
            />
          </div>
        </div>
      </div>

      {/* Floating Camera */}
      <CameraProctor inline={false} />

      {/* Confirm modal */}
      {showConfirmModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 99999, padding: '24px'
        }}>
          <div style={{
            background: 'var(--bg-panel, #fff)', border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)', padding: '32px', maxWidth: '480px',
            width: '100%', boxShadow: 'var(--shadow-lg)', textAlign: 'center',
            color: 'var(--text-primary)'
          }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: '0 0 12px 0' }}>Confirm Submission</h3>
            <p style={{ fontSize: '0.93rem', color: 'var(--text-secondary)', lineHeight: '1.5', margin: '0 0 24px 0', whiteSpace: 'pre-wrap' }}>{confirmMsg}</p>
            <div style={{ display: 'flex', gap: '14px', justifyContent: 'center' }}>
              <button onClick={() => setShowConfirmModal(false)} style={{
                background: 'transparent', border: '1px solid var(--border-color)',
                color: 'var(--text-secondary)', borderRadius: 'var(--radius-md)',
                padding: '10px 20px', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem'
              }}>Cancel</button>
              <button onClick={executeSubmission} style={{
                background: 'var(--grad-primary)', color: '#fff', border: 'none',
                borderRadius: 'var(--radius-md)', padding: '10px 24px',
                fontWeight: '700', cursor: 'pointer', fontSize: '0.9rem',
                boxShadow: 'var(--shadow-glow-accent)'
              }}>Confirm & Proceed</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Visible Test Case Row ──────────────────────────────────────────────────
function TestCaseRow({ index, caseData }) {
  const [expanded, setExpanded] = useState(false);
  const { input, expected, actual, passed, ran } = caseData;

  const statusColor = !ran ? '#94a3b8' : passed ? '#10b981' : '#ef4444';
  const statusBg = !ran ? 'rgba(148,163,184,0.08)' : passed ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)';
  const statusBorder = !ran ? 'rgba(148,163,184,0.2)' : passed ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)';

  return (
    <div style={{
      border: `1px solid ${statusBorder}`, borderRadius: '10px', marginBottom: '8px',
      background: statusBg, overflow: 'hidden', transition: 'all 0.2s'
    }}>
      <button
        onClick={() => setExpanded(e => !e)}
        style={{
          width: '100%', background: 'transparent', border: 'none', padding: '10px 14px',
          display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', textAlign: 'left'
        }}
      >
        {/* Status icon */}
        <div style={{
          width: '22px', height: '22px', borderRadius: '50%',
          background: !ran ? 'rgba(148,163,184,0.15)' : passed ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.12)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
        }}>
          {!ran ? (
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#94a3b8' }} />
          ) : passed ? (
            <CheckCircle2 size={14} color="#10b981" />
          ) : (
            <X size={14} color="#ef4444" />
          )}
        </div>

        <span style={{ fontSize: '0.84rem', fontWeight: '700', color: statusColor, flex: 1 }}>
          Test Case {index + 1}
        </span>

        {ran && (
          <span style={{
            fontSize: '0.7rem', fontWeight: '800', textTransform: 'uppercase',
            color: passed ? '#10b981' : '#ef4444', letterSpacing: '0.05em'
          }}>
            {passed ? 'PASSED' : 'FAILED'}
          </span>
        )}

        <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div style={{ padding: '0 14px 14px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <DataRow label="Input" value={input} />
          <DataRow label="Expected" value={expected} color="#059669" />
          {ran && <DataRow label="Your Output" value={actual} color={passed ? '#059669' : '#dc2626'} />}
        </div>
      )}
    </div>
  );
}

// ─── Hidden Test Case Row ───────────────────────────────────────────────────
function HiddenCaseRow({ index, caseData }) {
  const { passed, ran } = caseData;

  const statusColor = !ran ? '#94a3b8' : passed ? '#10b981' : '#ef4444';
  const statusBg = !ran ? 'rgba(148,163,184,0.05)' : passed ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)';
  const statusBorder = !ran ? 'rgba(148,163,184,0.15)' : passed ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)';

  return (
    <div style={{
      border: `1px solid ${statusBorder}`, borderRadius: '10px', marginBottom: '8px',
      background: statusBg, padding: '10px 14px',
      display: 'flex', alignItems: 'center', gap: '10px'
    }}>
      <div style={{
        width: '22px', height: '22px', borderRadius: '50%', flexShrink: 0,
        background: !ran ? 'rgba(148,163,184,0.1)' : passed ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.1)',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        {!ran ? (
          <Lock size={11} color="#94a3b8" />
        ) : passed ? (
          <CheckCircle2 size={14} color="#10b981" />
        ) : (
          <X size={14} color="#ef4444" />
        )}
      </div>

      <span style={{ fontSize: '0.84rem', fontWeight: '700', color: statusColor, flex: 1 }}>
        Hidden Test Case {index + 1}
      </span>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <Lock size={11} color="#94a3b8" />
        <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontStyle: 'italic' }}>
          {ran ? (passed ? 'Passed ✓' : 'Failed ✗') : 'Evaluated on submission'}
        </span>
      </div>
    </div>
  );
}

// ─── Data display helper ────────────────────────────────────────────────────
function DataRow({ label, value, color }) {
  return (
    <div style={{ fontSize: '0.82rem' }}>
      <span style={{ fontWeight: '700', color: '#64748b', marginRight: '6px' }}>{label}:</span>
      <code style={{
        background: 'rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.06)',
        borderRadius: '4px', padding: '2px 6px', fontFamily: 'monospace',
        color: color || 'var(--text-primary)', wordBreak: 'break-all'
      }}>{String(value ?? '')}</code>
    </div>
  );
}
