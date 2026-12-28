import type { CharacterState } from "../components/character/characterAssets";

// Each visualization is a list of "steps". A step describes exactly what the
// screen shows at that moment: which code line is running, the variables,
// the output so far and any extra picture (a condition or a loop).
// The steps are built with small functions so the numbers always add up.

export type VarFlag = "fresh" | "changed" | "reading";

export interface VarView {
  name: string;
  value: string;
  kind: "int" | "str";
  flag?: VarFlag;
}

export type StepVisual =
  | { kind: "none" }
  | {
      kind: "condition";
      expression: string;
      /** The expression with the variable values filled in, e.g. "18 >= 18". */
      evaluated: string | null;
      result: boolean | null;
      path: "if" | "else" | null;
      ifLabel: string;
      elseLabel: string;
    }
  | { kind: "loop"; values: number[]; current: number | null; finished: boolean };

export interface VizStep {
  /** Index into the code array, or -1 when no line is running. */
  line: number;
  title: string;
  explain: string;
  variables: VarView[];
  output: string[];
  visual: StepVisual;
  mood: CharacterState;
  /** Short line shown in Bubbles' speech bubble. */
  bubble: string;
}

export type VisualizationId = "assignment" | "conditional" | "loop";

export interface Visualization {
  id: VisualizationId;
  title: string;
  blurb: string;
  code: string[];
  steps: VizStep[];
}

export const VISUALIZATION_TABS: { id: VisualizationId; title: string; blurb: string }[] = [
  { id: "assignment", title: "Variables", blurb: "Boxes that remember values" },
  { id: "conditional", title: "If / Else", blurb: "Choosing a path" },
  { id: "loop", title: "For loop", blurb: "Repeating things" },
];

type Pair = [string, string | number];
const show = (v: string | number) => (typeof v === "string" ? JSON.stringify(v) : String(v));
const vars = (pairs: Pair[], flags: Record<string, VarFlag> = {}): VarView[] =>
  pairs.map(([name, value]) => ({
    name,
    value: show(value),
    kind: typeof value === "string" ? "str" : "int",
    flag: flags[name],
  }));

const NO_VISUAL: StepVisual = { kind: "none" };

// ------------------------------------------------------------ 1. assignment

const assignmentCode = [
  'name = "Alex"',
  "age = 18",
  "score = 95",
  "",
  "score = score + 5",
  "age = 19",
];

function buildAssignment(): Visualization {
  const base = (extra: Partial<VizStep>): VizStep => ({
    line: -1,
    title: "",
    explain: "",
    variables: [],
    output: [],
    visual: NO_VISUAL,
    mood: "thinking",
    bubble: "Watch this!",
    ...extra,
  });
  const steps: VizStep[] = [
    base({
      title: "Ready to start",
      explain:
        "Memory is empty. A variable is a labelled box that stores a value so we can use it later. Press Next or Play to create three boxes.",
      mood: "excited",
      bubble: "Let's see what happens inside!",
    }),
    base({
      line: 0,
      title: "Create name",
      explain: 'Python reads name = "Alex". It makes a box labelled name and stores the text "Alex" inside it.',
      variables: vars([["name", "Alex"]], { name: "fresh" }),
    }),
    base({
      line: 1,
      title: "Create age",
      explain: "age = 18 makes a new box labelled age and stores the number 18. Numbers don't need quotes.",
      variables: vars([["name", "Alex"], ["age", 18]], { age: "fresh" }),
      bubble: "A new box appears!",
    }),
    base({
      line: 2,
      title: "Create score",
      explain: "score = 95 makes a third box. Now memory holds three variables.",
      variables: vars([["name", "Alex"], ["age", 18], ["score", 95]], { score: "fresh" }),
    }),
    base({
      line: 4,
      title: "Work out the right side first",
      explain: "For score = score + 5, Python calculates the right side first: 95 + 5 is 100. The box still holds 95 for a moment.",
      variables: vars([["name", "Alex"], ["age", 18], ["score", 95]], { score: "reading" }),
      bubble: "Python calculates first!",
    }),
    base({
      line: 4,
      title: "Store the new value",
      explain: "Now 100 is stored in score. It replaces 95, and the old value is gone.",
      variables: vars([["name", "Alex"], ["age", 18], ["score", 100]], { score: "changed" }),
      mood: "happy",
      bubble: "See how the value changes?",
    }),
    base({
      line: 5,
      title: "Reassign age",
      explain: "age = 19 puts a new number in the same box. Variables can change as many times as you like.",
      variables: vars([["name", "Alex"], ["age", 19], ["score", 100]], { age: "changed" }),
      mood: "happy",
      bubble: "Same box, new value!",
    }),
    base({
      title: "All done",
      explain: "name is still \"Alex\", age is now 19 and score is now 100. That's how variables store and update information.",
      variables: vars([["name", "Alex"], ["age", 19], ["score", 100]]),
      mood: "celebrating",
      bubble: "WOW! You understood it!",
    }),
  ];
  return {
    id: "assignment",
    title: "Variable Assignment",
    blurb: "Watch variables get created and changed.",
    code: assignmentCode,
    steps,
  };
}

// ----------------------------------------------------------- 2. conditional

export const CONDITIONAL_AGES = [12, 18, 25];

export function buildConditional(age: number): Visualization {
  const isAdult = age >= 18;
  const code = [
    `age = ${age}`,
    "",
    "if age >= 18:",
    '    print("Adult")',
    "else:",
    '    print("Minor")',
  ];
  const condition = (
    evaluated: string | null,
    result: boolean | null,
    path: "if" | "else" | null,
  ): StepVisual => ({
    kind: "condition",
    expression: "age >= 18",
    evaluated,
    result,
    path,
    ifLabel: 'print("Adult")',
    elseLabel: 'print("Minor")',
  });
  const ageVar = (flag?: VarFlag) => vars([["age", age]], flag ? { age: flag } : {});
  const answer = isAdult ? "Adult" : "Minor";

  const steps: VizStep[] = [
    {
      line: -1,
      title: "Ready to start",
      explain: "A condition is a question with a True or False answer. Python uses it to choose which code to run.",
      variables: [],
      output: [],
      visual: condition(null, null, null),
      mood: "excited",
      bubble: "Let's see what happens inside!",
    },
    {
      line: 0,
      title: "Create age",
      explain: `age = ${age} stores the number ${age} in a variable.`,
      variables: ageVar("fresh"),
      output: [],
      visual: condition(null, null, null),
      mood: "thinking",
      bubble: "Watch this!",
    },
    {
      line: 2,
      title: "Ask the question",
      explain: `Python reads age >= 18. It swaps age for its value and asks: is ${age} >= 18?`,
      variables: ageVar("reading"),
      output: [],
      visual: condition(`${age} >= 18`, null, null),
      mood: "thinking",
      bubble: "Python asks a question…",
    },
    {
      line: 2,
      title: isAdult ? "The answer is True" : "The answer is False",
      explain: isAdult
        ? `${age} is greater than or equal to 18, so the condition is True. Python will run the if branch.`
        : `${age} is smaller than 18, so the condition is False. Python will skip the if branch.`,
      variables: ageVar(),
      output: [],
      visual: condition(`${age} >= 18`, isAdult, isAdult ? "if" : "else"),
      mood: isAdult ? "excited" : "happy",
      bubble: isAdult ? "True! Take the if path!" : "False! Take the else path!",
    },
  ];

  if (isAdult) {
    steps.push(
      {
        line: 3,
        title: "Run the if branch",
        explain: 'The if branch runs print("Adult"), so Adult appears in the output.',
        variables: ageVar(),
        output: ["Adult"],
        visual: condition(`${age} >= 18`, true, "if"),
        mood: "happy",
        bubble: "See the output?",
      },
      {
        line: 4,
        title: "Skip the else branch",
        explain: "Because the condition was True, the else branch is skipped completely.",
        variables: ageVar(),
        output: ["Adult"],
        visual: condition(`${age} >= 18`, true, "if"),
        mood: "thinking",
        bubble: "Else is skipped!",
      },
    );
  } else {
    steps.push(
      {
        line: 4,
        title: "Jump to else",
        explain: "The condition was False, so Python skips the if branch and jumps to else.",
        variables: ageVar(),
        output: [],
        visual: condition(`${age} >= 18`, false, "else"),
        mood: "thinking",
        bubble: "Jump to else!",
      },
      {
        line: 5,
        title: "Run the else branch",
        explain: 'The else branch runs print("Minor"), so Minor appears in the output.',
        variables: ageVar(),
        output: ["Minor"],
        visual: condition(`${age} >= 18`, false, "else"),
        mood: "happy",
        bubble: "See the output?",
      },
    );
  }

  steps.push({
    line: -1,
    title: "All done",
    explain: `Only one branch ran. The final output is ${answer}. Try a different age to see the other path!`,
    variables: ageVar(),
    output: [answer],
    visual: condition(`${age} >= 18`, isAdult, isAdult ? "if" : "else"),
    mood: "celebrating",
    bubble: "WOW! You understood it!",
  });

  return {
    id: "conditional",
    title: "Conditional Statements",
    blurb: "See which path Python chooses.",
    code,
    steps,
  };
}

// ------------------------------------------------------------------ 3. loop

function buildLoop(): Visualization {
  const FIRST = 1;
  const LAST = 5;
  const values = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
  const loopVisual = (current: number | null, finished = false): StepVisual => ({
    kind: "loop",
    values,
    current,
    finished,
  });

  const steps: VizStep[] = [
    {
      line: -1,
      title: "Ready to start",
      explain: "A loop repeats code. This one will run print(i) once for every number from 1 to 5.",
      variables: [],
      output: [],
      visual: loopVisual(null),
      mood: "excited",
      bubble: "Let's see what happens inside!",
    },
    {
      line: 0,
      title: "The loop starts",
      explain: "range(1, 6) makes the numbers 1, 2, 3, 4, 5. It stops BEFORE 6. The loop will go through them one at a time.",
      variables: [],
      output: [],
      visual: loopVisual(null),
      mood: "thinking",
      bubble: "Watch this!",
    },
  ];

  const printed: string[] = [];
  values.forEach((n, index) => {
    steps.push({
      line: 0,
      title: `Iteration ${index + 1}: i becomes ${n}`,
      explain: `The loop takes the next number, ${n}, and stores it in i.`,
      variables: vars([["i", n]], { i: index === 0 ? "fresh" : "changed" }),
      output: [...printed],
      visual: loopVisual(n),
      mood: "thinking",
      bubble: "See how the value changes?",
    });
    printed.push(String(n));
    steps.push({
      line: 1,
      title: `Print ${n}`,
      explain: `print(i) shows ${n} in the output.`,
      variables: vars([["i", n]]),
      output: [...printed],
      visual: loopVisual(n),
      mood: "happy",
      bubble: `Printing ${n}!`,
    });
  });

  steps.push(
    {
      line: 0,
      title: "No numbers left",
      explain: "There are no more numbers in range(1, 6), so the loop ends. i keeps its last value, 5.",
      variables: vars([["i", LAST]]),
      output: [...printed],
      visual: loopVisual(null, true),
      mood: "excited",
      bubble: "The loop is finished!",
    },
    {
      line: -1,
      title: "All done",
      explain: "The loop ran 5 times and printed 1, 2, 3, 4, 5. Loops save us from writing the same line again and again.",
      variables: vars([["i", LAST]]),
      output: [...printed],
      visual: loopVisual(null, true),
      mood: "celebrating",
      bubble: "WOW! You understood it!",
    },
  );

  return {
    id: "loop",
    title: "For Loop",
    blurb: "Follow a loop, one round at a time.",
    code: ["for i in range(1, 6):", "    print(i)"],
    steps,
  };
}

export const assignmentVisualization = buildAssignment();
export const loopVisualization = buildLoop();
