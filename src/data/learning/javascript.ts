import { src } from "../src";
import type { LearningPath } from "./types";

export const javascriptPath: LearningPath = {
  id: "javascript",
  title: "JavaScript Basics",
  description: "The language of the web. Make pages and apps come alive.",
  level: 1,
  language: "javascript",
  badge: "JS",
  lessons: [
    {
      id: "introduction",
      title: "Introduction to JavaScript",
      summary: "JavaScript makes websites interactive, and it runs in every browser. console.log() prints a message so you can see what your code is doing.",
      concepts: ["console.log() shows a message", "Text goes inside quotes", "// starts a comment"],
      code: src`
// My first program
console.log("Hello, JavaScript!");
console.log("Learning is fun");
`,
      output: "Hello, JavaScript!\nLearning is fun",
      notes: ["Statements usually end with a semicolon.", "JavaScript is case-sensitive: console is not Console."],
      check: { id: "js-intro", question: "Which line prints a message in JavaScript?", options: ["print('Hi')", "console.log('Hi')", "echo 'Hi'", "say('Hi')"], answer: 1, explanation: "console.log() is the standard way to print in JavaScript." },
    },
    {
      id: "variables",
      title: "Variables",
      summary: "Variables store values. Use let for values that change and const for values that never change.",
      concepts: ["let score = 0; can be changed later", "const name = 'Sam'; cannot be reassigned", "Avoid var in new code"],
      code: src`
let score = 10;
score = score + 5;
const name = "Sam";
console.log(name, score);
`,
      output: "Sam 15",
      notes: ["Prefer const, and switch to let only when needed.", "Trying to change a const causes an error."],
      check: { id: "js-vars", question: "Which keyword creates a variable that can change?", options: ["const", "let", "fixed", "static"], answer: 1, explanation: "let creates a variable you can reassign. const cannot be reassigned." },
    },
    {
      id: "data-types",
      title: "Data Types",
      summary: "Values come in different types. typeof tells you which one you have.",
      concepts: ["number (7, 3.5), string ('hi'), boolean (true / false)", "undefined means no value yet, null means empty on purpose", "typeof value shows the type"],
      code: src`
console.log(typeof 42);
console.log(typeof "hello");
console.log(typeof true);
console.log(typeof undefined);
`,
      output: "number\nstring\nboolean\nundefined",
      notes: ["JavaScript has just one number type for whole numbers and decimals.", "Quotes make something a string, even '42'."],
      check: { id: "js-types", question: "What does typeof \"42\" give?", options: ["number", "string", "boolean", "undefined"], answer: 1, explanation: "Anything in quotes is a string, even if it looks like a number." },
    },
    {
      id: "operators",
      title: "Operators",
      summary: "Operators calculate and compare. + also joins text together.",
      concepts: ["+  -  *  /  %  and  **  for maths", "=== checks equal value and type", "&& means and, || means or"],
      code: src`
console.log(7 + 2);
console.log(7 % 2);
console.log("Hi " + "there");
console.log(5 === "5");
`,
      output: "9\n1\nHi there\nfalse",
      notes: ["Prefer === over == to avoid surprises.", "% gives the remainder after division."],
      check: { id: "js-ops", question: "What does 5 === \"5\" give?", options: ["true", "false", "5", "An error"], answer: 1, explanation: "=== checks the type as well. A number and a string are different, so it is false." },
    },
    {
      id: "conditional-statements",
      title: "Conditional Statements",
      summary: "if / else if / else lets your program choose what to do.",
      concepts: ["if (condition) { ... }", "else if adds more choices, else is the fallback", "Conditions are true or false"],
      code: src`
const age = 15;
if (age >= 18) {
  console.log("Adult");
} else if (age >= 13) {
  console.log("Teen");
} else {
  console.log("Child");
}
`,
      output: "Teen",
      notes: ["Curly braces group the code of each branch.", "Only the first true branch runs."],
      check: { id: "js-if", question: "Which part runs when none of the conditions are true?", options: ["if", "else if", "else", "none of them"], answer: 2, explanation: "else is the fallback that runs when every earlier condition was false." },
    },
    {
      id: "loops",
      title: "Loops",
      summary: "Loops repeat code. Use for when you know how many times, and while when you do not.",
      concepts: ["for (let i = 0; i < 3; i++) { ... }", "while (condition) { ... }", "for...of loops over the items of an array"],
      code: src`
for (let i = 1; i <= 3; i++) {
  console.log("Round " + i);
}
`,
      output: "Round 1\nRound 2\nRound 3",
      notes: ["i++ adds 1 to i.", "A loop whose condition never becomes false runs forever."],
      check: { id: "js-loop", question: "How many times does for (let i = 0; i < 4; i++) run?", options: ["3", "4", "5", "0"], answer: 1, explanation: "i is 0, 1, 2 and 3. That is four times." },
    },
    {
      id: "functions",
      title: "Functions",
      summary: "A function is a reusable recipe. You give it inputs and it can return a result.",
      concepts: ["function name(inputs) { return ...; }", "Arrow functions: const add = (a, b) => a + b;", "Call a function with its name and brackets"],
      code: src`
function greet(name) {
  return "Hi, " + name;
}
const double = (n) => n * 2;
console.log(greet("Sam"));
console.log(double(4));
`,
      output: "Hi, Sam\n8",
      notes: ["return ends the function and sends back a value.", "Give functions names that say what they do."],
      check: { id: "js-func", question: "What does return do in a function?", options: ["Prints a value", "Sends a value back to the caller", "Starts a loop", "Deletes the function"], answer: 1, explanation: "return hands a result back to the code that called the function." },
    },
    {
      id: "arrays",
      title: "Arrays",
      summary: "An array keeps a list of values in order. Each item has an index that starts at 0.",
      concepts: ["const fruits = ['apple', 'kiwi'];", "fruits[0] is the first item, fruits.length counts them", "push() adds to the end"],
      code: src`
const fruits = ["apple", "banana"];
fruits.push("cherry");
console.log(fruits[0]);
console.log(fruits.length);
for (const f of fruits) {
  console.log(f);
}
`,
      output: "apple\n3\napple\nbanana\ncherry",
      notes: ["You can change what is inside a const array.", "The last index is length minus 1."],
      check: { id: "js-array", question: "How do you get the number of items in an array called list?", options: ["list.size", "list.count()", "list.length", "len(list)"], answer: 2, explanation: "Arrays have a length property: list.length." },
    },
  ],
  quiz: [
    { id: "jsq1", question: "What does console.log(3 + 4) print?", options: ["34", "7", "3 + 4", "undefined"], answer: 1, explanation: "Both are numbers, so + adds them: 7." },
    { id: "jsq2", question: "Which line creates a constant?", options: ["const pi = 3.14;", "let pi = 3.14;", "constant pi = 3.14;", "pi := 3.14;"], answer: 0, explanation: "const creates a variable that can't be reassigned." },
    { id: "jsq3", question: "What is printed?", code: src`
const x = 4;
if (x > 5) {
  console.log("big");
} else {
  console.log("small");
}
`, options: ["big", "small", "4", "Nothing"], answer: 1, explanation: "4 is not greater than 5, so the else branch prints small." },
    { id: "jsq4", question: "What does [10, 20, 30][1] give?", options: ["10", "20", "30", "undefined"], answer: 1, explanation: "Index 1 is the second item, because counting starts at 0." },
    { id: "jsq5", question: "What does this print?", code: src`
for (let i = 0; i < 3; i++) {
  console.log(i);
}
`, options: ["1 2 3", "0 1 2", "0 1 2 3", "3"], answer: 1, explanation: "i starts at 0 and the loop stops before 3, so it prints 0, 1 and 2." },
  ],
};
