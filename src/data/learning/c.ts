import { src } from "../src";
import type { LearningPath } from "./types";

export const cPath: LearningPath = {
  id: "c",
  title: "C Programming",
  description: "Learn how computers really work with a fast, classic language.",
  level: 1,
  language: "c",
  badge: "C",
  lessons: [
    {
      id: "introduction",
      title: "Introduction to C",
      summary: "C is a fast, powerful language that many other languages are built on. Every C program starts running inside a function called main.",
      concepts: ["#include <stdio.h> lets you use printf", "Programs start in main()", "Statements end with a semicolon ;", "\\n starts a new line"],
      code: src`
#include <stdio.h>

int main(void) {
    printf("Hello, C!\n");
    return 0;
}
`,
      output: "Hello, C!",
      notes: ["Code in the next lessons goes inside main().", "C is compiled: it is translated to a program before it runs."],
      check: { id: "c-intro", question: "Which character ends a C statement?", options: [";", ".", ":", ","], answer: 0, explanation: "A semicolon marks the end of a statement in C." },
    },
    {
      id: "variables-data-types",
      title: "Variables and Data Types",
      summary: "In C you must tell the computer the type of every variable when you create it.",
      concepts: ["int is a whole number, float and double have decimals", "char holds a single character like 'A'", "printf uses %d for int, %f for float, %c for char"],
      code: src`
// Inside main():
int age = 12;
float price = 2.5;
char grade = 'A';
printf("%d %.1f %c\n", age, price, grade);
`,
      output: "12 2.5 A",
      notes: ["Declare a variable before you use it.", "Single quotes are for one character, double quotes for text."],
      check: { id: "c-vars", question: "Which format specifier prints an int?", options: ["%d", "%f", "%c", "%s"], answer: 0, explanation: "%d prints a whole number (decimal integer)." },
    },
    {
      id: "operators",
      title: "Operators",
      summary: "C has the usual maths operators. Be careful: dividing two ints gives a whole number.",
      concepts: ["+  -  *  /  and  %  (remainder)", "int / int drops the decimal part", "Cast with (float) to keep decimals"],
      code: src`
// Inside main():
int a = 7, b = 2;
printf("%d\n", a / b);
printf("%d\n", a % b);
printf("%.1f\n", (float)a / b);
`,
      output: "3\n1\n3.5",
      notes: ["% only works with whole numbers.", "== compares values. = stores a value."],
      check: { id: "c-ops", question: "What is 7 / 2 when both are ints in C?", options: ["3", "3.5", "4", "2"], answer: 0, explanation: "Integer division throws away the remainder, so 7 / 2 is 3." },
    },
    {
      id: "conditional-statements",
      title: "Conditional Statements",
      summary: "if and else let your program choose between paths. Conditions go inside round brackets.",
      concepts: ["if (condition) { ... } else { ... }", "&& means and, || means or, ! means not", "Curly braces group the code of a branch"],
      code: src`
// Inside main():
int n = 10;
if (n % 2 == 0) {
    printf("Even\n");
} else {
    printf("Odd\n");
}
`,
      output: "Even",
      notes: ["Writing = instead of == is a very common mistake.", "Always use braces, even for one line."],
      check: { id: "c-if", question: "Which operator means AND in C?", options: ["&&", "||", "&", "and"], answer: 0, explanation: "&& is logical AND. || is logical OR." },
    },
    {
      id: "loops",
      title: "Loops",
      summary: "Loops repeat code. A for loop is perfect when you know how many times to repeat.",
      concepts: ["for (start; condition; step) { ... }", "while (condition) { ... } repeats while true", "i++ adds 1 to i"],
      code: src`
// Inside main():
for (int i = 1; i <= 3; i++) {
    printf("%d\n", i);
}
`,
      output: "1\n2\n3",
      notes: ["A loop condition that is always true never ends.", "i++ is short for i = i + 1."],
      check: { id: "c-loop", question: "How many times does for (int i = 0; i < 3; i++) run its body?", options: ["2", "3", "4", "0"], answer: 1, explanation: "i is 0, 1 and 2. Then 3 < 3 is false and the loop stops: three runs." },
    },
    {
      id: "functions",
      title: "Functions",
      summary: "A function is a reusable block of code. You say what type it gives back, its name and its inputs.",
      concepts: ["int add(int a, int b) { ... }", "return sends the answer back", "Define a function before you call it"],
      code: src`
#include <stdio.h>

int add(int a, int b) {
    return a + b;
}

int main(void) {
    printf("%d\n", add(2, 3));
    return 0;
}
`,
      output: "5",
      notes: ["void means a function that returns nothing.", "Functions keep big programs tidy."],
      check: { id: "c-func", question: "What does the int before add mean in int add(int a, int b)?", options: ["The function returns an integer", "The function takes no input", "The function prints text", "The function is private"], answer: 0, explanation: "The type before the name is the type of value the function gives back." },
    },
    {
      id: "arrays",
      title: "Arrays",
      summary: "An array stores several values of the same type in a row, each with a position called an index.",
      concepts: ["int scores[3] = {90, 75, 60};", "scores[0] is the first item", "Loop over an array with a for loop"],
      code: src`
// Inside main():
int scores[3] = {90, 75, 60};
printf("%d\n", scores[0]);
for (int i = 0; i < 3; i++) {
    printf("%d ", scores[i]);
}
`,
      output: "90\n90 75 60",
      notes: ["Counting starts at 0.", "C does not stop you from using a bad index. Be careful!"],
      check: { id: "c-array", question: "What is the index of the LAST item in an array of 5 items?", options: ["4", "5", "6", "1"], answer: 0, explanation: "Indexes run from 0 to 4 for five items." },
    },
    {
      id: "problem-solving",
      title: "Basic Problem Solving",
      summary: "Break a task into small steps, write each one, and test as you go.",
      concepts: ["Understand the input and the expected output", "Plan in plain words, then write code", "Test with different values"],
      code: src`
// Add the numbers 1 to 5. Inside main():
int total = 0;
for (int n = 1; n <= 5; n++) {
    total += n;
}
printf("%d\n", total);
`,
      output: "15",
      notes: ["total += n is short for total = total + n.", "Check your answer by hand first."],
      check: { id: "c-solve", question: "After writing a solution, what should you do?", options: ["Test it with different inputs", "Delete it", "Never run it", "Add more semicolons"], answer: 0, explanation: "Testing with different inputs finds mistakes you might have missed." },
    },
  ],
  quiz: [
    { id: "cq1", question: "Which function prints text in C?", options: ["printf", "print", "echo", "cout"], answer: 0, explanation: "printf (from stdio.h) prints formatted text in C." },
    { id: "cq2", question: "Which line declares an integer variable?", options: ["integer score = 5;", "score int = 5;", "int score = 5;", "var score = 5;"], answer: 2, explanation: "In C you write the type first, then the name: int score = 5;" },
    { id: "cq3", question: "What does this print?", code: src`
int x = 9;
printf("%d", x % 4);
`, options: ["2", "1", "0", "9"], answer: 1, explanation: "9 divided by 4 is 2 remainder 1, and % gives the remainder: 1." },
    { id: "cq4", question: "Which statement repeats while a condition is true?", options: ["if (x < 5)", "for x < 5", "while (x < 5)", "loop x < 5"], answer: 2, explanation: "while (condition) keeps repeating as long as the condition is true." },
    { id: "cq5", question: "What can an array hold?", options: ["Only text", "Several values of the same type", "One function", "A comment"], answer: 1, explanation: "An array stores several values of the same type under one name." },
  ],
};
