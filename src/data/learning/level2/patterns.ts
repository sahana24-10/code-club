import { src } from "../../src";
import { deepLesson, js, py, q } from "../deepHelpers";
import type { LearningPath } from "../types";

export const patternsPath: LearningPath = {
  id: "patterns",
  level: 2,
  title: "Problem-Solving Patterns",
  description: "Reusable tricks that turn slow, nested loops into fast, simple solutions.",
  language: "python",
  badge: "★",
  lessons: [
    deepLesson({
      id: "two-pointers",
      title: "Two Pointers",
      intro: "Two pointers means using two position variables that walk through the same list, often from opposite ends. With them, one pass can replace a slow loop inside a loop.",
      meaning: "A \"pointer\" here is just an index: a number that says which item you are looking at. You keep two of them, usually called left and right, and move them by a simple rule.",
      why: "Many \"find a pair\" or \"compare both ends\" problems need two nested loops, which gets slow for long lists. On sorted data, two pointers solve them with a single pass.",
      how: [
        "Put left at index 0 and right at the last index.",
        "Look at the two items and work out what you need (for example their sum).",
        "If the sum is too small, move left one step right to get a bigger number. If it is too big, move right one step left.",
        "Stop when you find the answer, or when left and right meet.",
      ],
      examples: [
        py(src`
def pair_with_sum(nums, target):
    left = 0
    right = len(nums) - 1
    while left < right:
        total = nums[left] + nums[right]
        if total == target:
            return (left, right)
        elif total < target:
            left += 1
        else:
            right -= 1
    return None

nums = [1, 2, 4, 7, 11, 15]
print(pair_with_sum(nums, 15))
print(pair_with_sum(nums, 100))
`, "(2, 4)\nNone"),
        js(src`
function pairWithSum(nums, target) {
  let left = 0;
  let right = nums.length - 1;
  while (left < right) {
    const total = nums[left] + nums[right];
    if (total === target) {
      return [left, right];
    } else if (total < target) {
      left++;
    } else {
      right--;
    }
  }
  return null;
}

const nums = [1, 2, 4, 7, 11, 15];
console.log(pairWithSum(nums, 15));
console.log(pairWithSum(nums, 100));
`, "[ 2, 4 ]\nnull"),
        py(src`
nums = [10, 20, 30, 40, 50]
left = 0
right = len(nums) - 1
while left < right:
    nums[left], nums[right] = nums[right], nums[left]
    left += 1
    right -= 1
print(nums)
`, "[50, 40, 30, 20, 10]", "Python: reverse in place"),
      ],
      walkthrough: [
        "List [1, 2, 4, 7, 11, 15], target 15. left = 0 (value 1), right = 5 (value 15). Sum = 16, which is too big, so right moves to index 4.",
        "left = 0 (1), right = 4 (11). Sum = 12, too small, so left moves to index 1.",
        "left = 1 (2), right = 4 (11). Sum = 13, still too small, so left moves to index 2.",
        "left = 2 (4), right = 4 (11). Sum = 15. Found it! The answer is the pair of positions (2, 4).",
      ],
      mistakes: [
        "Using the sorted-array rule on an unsorted list. The \"too small, move left\" logic only works when the numbers are in order.",
        "Writing while left <= right when the two pointers must be different items. That can pair an item with itself.",
        "Moving the wrong pointer. A bigger sum needs a bigger left item or a smaller right item, so check your direction.",
      ],
      complexity: "Time: O(n), because left and right together move at most n steps. Space: O(1), because you only store two extra numbers.",
      practice: [
        { title: "Is it a palindrome?", prompt: "Check whether a word reads the same forwards and backwards using two pointers.", hint: "Compare word[left] with word[right]. If they differ, it is not a palindrome. Move both inwards." },
        { title: "Pair with a given difference", prompt: "In a sorted list, find two numbers whose difference is k.", hint: "Start both pointers on the left. Move the right pointer to grow the difference, the left pointer to shrink it." },
        { title: "Squares of a sorted list", prompt: "Given a sorted list that may contain negatives, return the sorted squares in O(n).", hint: "The biggest square is at one of the two ends. Compare them, take the bigger, and move that pointer inwards." },
      ],
      check: q("tp-check", "In a sorted list, the sum of the two pointed-at numbers is smaller than the target. What should you do?", ["Move the left pointer one step right", "Move the right pointer one step left", "Move both pointers one step left", "Stop, there is no answer"], 0, "A smaller sum needs a bigger number. The left item is the smallest, so moving left to the right gives a bigger value."),
    }),
    deepLesson({
      id: "sliding-window",
      title: "Sliding Window",
      intro: "A sliding window is a group of neighbouring items that slides along a list. Instead of adding up every group from scratch, you update the answer by adding the new item and removing the old one.",
      meaning: "Imagine a frame covering k items in a row. Slide it one step: one item enters on the right, one leaves on the left. A fixed window always has the same size. A variable window grows and shrinks.",
      why: "Questions like \"best sum of 3 days in a row\" or \"longest stretch without a repeat\" would need a loop inside a loop. The window keeps a running total, so each item is touched only about twice.",
      how: [
        "Add items to the window until it has the size you need.",
        "Record the answer for the first window (for example its sum).",
        "Slide: add the next item on the right and subtract the item that leaves on the left.",
        "After each slide, update your best answer. Repeat until the end of the list.",
      ],
      examples: [
        py(src`
def best_sum(nums, k):
    window = 0
    best = 0
    for i in range(len(nums)):
        window += nums[i]
        if i >= k:
            window -= nums[i - k]
        if i >= k - 1:
            best = max(best, window)
    return best

print(best_sum([2, 1, 5, 1, 3, 2], 3))
`, "9"),
        js(src`
function bestSum(nums, k) {
  let window = 0;
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    window += nums[i];
    if (i >= k) {
      window -= nums[i - k];
    }
    if (i >= k - 1) {
      best = Math.max(best, window);
    }
  }
  return best;
}

console.log(bestSum([2, 1, 5, 1, 3, 2], 3));
`, "9"),
        py(src`
def longest_unique(text):
    seen = {}
    start = 0
    best = 0
    for end in range(len(text)):
        ch = text[end]
        if ch in seen and seen[ch] >= start:
            start = seen[ch] + 1
        seen[ch] = end
        best = max(best, end - start + 1)
    return best

print(longest_unique("abcabcbb"))
`, "3", "Python: variable window"),
      ],
      walkthrough: [
        "List [2, 1, 5, 1, 3, 2], window size k = 3.",
        "After 3 items the first window is [2, 1, 5] with sum 8. best = 8.",
        "Slide: add 1, remove 2. Sum = 7 (window [1, 5, 1]). best stays 8.",
        "Slide: add 3, remove 1. Sum = 9 (window [5, 1, 3]). best = 9.",
        "Slide: add 2, remove 5. Sum = 6 (window [1, 3, 2]). The answer is 9.",
      ],
      mistakes: [
        "Recomputing the whole window sum every time. That brings back the slow nested loop.",
        "Off-by-one errors: the first full window ends at index k - 1, not k.",
        "In a variable window, forgetting to shrink from the left when the rule is broken.",
      ],
      complexity: "Time: O(n), each item enters and leaves the window once. Space: O(1) for a fixed window of numbers (O(k) if you store the window's contents).",
      practice: [
        { title: "Average of every window", prompt: "Print the average of every group of k neighbours.", hint: "Keep a running sum and divide by k each time the window is full." },
        { title: "Smallest subarray with sum at least S", prompt: "Find the shortest run of items whose sum is at least S (all numbers positive).", hint: "Grow the right edge until the sum is big enough, then shrink the left edge as far as possible." },
        { title: "Longest run of 1s with one flip", prompt: "In a list of 0s and 1s you may flip one 0. How long can a run of 1s be?", hint: "Keep a window with at most one 0 inside it. Shrink when it has two." },
      ],
      check: q("sw-check", "A fixed window of size 4 slides one step. What happens to the running sum?", ["Add the new item and subtract the item that left", "Add all four items again", "Subtract the new item", "Double the sum"], 0, "Only two items change when the window slides: one enters, one leaves. Adjusting the sum takes constant time."),
    }),
    deepLesson({
      id: "prefix-sum",
      title: "Prefix Sum",
      intro: "A prefix sum list stores running totals. Once it is built, you can find the sum of any range of items with one subtraction.",
      meaning: "prefix[i] holds the sum of all items before position i. So the sum of items from position a up to (not including) b is prefix[b] - prefix[a].",
      why: "If you must answer many \"sum from here to there\" questions, adding each range with a loop is slow. Building the prefix list once makes every question instant.",
      how: [
        "Make a list prefix with a first value of 0.",
        "For each item, add it to the last total and append the new total.",
        "To get the sum of items a to b-1, calculate prefix[b] - prefix[a].",
        "Answer as many range questions as you like, each in one step.",
      ],
      examples: [
        py(src`
nums = [3, 1, 4, 1, 5, 9]
prefix = [0]
for n in nums:
    prefix.append(prefix[-1] + n)
print(prefix)

def range_sum(a, b):
    return prefix[b] - prefix[a]

print(range_sum(1, 4))
print(range_sum(0, 6))
`, "[0, 3, 4, 8, 9, 14, 23]\n6\n23"),
        js(src`
const nums = [3, 1, 4, 1, 5, 9];
const prefix = [0];
for (const n of nums) {
  prefix.push(prefix[prefix.length - 1] + n);
}
console.log(prefix.join(", "));

function rangeSum(a, b) {
  return prefix[b] - prefix[a];
}

console.log(rangeSum(1, 4));
console.log(rangeSum(0, 6));
`, "0, 3, 4, 8, 9, 14, 23\n6\n23"),
      ],
      walkthrough: [
        "nums = [3, 1, 4, 1, 5, 9]. Start with prefix = [0].",
        "Add 3 → 3, add 1 → 4, add 4 → 8, add 1 → 9, add 5 → 14, add 9 → 23. So prefix = [0, 3, 4, 8, 9, 14, 23].",
        "rangeSum(1, 4) means items at positions 1, 2, 3 (1 + 4 + 1 = 6). The formula gives prefix[4] - prefix[1] = 9 - 3 = 6.",
        "rangeSum(0, 6) is everything: prefix[6] - prefix[0] = 23 - 0 = 23.",
      ],
      mistakes: [
        "Forgetting the leading 0. Without it, a range that starts at the first item has nothing to subtract.",
        "Mixing up inclusive and exclusive ends. Decide once whether b is included, and keep to it.",
        "Rebuilding the prefix list for every question. Build it once and reuse it.",
      ],
      complexity: "Building: O(n) time and O(n) space. Each range question after that: O(1) time.",
      practice: [
        { title: "Many range questions", prompt: "Given 1000 questions of the form (a, b), print the sum for each.", hint: "Build the prefix list once, then answer each question with a subtraction." },
        { title: "Equal left and right sums", prompt: "Find a position where the sum on its left equals the sum on its right.", hint: "For position i: left = prefix[i], right = prefix[n] - prefix[i + 1]." },
        { title: "Count subarrays with sum k", prompt: "Count how many runs of neighbours add up to k.", hint: "Two prefix values that differ by k mark a run. A hash map of seen prefix sums makes this O(n)." },
      ],
      check: q("ps-check", "With prefix = [0, 3, 4, 8, 9, 14, 23], what is the sum of the items at positions 2, 3 and 4?", ["10", "14", "6", "9"], 0, "The sum of positions 2 to 4 is prefix[5] - prefix[2] = 14 - 4 = 10 (items 4 + 1 + 5)."),
    }),
    deepLesson({
      id: "fast-slow-pointers",
      title: "Fast and Slow Pointers",
      intro: "Fast and slow pointers are two pointers that move through a structure at different speeds. The slow one takes one step at a time and the fast one takes two.",
      meaning: "Because the fast pointer covers twice the distance, when it reaches the end, the slow one is exactly in the middle. In a loop, the fast pointer eventually catches the slow one.",
      why: "It finds the middle of a linked list in one pass, and it detects cycles (a list that loops back on itself) without using extra memory.",
      how: [
        "Start both pointers at the head (the first node).",
        "Each round, move slow one step and fast two steps.",
        "To find the middle: when fast reaches the end, slow is at the middle.",
        "To detect a cycle: if fast ever meets slow, there is a loop. If fast reaches the end (None / null), there is no loop.",
      ],
      examples: [
        py(src`
d = {"value": 4, "next": None}
c = {"value": 3, "next": d}
b = {"value": 2, "next": c}
a = {"value": 1, "next": b}

slow = a
fast = a
while fast is not None and fast["next"] is not None:
    slow = slow["next"]
    fast = fast["next"]["next"]
print("Middle value:", slow["value"])
`, "Middle value: 3"),
        js(src`
const d = { value: 4, next: null };
const c = { value: 3, next: d };
const b = { value: 2, next: c };
const a = { value: 1, next: b };

let slow = a;
let fast = a;
while (fast !== null && fast.next !== null) {
  slow = slow.next;
  fast = fast.next.next;
}
console.log("Middle value:", slow.value);
`, "Middle value: 3"),
        py(src`
c = {"value": 3, "next": None}
b = {"value": 2, "next": c}
a = {"value": 1, "next": b}
c["next"] = b

slow = a
fast = a
steps = 0
has_cycle = False
while fast is not None and fast["next"] is not None and steps < 20:
    slow = slow["next"]
    fast = fast["next"]["next"]
    steps += 1
    if slow is fast:
        has_cycle = True
        break
print("Cycle found:", has_cycle)
`, "Cycle found: True", "Python: detect a cycle"),
      ],
      walkthrough: [
        "List 1 → 2 → 3 → 4. slow and fast both start at node 1.",
        "Round 1: slow moves to 2, fast moves to 3.",
        "Round 2: slow moves to 3, fast tries to move two steps, from 3 it goes to 4 then to the end (None). fast is now None.",
        "The loop stops. slow is at node 3, which is the middle (for an even length, the second middle).",
      ],
      mistakes: [
        "Checking only fast is not None. You also need fast.next to exist before moving two steps.",
        "Using this on a plain list when a simple len(list) // 2 works. The trick is meant for linked lists, where the length is unknown.",
        "Forgetting a step limit while experimenting with cyclic data. A cycle with no stop condition runs forever.",
      ],
      complexity: "Time: O(n). Space: O(1), because only two pointers are stored. That is the big win over remembering every visited node.",
      practice: [
        { title: "Middle of the list", prompt: "Return the middle node's value of any linked list.", hint: "Move slow by 1 and fast by 2. When fast cannot move, slow is in the middle." },
        { title: "Does it loop?", prompt: "Tell whether a linked list contains a cycle.", hint: "If fast catches slow, the answer is yes. If fast reaches None, the answer is no." },
        { title: "Remove the Nth node from the end", prompt: "Delete the node that is N steps from the end in one pass.", hint: "Move fast N steps ahead first, then move both until fast reaches the end." },
      ],
      check: q("fs-check", "In the middle-of-the-list problem, when fast reaches the end, where is slow?", ["At the middle", "At the first node", "At the last node", "Past the end"], 0, "Fast moves twice as quickly, so when it has travelled the whole list, slow has travelled half of it."),
    }),
    deepLesson({
      id: "hash-maps",
      title: "Hash Maps and Frequency Counting",
      intro: "A hash map (called a dictionary in Python and an object or Map in JavaScript) stores key and value pairs and finds any key almost instantly.",
      meaning: "Instead of searching a list item by item, you jump straight to the answer by its key, like looking a word up in a real dictionary. Counting how often things appear is called frequency counting.",
      why: "Searching a list takes O(n) time. A hash map lookup takes about O(1). That turns many slow loops into one quick pass, for example counting letters or checking if you have seen a number before.",
      how: [
        "Create an empty map.",
        "For each item, read its current count (or 0 if it has never been seen).",
        "Store the count plus one under that item's key.",
        "Use the finished map to answer questions: the most common item, whether anything repeats, and so on.",
      ],
      examples: [
        py(src`
text = "banana"
counts = {}
for ch in text:
    counts[ch] = counts.get(ch, 0) + 1
print(counts)

best = None
for ch in counts:
    if best is None or counts[ch] > counts[best]:
        best = ch
print("Most common:", best)
`, "{'b': 1, 'a': 3, 'n': 2}\nMost common: a"),
        js(src`
const text = "banana";
const counts = {};
for (const ch of text) {
  counts[ch] = (counts[ch] || 0) + 1;
}
console.log(counts);

let best = null;
for (const ch in counts) {
  if (best === null || counts[ch] > counts[best]) {
    best = ch;
  }
}
console.log("Most common:", best);
`, "{ b: 1, a: 3, n: 2 }\nMost common: a"),
        py(src`
def two_sum(nums, target):
    seen = {}
    for i in range(len(nums)):
        need = target - nums[i]
        if need in seen:
            return (seen[need], i)
        seen[nums[i]] = i
    return None

print(two_sum([2, 7, 11, 15], 9))
print(two_sum([3, 2, 4], 6))
`, "(0, 1)\n(1, 2)", "Python: two sum with a map"),
      ],
      walkthrough: [
        "Counting \"banana\": b appears once, a appears 3 times, n appears twice. counts = {b: 1, a: 3, n: 2}.",
        "To find the most common letter, check each key and keep the one with the biggest count: a.",
        "Two sum on [2, 7, 11, 15] with target 9: at 2 we need 7 (not seen yet), so store 2. At 7 we need 2, which is in the map at index 0. The answer is (0, 1).",
      ],
      mistakes: [
        "Reading a key that is not in the map. Use get(key, 0) in Python or (counts[key] || 0) in JavaScript.",
        "Using a list and a loop to check \"have I seen this?\". A map makes that check O(1).",
        "Forgetting that keys are unique: setting an existing key replaces its value.",
      ],
      complexity: "Time: O(n) for one pass, since each lookup and insert is about O(1). Space: O(k), where k is the number of different keys.",
      practice: [
        { title: "First repeated letter", prompt: "Return the first letter in a word that appears twice.", hint: "Keep a map (or set) of seen letters. The first time you meet one already in it, that is the answer." },
        { title: "Anagram check", prompt: "Are two words made of exactly the same letters?", hint: "Count letters in both and compare the two maps." },
        { title: "Group by length", prompt: "Group a list of words by their length.", hint: "Use the length as the key and a list of words as the value." },
      ],
      check: q("hm-check", "Why is a hash map better than a list for asking \"have I seen this number before?\"", ["A lookup takes about one step instead of checking every item", "It uses no memory at all", "It keeps the numbers sorted", "It only works with text"], 0, "A hash map jumps straight to the key, so the check is about O(1). A list must be searched item by item, O(n)."),
    }),
  ],
  quiz: [
    q("pat1", "Which pattern helps find the best total of 3 days in a row, without adding each group from scratch?", ["Sliding window", "Recursion", "Bubble sort", "Binary search"], 0, "A sliding window updates the total by adding the new day and removing the old one."),
    q("pat2", "Why does the two-pointer pair-sum method need a sorted list?", ["So moving a pointer reliably makes the sum bigger or smaller", "So the list uses less memory", "So Python can loop faster", "It does not need a sorted list"], 0, "The rule \"move left for a bigger sum, right for a smaller sum\" only works when the items are in order."),
    q("pat3", "If prefix = [0, 2, 5, 6, 10], what is the sum of the items at positions 1 and 2?", ["4", "5", "6", "9"], 0, "prefix[3] - prefix[1] = 6 - 2 = 4."),
    q("pat4", "What is the main benefit of fast and slow pointers on a linked list?", ["Finding the middle or a cycle in one pass using O(1) extra space", "Sorting the list quickly", "Making the list shorter", "Counting the words"], 0, "The two speeds let you detect the middle and loops without storing visited nodes."),
  ],
};
