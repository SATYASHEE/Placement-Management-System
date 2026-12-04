import type { TestCategory, TestQuestion } from '@/models/types';

interface BankQuestion {
  category: TestCategory;
  text: string;
  options: string[];
  answerIndex: number;
}

/** Sample MCQ bank used to generate online tests (frontend mock evaluation). */
export const QUESTION_BANK: BankQuestion[] = [
  // Technical
  { category: 'Technical', text: 'Which data structure follows the FIFO order?', options: ['Stack', 'Queue', 'Tree', 'Graph'], answerIndex: 1 },
  { category: 'Technical', text: 'Time complexity of binary search on a sorted array of n elements?', options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'], answerIndex: 1 },
  { category: 'Technical', text: 'Which normal form removes partial dependency?', options: ['1NF', '2NF', '3NF', 'BCNF'], answerIndex: 1 },
  { category: 'Technical', text: 'Which protocol is primarily used to fetch web pages?', options: ['FTP', 'SMTP', 'HTTP', 'SNMP'], answerIndex: 2 },
  { category: 'Technical', text: 'Which CPU scheduling algorithm can cause starvation?', options: ['Round Robin', 'FCFS', 'Priority Scheduling', 'FIFO'], answerIndex: 2 },
  { category: 'Technical', text: 'Which OOP principle hides internal implementation details?', options: ['Inheritance', 'Polymorphism', 'Encapsulation', 'Compilation'], answerIndex: 2 },
  { category: 'Technical', text: 'Which SQL clause filters grouped results?', options: ['WHERE', 'HAVING', 'GROUP WITH', 'ORDER BY'], answerIndex: 1 },
  { category: 'Technical', text: 'What does ACID stand for in database transactions?', options: ['Atomicity, Consistency, Isolation, Durability', 'Accuracy, Consistency, Integrity, Durability', 'Atomicity, Concurrency, Isolation, Recovery', 'Availability, Consistency, Isolation, Durability'], answerIndex: 0 },
  { category: 'Technical', text: 'What is the default port number of HTTPS?', options: ['80', '443', '22', '25'], answerIndex: 1 },
  { category: 'Technical', text: 'Which Java keyword prevents a method from being overridden?', options: ['static', 'final', 'const', 'abstract'], answerIndex: 1 },
  // Aptitude
  { category: 'Aptitude', text: 'A 150 m long train runs at 54 km/h. How many seconds does it take to cross a 300 m bridge?', options: ['20', '30', '25', '35'], answerIndex: 1 },
  { category: 'Aptitude', text: 'If 15% of x is 45, what is x?', options: ['200', '300', '250', '350'], answerIndex: 1 },
  { category: 'Aptitude', text: 'Two numbers are in the ratio 3:5 and their sum is 96. What is the larger number?', options: ['48', '60', '54', '36'], answerIndex: 1 },
  { category: 'Aptitude', text: 'Simple interest on ₹5,000 at 8% per annum for 3 years is?', options: ['₹1,000', '₹1,200', '₹1,400', '₹800'], answerIndex: 1 },
  { category: 'Aptitude', text: 'Find the next number: 2, 6, 12, 20, 30, ?', options: ['40', '42', '44', '48'], answerIndex: 1 },
  { category: 'Aptitude', text: 'Pipe A fills a tank in 10 hours and Pipe B in 15 hours. Together they fill it in (hours)?', options: ['6', '12', '8', '5'], answerIndex: 0 },
  { category: 'Aptitude', text: 'What is the average of the first 10 natural numbers?', options: ['5', '5.5', '6', '4.5'], answerIndex: 1 },
  // Coding
  { category: 'Coding', text: 'What is the output of print(len("Campus"))?', options: ['5', '6', '7', 'Error'], answerIndex: 1 },
  { category: 'Coding', text: 'What is the output of: x = [1, 2, 3]; print(x[-1])', options: ['1', '2', '3', 'Error'], answerIndex: 2 },
  { category: 'Coding', text: 'Typically, what does sizeof(int) return on a 64-bit Linux system in C?', options: ['2', '4', '8', 'Depends on Java'], answerIndex: 1 },
  { category: 'Coding', text: 'Which loop is guaranteed to execute its body at least once in Java?', options: ['for', 'while', 'do-while', 'foreach'], answerIndex: 2 },
  { category: 'Coding', text: 'What does typeof null return in JavaScript?', options: ['null', 'object', 'undefined', 'number'], answerIndex: 1 },
  { category: 'Coding', text: 'Which sorting algorithm has average O(n log n) complexity and is stable?', options: ['Quick Sort', 'Heap Sort', 'Merge Sort', 'Selection Sort'], answerIndex: 2 },
  { category: 'Coding', text: 'What is the primary purpose of a base case in recursion?', options: ['Faster compilation', 'Stop infinite recursion', 'Reduce heap usage only', 'Type checking'], answerIndex: 1 },
];

/** Builds `count` questions for a category, cycling through the bank if needed. */
export function buildQuestions(category: TestCategory, count: number, testId: string, marksPerQuestion: number): TestQuestion[] {
  const pool = QUESTION_BANK.filter((q) => q.category === category);
  const source = pool.length ? pool : QUESTION_BANK;
  return Array.from({ length: count }, (_, i) => {
    const q = source[i % source.length];
    return {
      id: `${testId}-q${i + 1}`,
      text: q.text,
      options: q.options,
      answerIndex: q.answerIndex,
      marks: marksPerQuestion,
    };
  });
}

/** Frontend-only evaluation of a test attempt. */
export function computeScore(
  questions: TestQuestion[],
  answers: Record<string, number>,
): { score: number; correct: number; total: number } {
  let score = 0;
  let correct = 0;
  let total = 0;
  for (const q of questions) {
    total += q.marks;
    if (answers[q.id] === q.answerIndex) {
      score += q.marks;
      correct += 1;
    }
  }
  return { score: Math.round(score * 100) / 100, correct, total: Math.round(total * 100) / 100 };
}
