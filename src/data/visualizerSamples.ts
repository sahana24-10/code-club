import type { TraceLanguage } from "../lib/trace/types";
import { src } from "./src";

// Starter programs for the "Visualize my code" editor. They are only text to edit:
// every visualization is generated from whatever code is in the editor when you press the button.
export interface Sample {
  id: string;
  label: string;
  code: Record<TraceLanguage, string>;
}

export const SAMPLES: Sample[] = [
  {
    id: "sum-list",
    label: "Add up a list",
    code: {
      javascript: src`
const nums = [4, 8, 15, 16];
let total = 0;
for (let i = 0; i < nums.length; i++) {
  total += nums[i];
}
console.log("Total:", total);
`,
      python: src`
nums = [4, 8, 15, 16]
total = 0
for i in range(len(nums)):
    total += nums[i]
print("Total:", total)
`,
    },
  },
  {
    id: "bubble",
    label: "Bubble sort (swapping)",
    code: {
      javascript: src`
const arr = [5, 2, 9, 1];
for (let i = 0; i < arr.length - 1; i++) {
  for (let j = 0; j < arr.length - 1 - i; j++) {
    if (arr[j] > arr[j + 1]) {
      const temp = arr[j];
      arr[j] = arr[j + 1];
      arr[j + 1] = temp;
    }
  }
}
console.log(arr);
`,
      python: src`
arr = [5, 2, 9, 1]
n = len(arr)
for i in range(n - 1):
    for j in range(n - 1 - i):
        if arr[j] > arr[j + 1]:
            arr[j], arr[j + 1] = arr[j + 1], arr[j]
print(arr)
`,
    },
  },
  {
    id: "binary-search",
    label: "Binary search",
    code: {
      javascript: src`
function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) {
      return mid;
    } else if (arr[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}
console.log(binarySearch([1, 3, 5, 7, 9, 11], 9));
`,
      python: src`
def binary_search(arr, target):
    low = 0
    high = len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1

print(binary_search([1, 3, 5, 7, 9, 11], 9))
`,
    },
  },
  {
    id: "two-pointers",
    label: "Two pointers (pair sum)",
    code: {
      javascript: src`
const nums = [1, 2, 4, 7, 11, 15];
const target = 15;
let left = 0;
let right = nums.length - 1;
while (left < right) {
  const sum = nums[left] + nums[right];
  if (sum === target) {
    console.log("Found:", nums[left], nums[right]);
    break;
  } else if (sum < target) {
    left++;
  } else {
    right--;
  }
}
`,
      python: src`
nums = [1, 2, 4, 7, 11, 15]
target = 15
left = 0
right = len(nums) - 1
while left < right:
    total = nums[left] + nums[right]
    if total == target:
        print("Found:", nums[left], nums[right])
        break
    elif total < target:
        left += 1
    else:
        right -= 1
`,
    },
  },
  {
    id: "factorial",
    label: "Recursion (factorial)",
    code: {
      javascript: src`
function factorial(n) {
  if (n <= 1) {
    return 1;
  }
  return n * factorial(n - 1);
}
console.log(factorial(4));
`,
      python: src`
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print(factorial(4))
`,
    },
  },
  {
    id: "stack-queue",
    label: "Stack and queue",
    code: {
      javascript: src`
const stack = [];
stack.push(1);
stack.push(2);
stack.push(3);
const top = stack.pop();
const queue = [10, 20, 30];
const first = queue.shift();
console.log(top, first, stack, queue);
`,
      python: src`
stack = []
stack.append(1)
stack.append(2)
stack.append(3)
top = stack.pop()
queue = [10, 20, 30]
first = queue.pop(0)
print(top, first, stack, queue)
`,
    },
  },
  {
    id: "linked-list",
    label: "Linked list walk",
    code: {
      javascript: src`
const c = { value: 3, next: null };
const b = { value: 2, next: c };
const head = { value: 1, next: b };
let node = head;
let total = 0;
while (node !== null) {
  total += node.value;
  node = node.next;
}
console.log(total);
`,
      python: src`
c = {"value": 3, "next": None}
b = {"value": 2, "next": c}
head = {"value": 1, "next": b}
node = head
total = 0
while node is not None:
    total += node["value"]
    node = node["next"]
print(total)
`,
    },
  },
];
