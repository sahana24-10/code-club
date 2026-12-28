import { src } from "../src";
import type { LearningPath } from "./types";

export const pythonPath: LearningPath = {
  id: "python",
  title: "Python Fundamentals",
  description: "Friendly, readable code. A great first language for beginners.",
  level: 1,
  language: "python",
  badge: "Py",
  lessons: [
    {
      id: "introduction",
      title: "Introduction to Python",
      summary: "Python is a friendly language used for websites, games, data and more. A program is a list of instructions that Python follows from top to bottom.",
      concepts: ["print() shows text on the screen", "Text goes inside quotes", "A line starting with # is a comment: a note for humans"],
      code: src`
# My first program
print("Hello, Python!")
print("Learning is fun")
`,
      output: "Hello, Python!\nLearning is fun",
      notes: ["Python is case-sensitive: print works, Print does not.", "Each print() starts a new line."],
      check: { id: "py-intro", question: "Which line shows the word Hello on the screen?", options: ['print("Hello")', 'show("Hello")', "echo Hello", "say Hello"], answer: 0, explanation: 'print("Hello") is how Python displays text. The other commands belong to other languages or do not exist.' },
    },
    {
      id: "variables-data-types",
      title: "Variables and Data Types",
      summary: "A variable is a named box that stores a value. Every value has a type, such as a whole number or some text.",
      concepts: ["name = value stores a value", "int is a whole number (7). float has decimals (3.5)", "str is text in quotes ('Sam'). bool is True or False"],
      code: src`
name = "Sam"
age = 12
height = 1.5
print(name, age)
print(type(height))
`,
      output: "Sam 12\n<class 'float'>",
      notes: ["Choose clear names like total_score.", "type() tells you what kind of value you have."],
      check: { id: "py-vars", question: "What type is the value 3.5?", options: ["float", "int", "str", "bool"], answer: 0, explanation: "Numbers with a decimal point are floats. Whole numbers are ints." },
    },
    {
      id: "operators",
      title: "Operators",
      summary: "Operators are symbols that do something with values, like adding or comparing them.",
      concepts: ["+  -  *  /  are add, subtract, multiply, divide", "//  is whole-number division and  %  is the remainder", "**  means 'to the power of'"],
      code: src`
a = 7
b = 2
print(a + b)
print(a / b)
print(a // b)
print(a % b)
print(a ** b)
`,
      output: "9\n3.5\n3\n1\n49",
      notes: ["/ always gives a decimal answer.", "% is handy for checking even or odd."],
      check: { id: "py-ops", question: "What does 7 % 2 give?", options: ["1", "3", "3.5", "0"], answer: 0, explanation: "7 divided by 2 is 3 with 1 left over. % gives that leftover: 1." },
    },
    {
      id: "conditional-statements",
      title: "Conditional Statements",
      summary: "Conditions let a program choose. If something is true, one block of code runs. Otherwise another can run.",
      concepts: ["if, elif and else choose a path", "A colon : ends the condition line", "Indented lines belong to that branch"],
      code: src`
age = 15
if age >= 18:
    print("Adult")
elif age >= 13:
    print("Teen")
else:
    print("Child")
`,
      output: "Teen",
      notes: ["The colon and the indentation are required.", "== checks if two values are equal. = stores a value."],
      check: { id: "py-if", question: "Which symbol checks whether two values are equal?", options: ["=", "==", "=>", "!="], answer: 1, explanation: "== compares two values. A single = stores a value in a variable." },
    },
    {
      id: "loops",
      title: "Loops",
      summary: "A loop repeats code so you don't have to write it again and again.",
      concepts: ["for i in range(n) repeats n times", "while repeats as long as a condition is true", "range(1, 6) gives 1 to 5"],
      code: src`
for i in range(3):
    print("Round", i)

count = 3
while count > 0:
    print(count)
    count -= 1
`,
      output: "Round 0\nRound 1\nRound 2\n3\n2\n1",
      notes: ["range(3) starts at 0 and stops before 3.", "A while loop needs something that changes, or it never ends."],
      check: { id: "py-loop", question: "How many times does a loop over range(5) repeat?", options: ["4", "5", "6", "0"], answer: 1, explanation: "range(5) gives 0, 1, 2, 3, 4. That is five values, so five repeats." },
    },
    {
      id: "functions",
      title: "Functions",
      summary: "A function is a named, reusable set of instructions. You can give it inputs and get a result back.",
      concepts: ["def name(inputs): creates a function", "return sends a value back", "Call it by writing its name with brackets"],
      code: src`
def greet(name):
    return "Hi, " + name

print(greet("Sam"))
print(greet("Ava"))
`,
      output: "Hi, Sam\nHi, Ava",
      notes: ["Define a function before you call it.", "Without return, a function gives back None."],
      check: { id: "py-func", question: "Which keyword creates a function in Python?", options: ["def", "func", "function", "make"], answer: 0, explanation: "def (short for define) starts a function." },
    },
    {
      id: "lists",
      title: "Lists",
      summary: "A list keeps several values together in order. Each item has a position called an index.",
      concepts: ["fruits = ['apple', 'kiwi'] makes a list", "fruits[0] is the first item", "append() adds an item and len() counts them"],
      code: src`
fruits = ["apple", "banana", "cherry"]
fruits.append("kiwi")
print(fruits[0])
print(len(fruits))
for f in fruits:
    print(f)
`,
      output: "apple\n4\napple\nbanana\ncherry\nkiwi",
      notes: ["Counting starts at 0, not 1.", "Using an index that is too big causes an IndexError."],
      check: { id: "py-list", question: "What is the index of the FIRST item in a list?", options: ["1", "0", "-1", "first"], answer: 1, explanation: "Python starts counting at 0, so the first item is index 0." },
    },
    {
      id: "problem-solving",
      title: "Basic Problem Solving",
      summary: "Good programmers break a problem into small steps: understand it, plan it, code it, then test it.",
      concepts: ["Understand: what is the input and the expected output?", "Plan the steps in plain words first", "Test with several different inputs"],
      code: src`
# Add the numbers 1 to 5
total = 0
for n in range(1, 6):
    total = total + n
print(total)
`,
      output: "15",
      notes: ["Start with a tiny example you can check by hand.", "If it breaks, print values to see what is happening."],
      check: { id: "py-solve", question: "What should you do FIRST when solving a problem?", options: ["Start typing code straight away", "Make sure you understand what is being asked", "Copy someone else's answer", "Guess the output"], answer: 1, explanation: "Understanding the problem first saves lots of time later." },
    },
  ],
  quiz: [
    { id: "pyq1", question: "What does print(2 + 3) show?", options: ["5", "23", "2 + 3", "An error"], answer: 0, explanation: "Python adds the numbers first, then print shows the result: 5." },
    { id: "pyq2", question: "Which line correctly stores the number 10 in a variable called score?", options: ["let score = 10", "int score = 10", "score = 10", "score <- 10"], answer: 2, explanation: "In Python you simply write name = value." },
    { id: "pyq3", question: "What is printed?", code: src`
x = 4
if x > 5:
    print("big")
else:
    print("small")
`, options: ["big", "small", "4", "Nothing"], answer: 1, explanation: "4 is not greater than 5, so the else branch runs and prints small." },
    { id: "pyq4", question: "What does len([4, 8, 15]) return?", options: ["2", "3", "15", "27"], answer: 1, explanation: "len counts the items in the list. There are three." },
    { id: "pyq5", question: "Which loop prints 0, then 1, then 2?", options: ["for i in range(1, 3):", "for i in range(3):", "for i in range(2):", "for i in range(0, 4):"], answer: 1, explanation: "range(3) gives 0, 1, 2." },
  ],
};
