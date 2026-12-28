import { src } from "../../src";
import { c, cpp, deepLesson, js, py, q } from "../deepHelpers";
import type { LearningPath } from "../types";

export const algorithmsPath: LearningPath = {
  id: "algorithms",
  level: 2,
  title: "Searching, Sorting & Recursion",
  description: "Classic algorithms every programmer meets: finding things, putting them in order, and thinking recursively.",
  language: "python",
  badge: "↕",
  lessons: [
    deepLesson({
      id: "linear-search",
      title: "Linear Search",
      intro: "Linear search is the simplest way to find something: look at the items one by one until you find it or run out.",
      meaning: "It is like checking each page of a book for a word. It works on any list, sorted or not.",
      why: "It is easy to write and always correct. For short or unsorted lists it is the right tool, and it is the baseline other searches are compared with.",
      how: [
        "Start at the first item.",
        "Compare it with the target.",
        "If it matches, return its position. If not, move to the next item.",
        "If you reach the end without a match, report that it is not there (for example -1).",
      ],
      examples: [
        py(src`
def linear_search(items, target):
    for i in range(len(items)):
        if items[i] == target:
            return i
    return -1

fruits = ["kiwi", "plum", "fig", "pear"]
print(linear_search(fruits, "fig"))
print(linear_search(fruits, "grape"))
`, "2\n-1"),
        js(src`
function linearSearch(items, target) {
  for (let i = 0; i < items.length; i++) {
    if (items[i] === target) {
      return i;
    }
  }
  return -1;
}

const fruits = ["kiwi", "plum", "fig", "pear"];
console.log(linearSearch(fruits, "fig"));
console.log(linearSearch(fruits, "grape"));
`, "2\n-1"),
        c(src`
#include <stdio.h>

int linear_search(int items[], int n, int target) {
    for (int i = 0; i < n; i++) {
        if (items[i] == target) {
            return i;
        }
    }
    return -1;
}

int main(void) {
    int nums[] = {7, 3, 9, 4};
    printf("%d\n", linear_search(nums, 4, 9));
    printf("%d\n", linear_search(nums, 4, 5));
    return 0;
}
`, "2\n-1", "C"),
      ],
      walkthrough: [
        "Searching for \"fig\" in [kiwi, plum, fig, pear].",
        "Position 0: kiwi, no match. Position 1: plum, no match.",
        "Position 2: fig, a match! Return 2.",
        "Searching for \"grape\" checks all 4 items, finds nothing, and returns -1.",
      ],
      mistakes: [
        "Returning -1 inside the loop. That would give up after the first mismatch. Return -1 only after the loop ends.",
        "Confusing the position (index) with the item itself.",
        "Using linear search on huge sorted lists when binary search would be much faster.",
      ],
      complexity: "Best case O(1) (first item), worst and average case O(n). Space: O(1).",
      practice: [
        { title: "Find the last match", prompt: "Return the position of the LAST time a value appears.", hint: "Loop from the end, or keep updating a variable on every match." },
        { title: "Count matches", prompt: "Count how many times a value appears.", hint: "Do not return early. Add one to a counter on each match." },
        { title: "Find the smallest", prompt: "Find the smallest number without using min().", hint: "Remember the smallest seen so far and update it as you go." },
      ],
      check: q("ls-check", "In the worst case, how many items does linear search check in a list of n items?", ["n", "1", "log n", "n * n"], 0, "If the item is last or missing, linear search must look at all n items."),
    }),
    deepLesson({
      id: "binary-search",
      title: "Binary Search",
      intro: "Binary search finds an item in a SORTED list by repeatedly cutting the search area in half, like guessing a number with \"higher\" or \"lower\" hints.",
      meaning: "Keep three positions: low, high and mid (the middle). Compare the middle item with the target. If it is too small, the target must be in the right half, so move low up. If too big, move high down.",
      why: "Each step throws away half of what is left. A list of 1,000,000 items needs at most about 20 steps, where linear search could need a million.",
      how: [
        "Set low = 0 and high = last index. The list must be sorted.",
        "Find mid = (low + high) // 2 and look at the item there.",
        "If it equals the target, you are done. If it is smaller than the target, set low = mid + 1. If bigger, set high = mid - 1.",
        "Repeat while low <= high. If the range becomes empty, the target is not in the list.",
      ],
      examples: [
        py(src`
def binary_search(items, target):
    low = 0
    high = len(items) - 1
    while low <= high:
        mid = (low + high) // 2
        if items[mid] == target:
            return mid
        elif items[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1

nums = [2, 5, 8, 12, 16, 23, 38, 56]
print(binary_search(nums, 23))
print(binary_search(nums, 7))
`, "5\n-1", "Python: iterative"),
        js(src`
function binarySearch(items, target) {
  let low = 0;
  let high = items.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (items[mid] === target) {
      return mid;
    } else if (items[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}

const nums = [2, 5, 8, 12, 16, 23, 38, 56];
console.log(binarySearch(nums, 23));
console.log(binarySearch(nums, 7));
`, "5\n-1", "JavaScript: iterative"),
        py(src`
def search(items, target, low, high):
    if low > high:
        return -1
    mid = (low + high) // 2
    if items[mid] == target:
        return mid
    if items[mid] < target:
        return search(items, target, mid + 1, high)
    return search(items, target, low, mid - 1)

nums = [2, 5, 8, 12, 16, 23, 38, 56]
print(search(nums, 12, 0, len(nums) - 1))
`, "3", "Python: recursive"),
        cpp(src`
#include <iostream>
#include <vector>
using namespace std;

int binarySearch(const vector<int>& items, int target) {
    int low = 0, high = (int)items.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (items[mid] == target) return mid;
        if (items[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}

int main() {
    vector<int> nums = {2, 5, 8, 12, 16, 23, 38, 56};
    cout << binarySearch(nums, 56) << endl;
    return 0;
}
`, "7", "C++"),
      ],
      walkthrough: [
        "List [2, 5, 8, 12, 16, 23, 38, 56], target 23. low = 0, high = 7.",
        "mid = 3, the item is 12. 12 < 23, so the target is on the right. low becomes 4. Positions 0 to 3 are gone.",
        "mid = (4 + 7) // 2 = 5, the item is 23. It matches, so return 5.",
        "Only two items were checked out of eight. That is why it is so quick.",
      ],
      mistakes: [
        "Using binary search on an unsorted list. It will give wrong answers.",
        "Writing low = mid or high = mid instead of mid + 1 or mid - 1. That can loop forever.",
        "Using while low < high and missing the case where low == high is the answer.",
      ],
      complexity: "Time: O(log n), the range halves each step. Space: O(1) for the loop version, O(log n) for the recursive version (call stack).",
      practice: [
        { title: "Guess the number", prompt: "Write a program that finds a secret number from 1 to 100 and counts the guesses.", hint: "Always guess the middle of the remaining range." },
        { title: "First position of a value", prompt: "If a value repeats, find its FIRST position.", hint: "When you find it, remember it, then keep searching the left half." },
        { title: "Square root by search", prompt: "Find the whole-number square root of n using binary search.", hint: "Search from 0 to n for the biggest mid where mid * mid <= n." },
      ],
      check: q("bs-check", "A sorted list has 1,000 items. About how many steps does binary search need at most?", ["About 10", "About 500", "1,000", "About 100"], 0, "Each step halves the range: 1,000 → 500 → 250 → ... and after about 10 halvings only one item is left."),
    }),
    deepLesson({
      id: "bubble-sort",
      title: "Bubble Sort",
      intro: "Bubble sort puts a list in order by comparing neighbours and swapping them if they are in the wrong order. Big values \"bubble\" to the end.",
      meaning: "One pass goes through the list swapping out-of-order neighbours. After pass 1 the biggest item is at the end. After pass 2 the second biggest is in place, and so on.",
      why: "It is not fast, but it is the easiest sorting idea to understand, which makes it a great first sorting algorithm.",
      how: [
        "Compare items at positions j and j + 1.",
        "If the left one is bigger, swap them.",
        "After a full pass, the biggest unsorted item has reached its final place at the end.",
        "Repeat passes, each one stopping one place sooner, until everything is in order.",
      ],
      examples: [
        py(src`
def bubble_sort(items):
    n = len(items)
    for i in range(n - 1):
        for j in range(n - 1 - i):
            if items[j] > items[j + 1]:
                items[j], items[j + 1] = items[j + 1], items[j]
    return items

print(bubble_sort([5, 2, 9, 1, 7]))
`, "[1, 2, 5, 7, 9]"),
        js(src`
function bubbleSort(items) {
  for (let i = 0; i < items.length - 1; i++) {
    for (let j = 0; j < items.length - 1 - i; j++) {
      if (items[j] > items[j + 1]) {
        const temp = items[j];
        items[j] = items[j + 1];
        items[j + 1] = temp;
      }
    }
  }
  return items;
}

console.log(bubbleSort([5, 2, 9, 1, 7]).join(", "));
`, "1, 2, 5, 7, 9"),
        c(src`
#include <stdio.h>

int main(void) {
    int a[] = {5, 2, 9, 1, 7};
    int n = 5;
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (a[j] > a[j + 1]) {
                int temp = a[j];
                a[j] = a[j + 1];
                a[j + 1] = temp;
            }
        }
    }
    for (int i = 0; i < n; i++) printf("%d ", a[i]);
    printf("\n");
    return 0;
}
`, "1 2 5 7 9", "C"),
      ],
      walkthrough: [
        "Start: [5, 2, 9, 1, 7]. Pass 1: compare 5 and 2, swap → [2, 5, 9, 1, 7]. 5 and 9 are fine. 9 and 1 swap → [2, 5, 1, 9, 7]. 9 and 7 swap → [2, 5, 1, 7, 9]. The 9 is now in place.",
        "Pass 2: 2 and 5 are fine. 5 and 1 swap → [2, 1, 5, 7, 9]. 5 and 7 are fine. The 7 is in place too.",
        "Pass 3: 2 and 1 swap → [1, 2, 5, 7, 9].",
        "Pass 4: nothing needs to swap. The list is sorted. Try it in the Visual Lab to watch each swap.",
      ],
      mistakes: [
        "Letting j run to the last index. Then items[j + 1] is outside the list.",
        "Forgetting that the inner loop can stop earlier each pass (n - 1 - i).",
        "Expecting it to be fast. For large lists it is very slow compared with merge sort or quick sort.",
      ],
      complexity: "Time: O(n²) on average and in the worst case. O(n) best case if you stop early when a pass makes no swaps. Space: O(1) (sorts in place).",
      practice: [
        { title: "Stop early", prompt: "Improve bubble sort so it stops when a whole pass makes no swaps.", hint: "Use a swapped flag that you reset on every pass." },
        { title: "Sort backwards", prompt: "Sort from biggest to smallest.", hint: "Change > to <." },
        { title: "Count the swaps", prompt: "Count how many swaps it takes to sort [5, 2, 9, 1, 7].", hint: "Add one to a counter inside the if." },
      ],
      check: q("bu-check", "After the first full pass of bubble sort, which item is certainly in its final place?", ["The biggest item, at the end", "The smallest item, at the end", "The first item", "None of them"], 0, "The biggest item keeps getting swapped to the right until it reaches the end."),
    }),
    deepLesson({
      id: "selection-sort",
      title: "Selection Sort",
      intro: "Selection sort repeatedly finds the smallest item in the unsorted part and moves it to the front.",
      meaning: "The list is split into two parts: a sorted part at the left, which grows, and an unsorted part at the right, which shrinks. Each round \"selects\" the smallest remaining item.",
      why: "It makes very few swaps (at most n - 1), which matters when swapping is expensive. It is also easy to explain.",
      how: [
        "Look through the unsorted part to find the position of the smallest item.",
        "Swap that item with the first item of the unsorted part.",
        "The sorted part is now one item longer.",
        "Repeat until the unsorted part has one item left.",
      ],
      examples: [
        py(src`
def selection_sort(items):
    n = len(items)
    for i in range(n - 1):
        smallest = i
        for j in range(i + 1, n):
            if items[j] < items[smallest]:
                smallest = j
        items[i], items[smallest] = items[smallest], items[i]
    return items

print(selection_sort([64, 25, 12, 22, 11]))
`, "[11, 12, 22, 25, 64]"),
        js(src`
function selectionSort(items) {
  for (let i = 0; i < items.length - 1; i++) {
    let smallest = i;
    for (let j = i + 1; j < items.length; j++) {
      if (items[j] < items[smallest]) {
        smallest = j;
      }
    }
    const temp = items[i];
    items[i] = items[smallest];
    items[smallest] = temp;
  }
  return items;
}

console.log(selectionSort([64, 25, 12, 22, 11]).join(", "));
`, "11, 12, 22, 25, 64"),
      ],
      walkthrough: [
        "Start [64, 25, 12, 22, 11]. The smallest is 11 (position 4). Swap with position 0: [11, 25, 12, 22, 64].",
        "Next the smallest of [25, 12, 22, 64] is 12. Swap with position 1: [11, 12, 25, 22, 64].",
        "Smallest of [25, 22, 64] is 22. Swap with position 2: [11, 12, 22, 25, 64].",
        "Smallest of [25, 64] is 25, already in place. The list is sorted: [11, 12, 22, 25, 64].",
      ],
      mistakes: [
        "Swapping inside the inner loop. First find the smallest, then swap once.",
        "Starting the inner loop at i instead of i + 1. It still works but wastes a comparison.",
        "Thinking it gets faster on a nearly sorted list. It always does the same number of comparisons.",
      ],
      complexity: "Time: O(n²) in every case, because it always scans the unsorted part. Swaps: at most n - 1. Space: O(1).",
      practice: [
        { title: "Largest first", prompt: "Sort from biggest to smallest.", hint: "Select the largest instead of the smallest." },
        { title: "Print each round", prompt: "Print the list after each round.", hint: "Add a print after the swap." },
        { title: "Sort names", prompt: "Sort a list of names alphabetically.", hint: "String comparison with < works the same way." },
      ],
      check: q("se-check", "In selection sort, how many swaps happen per round?", ["At most one", "As many as comparisons", "Two", "None"], 0, "A round scans for the smallest, then does at most one swap to put it in place."),
    }),
    deepLesson({
      id: "insertion-sort",
      title: "Insertion Sort",
      intro: "Insertion sort builds a sorted list one item at a time, like sorting playing cards in your hand: pick up a card and slide it into the right place.",
      meaning: "The left part of the list is always sorted. Take the next item (the key), and shift bigger items one place right until you find where the key belongs.",
      why: "It is very fast on lists that are already nearly sorted, and it is simple. Real sorting libraries use it for small pieces.",
      how: [
        "Treat the first item as a sorted list of one.",
        "Take the next item as the key.",
        "Move left through the sorted part. Shift every bigger item one place to the right.",
        "Drop the key into the gap. Repeat for every item.",
      ],
      examples: [
        py(src`
def insertion_sort(items):
    for i in range(1, len(items)):
        key = items[i]
        j = i - 1
        while j >= 0 and items[j] > key:
            items[j + 1] = items[j]
            j -= 1
        items[j + 1] = key
    return items

print(insertion_sort([12, 11, 13, 5, 6]))
`, "[5, 6, 11, 12, 13]"),
        js(src`
function insertionSort(items) {
  for (let i = 1; i < items.length; i++) {
    const key = items[i];
    let j = i - 1;
    while (j >= 0 && items[j] > key) {
      items[j + 1] = items[j];
      j--;
    }
    items[j + 1] = key;
  }
  return items;
}

console.log(insertionSort([12, 11, 13, 5, 6]).join(", "));
`, "5, 6, 11, 12, 13"),
        cpp(src`
#include <iostream>
using namespace std;

int main() {
    int a[] = {12, 11, 13, 5, 6};
    int n = 5;
    for (int i = 1; i < n; i++) {
        int key = a[i];
        int j = i - 1;
        while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = key;
    }
    for (int i = 0; i < n; i++) cout << a[i] << " ";
    cout << endl;
    return 0;
}
`, "5 6 11 12 13", "C++"),
      ],
      walkthrough: [
        "Start [12, 11, 13, 5, 6]. The sorted part is [12].",
        "key = 11. 12 > 11 so shift 12 right, and put 11 first: [11, 12, 13, 5, 6].",
        "key = 13. 12 < 13 so it stays: [11, 12, 13, 5, 6].",
        "key = 5. Shift 13, 12, 11 right and place 5 first: [5, 11, 12, 13, 6]. key = 6: shift 13, 12, 11, place 6 after 5: [5, 6, 11, 12, 13].",
      ],
      mistakes: [
        "Using items[j] > key without checking j >= 0 first. That reads before the start of the list.",
        "Overwriting items[i] before saving it as key.",
        "Swapping instead of shifting. Shifting is faster because it needs fewer writes.",
      ],
      complexity: "Time: O(n²) in the worst case, O(n) when the list is already sorted. Space: O(1).",
      practice: [
        { title: "Sort descending", prompt: "Sort from biggest to smallest.", hint: "Change the comparison in the while loop." },
        { title: "Insert into a sorted list", prompt: "Insert one new number into an already-sorted list.", hint: "It is exactly one pass of the inner loop." },
        { title: "Count the shifts", prompt: "Count how many shifts happen for a given list.", hint: "Add one inside the while loop." },
      ],
      check: q("is-check", "On a list that is already sorted, insertion sort is:", ["Very fast (about n steps)", "As slow as ever (n²)", "Impossible", "Random"], 0, "Each key is already in place, so the while loop never runs and the work is about n comparisons."),
    }),
    deepLesson({
      id: "merge-sort",
      title: "Merge Sort",
      intro: "Merge sort splits the list in half, sorts each half, and merges the two sorted halves together. It is a divide and conquer algorithm.",
      meaning: "Divide the problem into smaller copies of itself, solve each (using the same method, recursively), then combine the answers. Merging two sorted lists is easy: always take the smaller front item.",
      why: "It is reliably fast: O(n log n) in every case. That is far quicker than the O(n²) sorts on big lists.",
      how: [
        "If the list has 0 or 1 items, it is already sorted. This is the base case.",
        "Split the list into a left half and a right half.",
        "Sort each half with merge sort (recursion).",
        "Merge: compare the front items of both halves, take the smaller, repeat, then add what is left.",
      ],
      examples: [
        py(src`
def merge(left, right):
    result = []
    i = 0
    j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1
    result.extend(left[i:])
    result.extend(right[j:])
    return result

def merge_sort(items):
    if len(items) <= 1:
        return items
    mid = len(items) // 2
    return merge(merge_sort(items[:mid]), merge_sort(items[mid:]))

print(merge_sort([38, 27, 43, 3, 9, 82, 10]))
`, "[3, 9, 10, 27, 38, 43, 82]"),
        js(src`
function merge(left, right) {
  const result = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) {
      result.push(left[i]);
      i++;
    } else {
      result.push(right[j]);
      j++;
    }
  }
  return result.concat(left.slice(i)).concat(right.slice(j));
}

function mergeSort(items) {
  if (items.length <= 1) {
    return items;
  }
  const mid = Math.floor(items.length / 2);
  return merge(mergeSort(items.slice(0, mid)), mergeSort(items.slice(mid)));
}

console.log(mergeSort([38, 27, 43, 3, 9, 82, 10]).join(", "));
`, "3, 9, 10, 27, 38, 43, 82"),
      ],
      walkthrough: [
        "[38, 27, 43, 3, 9, 82, 10] splits into [38, 27, 43] and [3, 9, 82, 10], and each part splits again until single items remain.",
        "Left half: [38, 27, 43] splits into [38] and [27, 43]. Merging [27] with [43] gives [27, 43]. Merging [38] with [27, 43] gives [27, 38, 43].",
        "Right half: [3, 9, 82, 10] splits into [3, 9] and [82, 10]. Merging [82] and [10] gives [10, 82]. Merging [3, 9] with [10, 82] gives [3, 9, 10, 82].",
        "Final merge of [27, 38, 43] and [3, 9, 10, 82]: take 3, 9, 10, then 27, 38, 43, then 82. Result: [3, 9, 10, 27, 38, 43, 82].",
      ],
      mistakes: [
        "Forgetting the base case (length 0 or 1). Then it splits forever.",
        "Forgetting to add the leftover items after one half runs out.",
        "Using < instead of <= in the comparison, which can change the order of equal items (it stops being \"stable\").",
      ],
      complexity: "Time: O(n log n) always: log n levels of splitting, and each level does O(n) work merging. Space: O(n) for the extra lists.",
      practice: [
        { title: "Merge two sorted lists", prompt: "Write only the merge step for two sorted lists.", hint: "Two pointers, one for each list. Take the smaller front item each time." },
        { title: "Sort words by length", prompt: "Use merge sort to sort words by their length.", hint: "Compare len(left[i]) with len(right[j])." },
        { title: "Count the splits", prompt: "How many times is merge_sort called for a list of 8 items?", hint: "Each call makes two calls until the size is 1. Draw the tree." },
      ],
      check: q("ms-check", "What is the base case of merge sort?", ["A list with 0 or 1 items", "A list with 2 items", "A sorted list of 10 items", "There is no base case"], 0, "A list of 0 or 1 items is already sorted, so no more splitting is needed."),
    }),
    deepLesson({
      id: "quick-sort",
      title: "Quick Sort",
      intro: "Quick sort picks a pivot item, puts smaller items on its left and bigger ones on its right, and then sorts each side the same way.",
      meaning: "Like merge sort, it is divide and conquer. After partitioning around the pivot, the pivot is already in its final place. Then you recursively sort the two sides.",
      why: "It is usually one of the fastest sorting methods in practice, and it sorts in place without needing much extra memory.",
      how: [
        "If the list has 0 or 1 items, it is sorted (base case).",
        "Choose a pivot (for example the last item, or the middle one).",
        "Partition: collect the items smaller than the pivot, equal to it, and bigger than it.",
        "Quick sort the smaller group and the bigger group, then join: smaller + equal + bigger.",
      ],
      examples: [
        py(src`
def quick_sort(items):
    if len(items) <= 1:
        return items
    pivot = items[len(items) // 2]
    smaller = [x for x in items if x < pivot]
    equal = [x for x in items if x == pivot]
    bigger = [x for x in items if x > pivot]
    return quick_sort(smaller) + equal + quick_sort(bigger)

print(quick_sort([10, 7, 8, 9, 1, 5]))
`, "[1, 5, 7, 8, 9, 10]"),
        js(src`
function quickSort(items) {
  if (items.length <= 1) {
    return items;
  }
  const pivot = items[Math.floor(items.length / 2)];
  const smaller = items.filter((x) => x < pivot);
  const equal = items.filter((x) => x === pivot);
  const bigger = items.filter((x) => x > pivot);
  return quickSort(smaller).concat(equal, quickSort(bigger));
}

console.log(quickSort([10, 7, 8, 9, 1, 5]).join(", "));
`, "1, 5, 7, 8, 9, 10"),
      ],
      walkthrough: [
        "List [10, 7, 8, 9, 1, 5]. The middle item (position 3) is 9, the pivot.",
        "Smaller than 9: [7, 8, 1, 5]. Equal: [9]. Bigger: [10].",
        "Sort [7, 8, 1, 5] the same way: pivot 1 (position 2) gives smaller [], equal [1], bigger [7, 8, 5]. Keep going until each group is tiny.",
        "Joining everything back gives [1, 5, 7, 8, 9, 10].",
      ],
      mistakes: [
        "Always choosing the first item as pivot on a sorted list. Then one side is always empty and it becomes O(n²). A middle or random pivot avoids this.",
        "Losing duplicate values because the code only keeps smaller and bigger. Keep an equal group.",
        "Forgetting the base case.",
      ],
      complexity: "Time: O(n log n) on average, O(n²) in the worst case (very unlucky pivots). Space: O(log n) for in-place versions; this beginner version makes new lists, so O(n).",
      practice: [
        { title: "Sort descending", prompt: "Make quick sort return the biggest first.", hint: "Swap the order you join the groups." },
        { title: "Kth smallest", prompt: "Find the kth smallest item without fully sorting.", hint: "After partitioning, only continue into the side that contains position k." },
        { title: "Sort strings", prompt: "Quick sort a list of words alphabetically.", hint: "The comparisons < == > work for strings too." },
      ],
      check: q("qs-check", "After partitioning around the pivot, where does the pivot end up?", ["In its final sorted place", "At the start of the list", "It is removed", "At a random place"], 0, "Everything smaller is on its left and everything bigger on its right, so the pivot is exactly where it belongs."),
    }),
    deepLesson({
      id: "recursion-basics",
      title: "Basic Recursion",
      intro: "Recursion is when a function solves a problem by calling itself on a smaller version of the same problem.",
      meaning: "Every recursive function needs two things: a base case, which is a tiny problem it can answer directly, and a recursive case, which calls itself with something smaller and moves towards the base case.",
      why: "Many problems are naturally self-similar: trees, folders, factorials, and divide and conquer algorithms like merge sort. Recursion makes them short and clear.",
      how: [
        "Write the base case first: the simplest input, and its answer.",
        "Write the recursive case: assume the function works for a smaller input, and use that result.",
        "Make sure each call gets closer to the base case.",
        "Calls pile up on the call stack, then answers return one by one.",
      ],
      examples: [
        py(src`
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print(factorial(5))
`, "120"),
        js(src`
function sumTo(n) {
  if (n === 0) {
    return 0;
  }
  return n + sumTo(n - 1);
}

console.log(sumTo(4));
`, "10"),
        py(src`
def power(base, exp):
    if exp == 0:
        return 1
    return base * power(base, exp - 1)

print(power(2, 5))
`, "32", "Python: power"),
        c(src`
#include <stdio.h>

int factorial(int n) {
    if (n <= 1) return 1;
    return n * factorial(n - 1);
}

int main(void) {
    printf("%d\n", factorial(5));
    return 0;
}
`, "120", "C"),
      ],
      walkthrough: [
        "factorial(5) = 5 * factorial(4). It cannot finish until factorial(4) is known.",
        "That asks for factorial(3), then factorial(2), then factorial(1). factorial(1) is the base case and returns 1.",
        "Now the stack unwinds: factorial(2) = 2 * 1 = 2, factorial(3) = 3 * 2 = 6, factorial(4) = 4 * 6 = 24, factorial(5) = 5 * 24 = 120.",
        "Open this in the Visual Lab to watch the call stack grow and then shrink.",
      ],
      mistakes: [
        "Missing base case: the function calls itself forever until the program crashes (stack overflow / RecursionError).",
        "A recursive call that does not get smaller, such as factorial(n) calling factorial(n).",
        "Doing extra work by recomputing the same values (like naive Fibonacci). You will learn to fix this with dynamic programming.",
      ],
      complexity: "factorial and sumTo: O(n) time and O(n) space, because n calls sit on the call stack at once.",
      practice: [
        { title: "Countdown", prompt: "Print n, n-1, ... 1 using recursion.", hint: "Base case: n == 0 stops. Otherwise print n and call with n - 1." },
        { title: "Sum of digits", prompt: "Add up the digits of a number, like 1234 → 10.", hint: "The last digit is n % 10. The rest is n // 10." },
        { title: "Reverse a string", prompt: "Reverse a word recursively.", hint: "reverse(s) = reverse(s[1:]) + s[0], and an empty string is the base case." },
      ],
      check: q("rc-check", "What happens if a recursive function has no base case?", ["It keeps calling itself until the program crashes", "It returns 0", "It runs once", "It becomes a loop that ends politely"], 0, "Without a base case nothing stops the calls, so the stack fills up and the program crashes."),
    }),
  ],
  quiz: [
    q("al1", "Which search works on an UNSORTED list?", ["Linear search", "Binary search", "Both", "Neither"], 0, "Binary search needs sorted data. Linear search works on any list."),
    q("al2", "Why is binary search so fast?", ["It throws away half of the remaining items each step", "It reads the list backwards", "It sorts first", "It uses recursion only"], 0, "Halving the range each time gives O(log n) steps."),
    q("al3", "Which of these sorts is O(n log n) in every case?", ["Merge sort", "Bubble sort", "Selection sort", "Insertion sort"], 0, "Merge sort always splits in half and merges in linear time."),
    q("al4", "What does quick sort do with its pivot?", ["Splits the items into smaller and bigger groups around it", "Deletes it", "Swaps it with the first item only", "Uses it to count"], 0, "Items smaller than the pivot go left and bigger go right, and the pivot lands in its final place."),
    q("al5", "Every recursive function needs:", ["A base case", "A loop", "A global variable", "Two parameters"], 0, "The base case is what stops the recursion."),
  ],
};
