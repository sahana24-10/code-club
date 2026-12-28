import { src } from "../../src";
import { cpp, deepLesson, js, py, q } from "../deepHelpers";
import type { LearningPath } from "../types";

export const recursionBacktrackingPath: LearningPath = {
  id: "recursion-backtracking",
  level: 3,
  title: "Recursion & Backtracking",
  description: "Go deeper with recursion, then learn to explore every possibility and undo bad choices.",
  language: "python",
  badge: "↺",
  lessons: [
    deepLesson({
      id: "advanced-recursion",
      title: "Advanced Recursion",
      intro: "Beyond simple countdowns, recursion can split a problem into several smaller problems, pass extra information down, and combine answers on the way back up.",
      meaning: "A recursive function can call itself more than once (a tree of calls), carry extra parameters (like a running total), and return a result that its caller combines with its own.",
      why: "Powerful ideas such as divide and conquer, exploring all options, and walking trees are naturally recursive. Understanding the call tree also shows you why naive Fibonacci is slow.",
      how: [
        "Describe the answer for the smallest input (base case).",
        "Split the problem into smaller pieces, each solved by the same function.",
        "Combine the pieces' answers into the answer for this call.",
        "Count the calls: draw the call tree to estimate how much work it does.",
      ],
      examples: [
        py(src`
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

calls = [fib(i) for i in range(8)]
print(calls)
`, "[0, 1, 1, 2, 3, 5, 8, 13]"),
        js(src`
function sumDigits(n) {
  if (n < 10) {
    return n;
  }
  return (n % 10) + sumDigits(Math.floor(n / 10));
}

console.log(sumDigits(4821));
`, "15"),
        py(src`
def hanoi(n, source, target, spare, moves):
    if n == 0:
        return
    hanoi(n - 1, source, spare, target, moves)
    moves.append(source + "->" + target)
    hanoi(n - 1, spare, target, source, moves)

moves = []
hanoi(3, "A", "C", "B", moves)
print(len(moves), moves)
`, "7 ['A->C', 'A->B', 'C->B', 'A->C', 'B->A', 'B->C', 'A->C']", "Python: Tower of Hanoi"),
      ],
      walkthrough: [
        "fib(4) = fib(3) + fib(2). fib(3) = fib(2) + fib(1), and fib(2) = fib(1) + fib(0).",
        "Notice fib(2) is calculated twice and fib(1) three times. The calls form a tree, and the same sub-problems repeat.",
        "sumDigits(4821): the last digit is 1, so it is 1 + sumDigits(482). That is 2 + sumDigits(48), then 8 + sumDigits(4). The base case returns 4. Total: 1 + 2 + 8 + 4 = 15.",
        "Hanoi with 3 disks always takes 2³ - 1 = 7 moves: move 2 disks away, move the big disk, move the 2 disks back on top.",
      ],
      mistakes: [
        "Not noticing that the same sub-problem is solved many times (fib). Memoization fixes this.",
        "Passing a list into recursive calls and changing it, so one branch affects another.",
        "Recursing too deep. Python allows about 1000 calls by default.",
      ],
      complexity: "Naive fib is O(2ⁿ) time, because every call makes two more. Space is O(n) for the deepest chain of calls. Hanoi is O(2ⁿ) time too, because the number of moves really is 2ⁿ - 1.",
      practice: [
        { title: "Count the calls", prompt: "Count how many times fib is called for fib(10).", hint: "Use a global counter that you increase at the top of the function." },
        { title: "Power of two", prompt: "Compute 2ⁿ recursively using the idea 2ⁿ = 2ⁿ⁻¹ + 2ⁿ⁻¹ or 2 * 2ⁿ⁻¹.", hint: "Base case: 2⁰ = 1." },
        { title: "Flatten nested lists", prompt: "Turn [1, [2, [3]], 4] into [1, 2, 3, 4].", hint: "If an item is a list, flatten it recursively. Otherwise, add it." },
      ],
      check: q("ar-check", "Why is naive recursive Fibonacci slow?", ["It repeats the same sub-problems many times", "Recursion is always slow", "It uses loops", "It has no base case"], 0, "fib(n) calls fib(n-1) and fib(n-2), and those calls recompute the same values again and again."),
    }),
    deepLesson({
      id: "backtracking",
      title: "Backtracking",
      intro: "Backtracking explores choices one at a time. If a choice leads to a dead end (or after you finish a solution), you undo it and try the next choice.",
      meaning: "Think of a maze: at each fork, pick a path. If it fails, walk back to the fork (backtrack) and try another. In code: choose, explore (recurse), then un-choose.",
      why: "It solves problems that ask for every combination or arrangement: subsets, permutations, sudoku, and puzzles. It stops going down a path as soon as it cannot work.",
      how: [
        "Keep a current partial answer (a list you build up).",
        "For each possible next choice: add it to the partial answer.",
        "Recurse to continue building.",
        "Remove the choice (undo) before trying the next one.",
      ],
      examples: [
        py(src`
def subsets(items):
    result = []
    current = []

    def explore(start):
        result.append(list(current))
        for i in range(start, len(items)):
            current.append(items[i])
            explore(i + 1)
            current.pop()

    explore(0)
    return result

print(subsets([1, 2, 3]))
`, "[[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]", "Python: all subsets"),
        js(src`
function subsets(items) {
  const result = [];
  const current = [];
  function explore(start) {
    result.push(current.slice());
    for (let i = start; i < items.length; i++) {
      current.push(items[i]);
      explore(i + 1);
      current.pop();
    }
  }
  explore(0);
  return result;
}

console.log(JSON.stringify(subsets([1, 2, 3])));
`, "[[],[1],[1,2],[1,2,3],[1,3],[2],[2,3],[3]]", "JavaScript: all subsets"),
      ],
      walkthrough: [
        "Start with current = [] and record it (the empty subset).",
        "Choose 1: current = [1]. Record it. Choose 2: [1, 2], record. Choose 3: [1, 2, 3], record.",
        "Undo 3 (pop), nothing more to try there; undo 2; now try 3 after 1: [1, 3], record.",
        "Undo everything back to [], then choose 2: [2], [2, 3], then choose 3: [3]. That is all 8 subsets.",
      ],
      mistakes: [
        "Forgetting to undo (pop) the choice. The answer gets polluted with leftovers.",
        "Saving a reference to current instead of a copy (list(current) or current.slice()). Later changes would alter the saved answer.",
        "Not pruning. When you already know a path cannot work, stop early to save time.",
      ],
      complexity: "Subsets of n items: O(n · 2ⁿ) time, since there are 2ⁿ subsets and each is copied. Space: O(n) for the recursion depth (not counting the output).",
      practice: [
        { title: "Subsets with a sum", prompt: "Print only the subsets of [2, 3, 5, 7] that add up to 10.", hint: "Check the sum when you record, or stop early when the sum is too big." },
        { title: "Combinations of size k", prompt: "List every group of k items from a list.", hint: "Record only when len(current) == k." },
        { title: "Binary strings", prompt: "Generate all binary strings of length 3.", hint: "At each position choose 0 or 1, then undo." },
      ],
      check: q("bt-check", "What are the three moves repeated in backtracking?", ["Choose, explore, un-choose", "Sort, search, stop", "Read, write, delete", "Push, pop, peek"], 0, "You make a choice, explore what follows by recursing, then undo the choice to try something else."),
    }),
    deepLesson({
      id: "backtracking-problems",
      title: "Backtracking Problems",
      intro: "Now use backtracking on classic puzzles: arranging items (permutations) and placing queens on a chessboard so none attack each other.",
      meaning: "A permutation is an arrangement where order matters. The N-Queens puzzle asks you to place N queens on an N by N board with no two sharing a row, column or diagonal.",
      why: "These problems show the real power of pruning: skip a branch the moment it breaks a rule, which can save huge amounts of work.",
      how: [
        "Decide what one \"level\" of recursion represents (the next position, or the next row).",
        "Try each option for that level.",
        "Check the rules. If an option breaks them, skip it (prune).",
        "If valid, recurse to the next level, then undo.",
      ],
      examples: [
        py(src`
def permutations(items):
    result = []
    current = []
    used = [False] * len(items)

    def explore():
        if len(current) == len(items):
            result.append(list(current))
            return
        for i in range(len(items)):
            if used[i]:
                continue
            used[i] = True
            current.append(items[i])
            explore()
            current.pop()
            used[i] = False

    explore()
    return result

print(permutations([1, 2, 3]))
`, "[[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]", "Python: permutations"),
        py(src`
def queens(n):
    solutions = []
    cols = []

    def safe(row, col):
        for r in range(row):
            c = cols[r]
            if c == col or abs(c - col) == row - r:
                return False
        return True

    def place(row):
        if row == n:
            solutions.append(list(cols))
            return
        for col in range(n):
            if safe(row, col):
                cols.append(col)
                place(row + 1)
                cols.pop()

    place(0)
    return solutions

print(len(queens(4)), queens(4))
print(len(queens(6)))
`, "2 [[1, 3, 0, 2], [2, 0, 3, 1]]\n4", "Python: N-Queens", false),
        js(src`
function permutations(items) {
  const result = [];
  const current = [];
  const used = new Array(items.length).fill(false);
  function explore() {
    if (current.length === items.length) {
      result.push(current.slice());
      return;
    }
    for (let i = 0; i < items.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      current.push(items[i]);
      explore();
      current.pop();
      used[i] = false;
    }
  }
  explore();
  return result;
}

console.log(JSON.stringify(permutations([1, 2, 3])));
`, "[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]", "JavaScript: permutations"),
      ],
      walkthrough: [
        "Permutations of [1, 2, 3]: choose 1, then 2, then 3 gives [1, 2, 3]. Undo 3 and 2, choose 3 then 2 to get [1, 3, 2].",
        "Go back up and start with 2: [2, 1, 3], [2, 3, 1]. Then start with 3: [3, 1, 2], [3, 2, 1]. There are 3! = 6.",
        "4-Queens: row by row, the code tries each column. A column is skipped when a queen is already in it, or on the same diagonal (the difference in columns equals the difference in rows).",
        "Row 0 col 0 fails later, so it backtracks. In the end exactly two arrangements work: [1, 3, 0, 2] and [2, 0, 3, 1].",
      ],
      mistakes: [
        "Not undoing used[i] = False, which makes later branches think items are taken.",
        "Checking only columns for queens and forgetting both diagonals.",
        "Trying to check every full board (brute force). Pruning as soon as a placement is unsafe is what makes backtracking fast.",
      ],
      complexity: "Permutations: O(n · n!), because there are n! arrangements. N-Queens: far less than N^N thanks to pruning, but still exponential.",
      practice: [
        { title: "Permutations of letters", prompt: "List every arrangement of the letters in \"abc\".", hint: "Same idea, with letters instead of numbers." },
        { title: "Count N-Queens solutions", prompt: "How many solutions does the 8-queens puzzle have?", hint: "Return len(queens(8))." },
        { title: "Phone number words", prompt: "Given digits like \"23\", list all letter combinations (2 = abc, 3 = def).", hint: "One level per digit; try each letter for that digit." },
      ],
      check: q("bp-check", "What does \"pruning\" mean in backtracking?", ["Stopping a path early because it cannot lead to a solution", "Deleting the answer list", "Sorting the input", "Making the code shorter"], 0, "Pruning means abandoning a branch as soon as a rule is broken, so no time is wasted exploring it."),
    }),
  ],
  quiz: [
    q("rb1", "Why does naive Fibonacci take exponential time?", ["It recomputes the same values many times", "It uses too much memory for numbers", "Python is slow", "It has two base cases"], 0, "The call tree repeats the same sub-problems over and over."),
    q("rb2", "In backtracking, why do we remove the last choice after exploring it?", ["So we can try the next choice from a clean state", "To save memory only", "To make the list shorter", "It is optional"], 0, "Undoing the choice restores the state so the next option starts correctly."),
    q("rb3", "How many subsets does a list of 3 items have (including the empty one)?", ["8", "6", "3", "9"], 0, "Each item is either in or out: 2 × 2 × 2 = 8."),
    q("rb4", "How many permutations of 3 different items are there?", ["6", "3", "9", "8"], 0, "3! = 3 × 2 × 1 = 6."),
  ],
};

export const greedyDpPath: LearningPath = {
  id: "greedy-dp",
  level: 3,
  title: "Greedy & Dynamic Programming",
  description: "Two powerful ways to solve optimisation problems: take the best step now, or remember sub-answers.",
  language: "python",
  badge: "Σ",
  lessons: [
    deepLesson({
      id: "greedy",
      title: "Greedy Algorithms",
      intro: "A greedy algorithm solves a problem by always taking the best-looking choice right now, and never looking back.",
      meaning: "At each step you pick the option that seems best locally (the biggest coin, the earliest finishing meeting) and hope it leads to the best overall answer. For some problems this is provably true.",
      why: "Greedy solutions are simple and fast. When they work, they are the best tool for scheduling, change-making and compression.",
      how: [
        "Decide what \"best choice right now\" means (biggest, earliest, cheapest...).",
        "Often sort the input first so the best choices come first.",
        "Take the best choice that is still allowed, and update what is left.",
        "Repeat until finished. Always ask whether a counter-example could prove the greedy rule wrong.",
      ],
      examples: [
        py(src`
def make_change(amount, coins):
    coins = sorted(coins, reverse=True)
    used = []
    for coin in coins:
        while amount >= coin:
            amount -= coin
            used.append(coin)
    return used

print(make_change(63, [1, 5, 10, 25]))
`, "[25, 25, 10, 1, 1, 1]"),
        js(src`
function maxMeetings(meetings) {
  meetings.sort((a, b) => a[1] - b[1]);
  let count = 0;
  let lastEnd = -1;
  for (const [start, end] of meetings) {
    if (start >= lastEnd) {
      count++;
      lastEnd = end;
    }
  }
  return count;
}

console.log(maxMeetings([[1, 3], [2, 4], [3, 5], [0, 6], [5, 7], [8, 9]]));
`, "4", "JavaScript: meeting scheduler"),
        py(src`
# Greedy can fail: with coins 1, 3, 4 and amount 6
coins = [4, 3, 1]
amount = 6
used = []
for coin in coins:
    while amount >= coin:
        amount -= coin
        used.append(coin)
print(used)
`, "[4, 1, 1]", "Python: when greedy fails"),
      ],
      walkthrough: [
        "63 cents with [25, 10, 5, 1]: take 25 twice (50 left 13), 10 once (13 → 3), 5 not allowed, 1 three times. Result [25, 25, 10, 1, 1, 1], 6 coins.",
        "Meetings: sort by end time. Take [1, 3]. [2, 4] starts too early. Take [3, 5]. [0, 6] starts too early. Take [5, 7]. Take [8, 9]. 4 meetings.",
        "With coins 4, 3, 1 and amount 6 the greedy choice takes 4 first, then needs 1 + 1: three coins. But 3 + 3 uses only two coins, so greedy is not always optimal.",
        "Lesson: greedy is fast, but you must be sure it is correct for your problem.",
      ],
      mistakes: [
        "Assuming greedy always works. Test it against a few small examples you can solve by hand.",
        "Choosing the wrong thing to sort by. For meetings, sorting by end time is right, not start time.",
        "Forgetting to sort when the greedy rule needs ordered input.",
      ],
      complexity: "Often dominated by sorting: O(n log n). The greedy loop itself is usually O(n). Space is O(1) or O(n).",
      practice: [
        { title: "Fewest coins", prompt: "Make 41 cents with coins 1, 5, 10, 25 and print the coins.", hint: "Sort coins from biggest to smallest and take as many as you can of each." },
        { title: "Jump game", prompt: "Given how far you can jump from each square, can you reach the end?", hint: "Track the furthest square you can reach so far." },
        { title: "Find a counter-example", prompt: "Find coins and an amount where greedy uses too many coins.", hint: "Try coins [1, 3, 4] and amount 6." },
      ],
      check: q("gr-check", "What does a greedy algorithm do at each step?", ["Takes the best-looking choice right now", "Tries every choice", "Undoes the last choice", "Sorts at the end"], 0, "Greedy never reconsiders. It always grabs the option that looks best at that moment."),
    }),
    deepLesson({
      id: "dp-memoization",
      title: "Dynamic Programming: Memoization",
      intro: "Dynamic programming (DP) solves a big problem by solving smaller overlapping pieces once and remembering the answers.",
      meaning: "A problem has overlapping subproblems when the same smaller question is asked many times (like fib(3) inside fib(5)). Memoization stores each answer the first time, in a dictionary, so it is never recalculated.",
      why: "It can turn a hopelessly slow exponential solution into a fast linear one with just a few extra lines.",
      how: [
        "Write the plain recursive solution first.",
        "Make a memo dictionary to store answers by the input.",
        "At the start of the function: if the input is in the memo, return it.",
        "Otherwise calculate, store the result in the memo, then return it.",
      ],
      examples: [
        py(src`
memo = {}

def fib(n):
    if n in memo:
        return memo[n]
    if n < 2:
        return n
    memo[n] = fib(n - 1) + fib(n - 2)
    return memo[n]

print(fib(10))
print(fib(50))
`, "55\n12586269025"),
        js(src`
const memo = {};

function fib(n) {
  if (n in memo) {
    return memo[n];
  }
  if (n < 2) {
    return n;
  }
  memo[n] = fib(n - 1) + fib(n - 2);
  return memo[n];
}

console.log(fib(10));
console.log(fib(50));
`, "55\n12586269025"),
        py(src`
memo = {}

def stairs(n):
    if n <= 1:
        return 1
    if n in memo:
        return memo[n]
    memo[n] = stairs(n - 1) + stairs(n - 2)
    return memo[n]

print(stairs(5))
print(stairs(30))
`, "8\n1346269", "Python: climbing stairs"),
      ],
      walkthrough: [
        "fib(5) asks for fib(4) and fib(3). fib(4) asks for fib(3) and fib(2).",
        "The first time fib(3) is solved it is stored in memo. The second request for fib(3) just reads the memo, with no more recursion.",
        "Every value from 0 to n is computed exactly once, so the number of calls drops from about 2ⁿ to about 2n.",
        "Climbing stairs: you can climb 1 or 2 steps at a time. Ways to reach step n = ways to reach n - 1 plus ways to reach n - 2.",
      ],
      mistakes: [
        "Forgetting to save the result in the memo before returning.",
        "Using a memo key that does not capture all the inputs (if the function has two parameters, the key must hold both).",
        "Memoizing a function that has side effects or changes over time.",
      ],
      complexity: "fib with memoization: O(n) time and O(n) space (the memo plus the recursion). Without the memo it was O(2ⁿ).",
      practice: [
        { title: "Memoize factorial", prompt: "Add a memo to factorial. Is it useful?", hint: "Each value is only asked once in a single call, so the memo only helps across several calls." },
        { title: "Grid paths", prompt: "Count the ways to travel from the top-left to the bottom-right of a grid, moving only right or down.", hint: "paths(r, c) = paths(r - 1, c) + paths(r, c - 1)." },
        { title: "House robber", prompt: "Pick non-neighbouring houses to rob the most money.", hint: "best(i) = max(best(i - 1), best(i - 2) + money[i])." },
      ],
      check: q("dm-check", "What is memoization?", ["Saving answers so they are not recomputed", "Sorting a list", "Writing comments", "Running code in parallel"], 0, "Memoization stores each computed result and reuses it when the same input appears again."),
    }),
    deepLesson({
      id: "dp-tabulation",
      title: "Dynamic Programming: Tabulation",
      intro: "Tabulation is the other way to do DP: instead of recursion, you fill in a table from the smallest subproblems up to the final answer.",
      meaning: "You decide what each table cell means (for example, dp[i] is the answer for amount i), set the starting cells, and then use a loop to fill the rest using earlier cells.",
      why: "There is no recursion, so no call stack limit, and it is often faster and easier to follow. It also shows clearly how smaller results build towards the final answer.",
      how: [
        "Say in words what dp[i] means.",
        "Fill the base cells, such as dp[0].",
        "Loop i from small to large, and compute dp[i] from cells you have already filled.",
        "The answer is the last cell (or the best cell).",
      ],
      examples: [
        py(src`
def min_coins(coins, amount):
    INF = 10 ** 9
    dp = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a and dp[a - coin] + 1 < dp[a]:
                dp[a] = dp[a - coin] + 1
    return dp[amount] if dp[amount] < INF else -1

print(min_coins([1, 3, 4], 6))
print(min_coins([2], 3))
`, "2\n-1"),
        js(src`
function minCoins(coins, amount) {
  const INF = 1000000000;
  const dp = [0];
  for (let a = 1; a <= amount; a++) {
    dp.push(INF);
  }
  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) {
      if (coin <= a && dp[a - coin] + 1 < dp[a]) {
        dp[a] = dp[a - coin] + 1;
      }
    }
  }
  return dp[amount] < INF ? dp[amount] : -1;
}

console.log(minCoins([1, 3, 4], 6));
console.log(minCoins([2], 3));
`, "2\n-1"),
        cpp(src`
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> coins = {1, 3, 4};
    int amount = 6;
    vector<int> dp(amount + 1, 1000000);
    dp[0] = 0;
    for (int a = 1; a <= amount; a++)
        for (int coin : coins)
            if (coin <= a && dp[a - coin] + 1 < dp[a])
                dp[a] = dp[a - coin] + 1;
    cout << dp[amount] << endl;
    return 0;
}
`, "2", "C++"),
      ],
      walkthrough: [
        "dp[a] = the fewest coins to make amount a. dp[0] = 0 (no coins for zero).",
        "dp[1] = 1 (coin 1). dp[2] = 2 (1 + 1). dp[3] = 1 (coin 3). dp[4] = 1 (coin 4).",
        "dp[5] = min(dp[4] + 1, dp[2] + 1, dp[1] + 1) = 2 (for example 4 + 1).",
        "dp[6] = min(dp[5] + 1, dp[3] + 1, dp[2] + 1) = 2 (3 + 3). Greedy would have wrongly said 3 coins.",
      ],
      mistakes: [
        "Not defining what dp[i] means. Without that, the formula will not make sense.",
        "Using a starting value of 0 for \"impossible\". Use a huge number (infinity) for minimums.",
        "Filling the table in the wrong order, so a cell uses a value that is not computed yet.",
      ],
      complexity: "Coin change: O(amount × number of coins) time and O(amount) space. A 2D table for two inputs uses O(rows × columns).",
      practice: [
        { title: "Fibonacci table", prompt: "Compute fib(n) with a table and a loop only.", hint: "dp[0] = 0, dp[1] = 1, dp[i] = dp[i - 1] + dp[i - 2]." },
        { title: "Count the ways to make change", prompt: "Count (not minimise) the ways to make an amount.", hint: "dp[a] += dp[a - coin], with coins as the OUTER loop." },
        { title: "Longest common subsequence", prompt: "Find the longest common subsequence length of two words.", hint: "Use a 2D table. Match: dp[i][j] = dp[i-1][j-1] + 1, otherwise take the max of the cell above and the cell to the left." },
      ],
      check: q("dt-check", "In tabulation, in what order do you fill the table?", ["From smallest subproblems up to the answer", "From the answer down", "Randomly", "Only the last cell"], 0, "Each cell depends on smaller ones, so they must be ready first."),
    }),
  ],
  quiz: [
    q("gd1", "Which statement is true about greedy algorithms?", ["They are fast but not always correct", "They always find the best answer", "They always use recursion", "They try all options"], 0, "Greedy works for some problems but can give wrong answers for others, like coins 1, 3, 4."),
    q("gd2", "What do you need for dynamic programming to help?", ["Overlapping subproblems", "A sorted list", "A graph", "A queue"], 0, "DP shines when the same smaller questions are asked repeatedly."),
    q("gd3", "Memoization stores results in:", ["A dictionary (or similar lookup) keyed by the input", "A stack", "A random file", "The loop counter"], 0, "A dictionary lets you check quickly whether an input has already been solved."),
    q("gd4", "What is the difference between memoization and tabulation?", ["Memoization is top-down with recursion, tabulation fills a table bottom-up", "They are identical", "Tabulation uses recursion only", "Memoization only works for strings"], 0, "Memoization starts from the big problem and caches; tabulation starts from small cases and builds up."),
  ],
};
