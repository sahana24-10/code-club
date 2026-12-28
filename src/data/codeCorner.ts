import type { LanguageId } from "../lib/execution/types";
import { src } from "./src";

export interface LanguageInfo {
  id: LanguageId;
  label: string;
  short: string;
  fileName: string;
  /** What one level of indentation looks like in this language. */
  indent: string;
  starter: string;
}

export const LANGUAGE_LIST: LanguageInfo[] = [
  {
    id: "python",
    label: "Python",
    short: "Py",
    fileName: "main.py",
    indent: "    ",
    starter: src`
# Welcome to Code Corner!
# Press Run (or Ctrl + Enter) to see what this does.

name = "Coder"
print("Hello,", name + "!")
`,
  },
  {
    id: "c",
    label: "C",
    short: "C",
    fileName: "main.c",
    indent: "    ",
    starter: src`
#include <stdio.h>

int main(void) {
    printf("Hello, Coder!\n");
    return 0;
}
`,
  },
  {
    id: "cpp",
    label: "C++",
    short: "C++",
    fileName: "main.cpp",
    indent: "    ",
    starter: src`
#include <iostream>
using namespace std;

int main() {
    cout << "Hello, Coder!" << endl;
    return 0;
}
`,
  },
  {
    id: "javascript",
    label: "JavaScript",
    short: "JS",
    fileName: "main.js",
    indent: "  ",
    starter: src`
// Welcome to Code Corner!
// Press Run (or Ctrl + Enter) to see what this does.

const name = "Coder";
console.log("Hello, " + name + "!");
`,
  },
];

export const LANGUAGES = Object.fromEntries(
  LANGUAGE_LIST.map((l) => [l.id, l]),
) as Record<LanguageId, LanguageInfo>;

// ---------------------------------------------------------------- challenges

export interface ChallengeTest {
  input: string;
  expected: string;
}

export interface Challenge {
  id: string;
  title: string;
  difficulty: "Easy" | "Medium";
  description: string;
  examples: { input: string; output: string }[];
  tests: ChallengeTest[];
  hint: string;
  starters: Record<LanguageId, string>;
}

const tableExpected = (n: number) =>
  Array.from({ length: 10 }, (_, i) => `${n} x ${i + 1} = ${n * (i + 1)}`).join("\n");

export const CHALLENGES: Challenge[] = [
  {
    id: "hello-world",
    title: "Print Hello World",
    difficulty: "Easy",
    description: "Print exactly: Hello, World!",
    examples: [{ input: "(no input)", output: "Hello, World!" }],
    tests: [{ input: "", expected: "Hello, World!" }],
    hint: "Use your language's print command and put the text inside quotes.",
    starters: {
      python: src`
# Print exactly: Hello, World!

`,
      c: src`
#include <stdio.h>

int main(void) {
    // Print exactly: Hello, World!

    return 0;
}
`,
      cpp: src`
#include <iostream>
using namespace std;

int main() {
    // Print exactly: Hello, World!

    return 0;
}
`,
      javascript: src`
// Print exactly: Hello, World!

`,
    },
  },
  {
    id: "add-two-numbers",
    title: "Add Two Numbers",
    difficulty: "Easy",
    description:
      "Read two whole numbers (one per line) and print their sum.",
    examples: [
      { input: "3\n4", output: "7" },
      { input: "10\n-2", output: "8" },
    ],
    tests: [
      { input: "3\n4", expected: "7" },
      { input: "10\n-2", expected: "8" },
      { input: "0\n0", expected: "0" },
    ],
    hint: "Add the two variables together and print the result.",
    starters: {
      python: src`
a = int(input())
b = int(input())
# TODO: print the sum of a and b
`,
      c: src`
#include <stdio.h>

int main(void) {
    int a, b;
    scanf("%d", &a);
    scanf("%d", &b);
    // TODO: print the sum of a and b

    return 0;
}
`,
      cpp: src`
#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;
    // TODO: print the sum of a and b

    return 0;
}
`,
      javascript: src`
const a = Number(readLine());
const b = Number(readLine());
// TODO: print the sum of a and b
`,
    },
  },
  {
    id: "even-or-odd",
    title: "Even or Odd?",
    difficulty: "Easy",
    description:
      "Read one whole number. Print Even if it is even, otherwise print Odd.",
    examples: [
      { input: "4", output: "Even" },
      { input: "7", output: "Odd" },
    ],
    tests: [
      { input: "4", expected: "Even" },
      { input: "7", expected: "Odd" },
      { input: "0", expected: "Even" },
    ],
    hint: "A number is even when dividing it by 2 leaves a remainder of 0 (use the % operator).",
    starters: {
      python: src`
n = int(input())
# TODO: print Even or Odd
`,
      c: src`
#include <stdio.h>

int main(void) {
    int n;
    scanf("%d", &n);
    // TODO: print Even or Odd

    return 0;
}
`,
      cpp: src`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    // TODO: print Even or Odd

    return 0;
}
`,
      javascript: src`
const n = Number(readLine());
// TODO: print Even or Odd
`,
    },
  },
  {
    id: "largest-of-two",
    title: "Find the Largest",
    difficulty: "Easy",
    description:
      "Read two whole numbers (one per line) and print the larger one.",
    examples: [
      { input: "3\n9", output: "9" },
      { input: "12\n5", output: "12" },
    ],
    tests: [
      { input: "3\n9", expected: "9" },
      { input: "12\n5", expected: "12" },
      { input: "-1\n-8", expected: "-1" },
    ],
    hint: "Use if / else to compare the two numbers with >.",
    starters: {
      python: src`
a = int(input())
b = int(input())
# TODO: print the larger number
`,
      c: src`
#include <stdio.h>

int main(void) {
    int a, b;
    scanf("%d", &a);
    scanf("%d", &b);
    // TODO: print the larger number

    return 0;
}
`,
      cpp: src`
#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;
    // TODO: print the larger number

    return 0;
}
`,
      javascript: src`
const a = Number(readLine());
const b = Number(readLine());
// TODO: print the larger number
`,
    },
  },
  {
    id: "multiplication-table",
    title: "Multiplication Table",
    difficulty: "Medium",
    description:
      "Read a number n and print its table from 1 to 10, one line each, like: 5 x 1 = 5",
    examples: [{ input: "5", output: "5 x 1 = 5\n5 x 2 = 10\n...\n5 x 10 = 50" }],
    tests: [
      { input: "5", expected: tableExpected(5) },
      { input: "3", expected: tableExpected(3) },
    ],
    hint: "Use a loop that counts from 1 to 10 and print n x i = n * i each time.",
    starters: {
      python: src`
n = int(input())
# TODO: print n x 1 = ..., up to n x 10 = ...
`,
      c: src`
#include <stdio.h>

int main(void) {
    int n;
    scanf("%d", &n);
    // TODO: print n x 1 = ..., up to n x 10 = ...

    return 0;
}
`,
      cpp: src`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    // TODO: print n x 1 = ..., up to n x 10 = ...

    return 0;
}
`,
      javascript: src`
const n = Number(readLine());
// TODO: print n x 1 = ..., up to n x 10 = ...
`,
    },
  },
];
