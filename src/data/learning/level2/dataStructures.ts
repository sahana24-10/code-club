import { src } from "../../src";
import { cpp, deepLesson, js, py, q } from "../deepHelpers";
import type { LearningPath } from "../types";

export const dataStructuresPath: LearningPath = {
  id: "data-structures",
  level: 2,
  title: "Data Structures",
  description: "Stacks, queues, linked lists, trees and heaps: how to organise data so it is easy to use.",
  language: "python",
  badge: "▦",
  lessons: [
    deepLesson({
      id: "stacks",
      title: "Stacks",
      intro: "A stack is a pile where you can only add or remove at the top, like a stack of plates. The last item you put on is the first one you take off.",
      meaning: "This rule is called LIFO: Last In, First Out. The two main actions are push (add to the top) and pop (remove from the top). Peeking just looks at the top.",
      why: "Stacks power the undo button, the browser's back button, and checking whether brackets match. Even a function's call stack works this way.",
      how: [
        "Start with an empty list.",
        "To push, append the item to the end of the list.",
        "To pop, remove and return the last item.",
        "Before popping, check the stack is not empty.",
      ],
      examples: [
        py(src`
stack = []
stack.append("a")
stack.append("b")
stack.append("c")
print("Top is", stack[-1])
print("Popped", stack.pop())
print("Popped", stack.pop())
print("Left:", stack)
`, "Top is c\nPopped c\nPopped b\nLeft: ['a']"),
        js(src`
const stack = [];
stack.push("a");
stack.push("b");
stack.push("c");
console.log("Top is", stack[stack.length - 1]);
console.log("Popped", stack.pop());
console.log("Popped", stack.pop());
console.log("Left:", stack);
`, "Top is c\nPopped c\nPopped b\nLeft: [ 'a' ]"),
        py(src`
def balanced(text):
    stack = []
    pairs = {")": "(", "]": "[", "}": "{"}
    for ch in text:
        if ch in "([{":
            stack.append(ch)
        elif ch in ")]}":
            if len(stack) == 0 or stack.pop() != pairs[ch]:
                return False
    return len(stack) == 0

print(balanced("([]{})"))
print(balanced("([)]"))
`, "True\nFalse", "Python: matching brackets"),
        cpp(src`
#include <iostream>
#include <stack>
using namespace std;

int main() {
    stack<int> s;
    s.push(1);
    s.push(2);
    s.push(3);
    cout << "Top is " << s.top() << endl;
    s.pop();
    cout << "Size now " << s.size() << endl;
    return 0;
}
`, "Top is 3\nSize now 2", "C++: the built-in stack"),
      ],
      walkthrough: [
        "Push a, b, c: the stack holds [a, b, c], with c on top.",
        "Pop: c comes off first (last in, first out). The stack is [a, b].",
        "Pop again: b comes off. Only a is left.",
        "Bracket check for ([)]: push (, push [. Then we meet ) and pop [. They do not match, so the answer is False.",
      ],
      mistakes: [
        "Popping from an empty stack. In Python this raises an IndexError, so check len(stack) first.",
        "Mixing up the ends: a stack should always add and remove at the SAME end.",
        "Using pop(0) in Python for a stack. That removes from the front and is a queue.",
      ],
      complexity: "push, pop and peek are all O(1) time. Space is O(n) for n stored items.",
      practice: [
        { title: "Reverse a word", prompt: "Reverse a string using a stack.", hint: "Push each letter, then pop them all into a new string." },
        { title: "Undo history", prompt: "Simulate typing words and then pressing undo.", hint: "Push each word. Undo means pop the last one." },
        { title: "Evaluate 3 4 + 2 *", prompt: "Evaluate this postfix expression.", hint: "Push numbers. On an operator, pop two numbers, calculate, and push the result." },
      ],
      check: q("st-check", "You push 1, then 2, then 3 onto a stack. What does pop() return?", ["3", "1", "2", "Nothing"], 0, "A stack is last in, first out. The last item pushed (3) is removed first."),
    }),
    deepLesson({
      id: "queues",
      title: "Queues",
      intro: "A queue is a line of people waiting. New people join at the back, and the person at the front is served first.",
      meaning: "This rule is called FIFO: First In, First Out. Adding to the back is enqueue and removing from the front is dequeue.",
      why: "Queues model anything fair and in order: print jobs, customers, messages, and the breadth-first search you will meet in graphs.",
      how: [
        "Start with an empty list.",
        "To enqueue, append the item to the back.",
        "To dequeue, remove the item at the front (index 0).",
        "Check the queue is not empty before dequeuing.",
      ],
      examples: [
        py(src`
queue = []
queue.append("Ava")
queue.append("Ben")
queue.append("Cy")
print("Serving", queue.pop(0))
print("Serving", queue.pop(0))
print("Waiting:", queue)
`, "Serving Ava\nServing Ben\nWaiting: ['Cy']"),
        js(src`
const queue = [];
queue.push("Ava");
queue.push("Ben");
queue.push("Cy");
console.log("Serving", queue.shift());
console.log("Serving", queue.shift());
console.log("Waiting:", queue);
`, "Serving Ava\nServing Ben\nWaiting: [ 'Cy' ]"),
        cpp(src`
#include <iostream>
#include <queue>
using namespace std;

int main() {
    queue<string> q;
    q.push("Ava");
    q.push("Ben");
    q.push("Cy");
    cout << "Serving " << q.front() << endl;
    q.pop();
    cout << "Size now " << q.size() << endl;
    return 0;
}
`, "Serving Ava\nSize now 2", "C++: the built-in queue"),
      ],
      walkthrough: [
        "Ava, Ben and Cy join the line in that order: [Ava, Ben, Cy].",
        "Dequeue: Ava is at the front, so Ava is served first.",
        "Dequeue again: Ben is served. Cy is still waiting.",
        "Compare with a stack: a stack would have served Cy first.",
      ],
      mistakes: [
        "Removing from the wrong end and accidentally building a stack.",
        "Using a plain list for big queues. pop(0) moves every other item, so it is O(n). Real programs use collections.deque (Python) or a built-in queue.",
        "Forgetting to check for an empty queue before dequeuing.",
      ],
      complexity: "With a proper queue (deque), enqueue and dequeue are O(1). With a plain Python list, dequeue by pop(0) is O(n). Space is O(n).",
      practice: [
        { title: "Print queue", prompt: "Add three jobs to a queue and print them in the order they were added.", hint: "Enqueue all three, then dequeue until the queue is empty." },
        { title: "Hot potato", prompt: "Children stand in a circle and every 3rd child leaves. Who is left?", hint: "Dequeue 2 children and enqueue them again at the back. Dequeue the 3rd and remove them." },
        { title: "Stack with two queues", prompt: "Build a stack using only queue operations.", hint: "After each push, rotate the queue so the new item comes to the front." },
      ],
      check: q("qu-check", "Ava, Ben and Cy join a queue in that order. Who is served first?", ["Ava", "Cy", "Ben", "Whoever is tallest"], 0, "A queue is first in, first out. Ava joined first so Ava is served first."),
    }),
    deepLesson({
      id: "linked-lists",
      title: "Linked Lists",
      intro: "A linked list is a chain of small boxes called nodes. Each node holds a value and a link to the next node.",
      meaning: "Unlike a list in memory where items sit side by side, nodes can be anywhere. The head is the first node, and the last node's next is None (or null).",
      why: "Adding or removing a node at the front is instant, and the list can grow without moving other items. It is also the foundation of many other structures.",
      how: [
        "Create a node: a value plus a next link (None to start).",
        "The head variable points at the first node.",
        "To walk the list: start at head, then keep moving to node.next until you reach None.",
        "To add to the front: make a new node whose next is the old head, then make it the new head.",
      ],
      examples: [
        py(src`
c = {"value": 30, "next": None}
b = {"value": 20, "next": c}
a = {"value": 10, "next": b}
head = a

node = head
while node is not None:
    print(node["value"])
    node = node["next"]
`, "10\n20\n30"),
        js(src`
const c = { value: 30, next: null };
const b = { value: 20, next: c };
const a = { value: 10, next: b };
let head = a;

let node = head;
while (node !== null) {
  console.log(node.value);
  node = node.next;
}
`, "10\n20\n30"),
        py(src`
head = {"value": 20, "next": {"value": 30, "next": None}}
new_node = {"value": 10, "next": head}
head = new_node

count = 0
node = head
while node is not None:
    count += 1
    node = node["next"]
print("Length:", count, "First:", head["value"])
`, "Length: 3 First: 10", "Python: add to the front"),
      ],
      walkthrough: [
        "head points at node 10. Print 10, then move to its next (node 20).",
        "Print 20, then move to node 30.",
        "Print 30, then move to its next, which is None. The loop stops.",
        "To add 10 in front of 20 → 30: the new node's next is the old head, and then head becomes the new node. No items had to move.",
      ],
      mistakes: [
        "Losing the head. If you move head itself while walking, you cannot get back to the start. Use a separate variable like node.",
        "Reading node.next when node is None. Always check for None before using a node.",
        "Linking nodes in the wrong order when inserting. Connect the new node to the rest first, and only then change the old link.",
      ],
      complexity: "Add at the front: O(1). Find or read the nth item: O(n), because you must walk. Space: O(n), one node per item.",
      practice: [
        { title: "Sum of a list", prompt: "Walk a linked list and add up all the values.", hint: "Keep a total and add node.value as you walk." },
        { title: "Reverse a linked list", prompt: "Reverse the links so the list runs backwards.", hint: "Keep previous, current and next. Point current's next at previous, then step forward." },
        { title: "Find a value", prompt: "Return True if a value is in the list.", hint: "Walk until you find it or reach None." },
      ],
      check: q("ll-check", "How do you know you have reached the end of a linked list?", ["The current node's next is None", "The value is 0", "The list is sorted", "You have counted to 10"], 0, "The last node has no following node, so its next link is None (null)."),
    }),
    deepLesson({
      id: "trees",
      title: "Trees",
      intro: "A tree is a branching structure, like a family tree. It starts at one node called the root, and each node can have children below it.",
      meaning: "A node with no children is a leaf. In a binary tree every node has at most two children: left and right. The height is the number of levels.",
      why: "Trees model anything with levels: folders on a computer, menus, the structure of a web page, and quick-lookup structures like the binary search tree.",
      how: [
        "Make each node hold a value, a left child and a right child (None when missing).",
        "Start at the root.",
        "To visit every node, use recursion: handle the node, then visit the left child, then the right child.",
        "Stop a branch when you reach None.",
      ],
      examples: [
        py(src`
leaf1 = {"value": 4, "left": None, "right": None}
leaf2 = {"value": 5, "left": None, "right": None}
left = {"value": 2, "left": leaf1, "right": leaf2}
right = {"value": 3, "left": None, "right": None}
root = {"value": 1, "left": left, "right": right}

def height(node):
    if node is None:
        return 0
    return 1 + max(height(node["left"]), height(node["right"]))

def count(node):
    if node is None:
        return 0
    return 1 + count(node["left"]) + count(node["right"])

print("Height:", height(root))
print("Nodes:", count(root))
`, "Height: 3\nNodes: 5"),
        js(src`
const leaf1 = { value: 4, left: null, right: null };
const leaf2 = { value: 5, left: null, right: null };
const left = { value: 2, left: leaf1, right: leaf2 };
const right = { value: 3, left: null, right: null };
const root = { value: 1, left: left, right: right };

function height(node) {
  if (node === null) {
    return 0;
  }
  return 1 + Math.max(height(node.left), height(node.right));
}

function count(node) {
  if (node === null) {
    return 0;
  }
  return 1 + count(node.left) + count(node.right);
}

console.log("Height:", height(root));
console.log("Nodes:", count(root));
`, "Height: 3\nNodes: 5"),
        py(src`
def preorder(node, out):
    if node is None:
        return
    out.append(node["value"])
    preorder(node["left"], out)
    preorder(node["right"], out)

tree = {"value": 1, "left": {"value": 2, "left": None, "right": None}, "right": {"value": 3, "left": None, "right": None}}
result = []
preorder(tree, result)
print(result)
`, "[1, 2, 3]", "Python: visit every node"),
      ],
      walkthrough: [
        "The tree: 1 is the root with children 2 and 3. Node 2 has children 4 and 5.",
        "height(root) = 1 + the taller of its two sides. The left side (2 → 4) has height 2, the right side (3) has height 1. So height = 1 + 2 = 3.",
        "count(root) adds one for each node: 1, 2, 4, 5 and 3. That is 5 nodes.",
        "Both functions stop when they reach None, which is the base case of the recursion.",
      ],
      mistakes: [
        "Forgetting the base case for None. Then the recursion tries to read a child of nothing and crashes.",
        "Confusing the height of a tree (levels) with the number of nodes.",
        "Thinking a tree has cycles. A tree never loops back, and each node has exactly one parent (except the root).",
      ],
      complexity: "Visiting every node is O(n). The recursion uses space equal to the height of the tree: O(h).",
      practice: [
        { title: "Sum of all nodes", prompt: "Add up all the values in a tree.", hint: "sum(node) = node.value + sum(left) + sum(right), and 0 for None." },
        { title: "Count the leaves", prompt: "Count the nodes that have no children.", hint: "If both left and right are None, return 1." },
        { title: "Largest value", prompt: "Find the biggest value in a tree.", hint: "Compare the node's value with the biggest on each side." },
      ],
      check: q("tr-check", "What is a node with no children called?", ["A leaf", "A root", "A head", "A parent"], 0, "Nodes at the bottom of the tree, with no children, are called leaves."),
    }),
    deepLesson({
      id: "binary-search-trees",
      title: "Binary Search Trees",
      intro: "A binary search tree (BST) is a binary tree kept in order. Everything on the left of a node is smaller and everything on the right is bigger.",
      meaning: "That one rule applies at every node. It works like the game \"higher or lower\": each comparison lets you ignore a whole half of the tree.",
      why: "Searching a sorted structure is quick. In a reasonably balanced BST, finding, adding or checking a value takes about log n steps instead of n.",
      how: [
        "To search, start at the root and compare your value with the node's value.",
        "If equal, you found it. If smaller, go left. If bigger, go right.",
        "If you reach None, the value is not in the tree.",
        "To insert, search for the place where the value would be, and attach a new node there.",
      ],
      examples: [
        py(src`
def insert(node, value):
    if node is None:
        return {"value": value, "left": None, "right": None}
    if value < node["value"]:
        node["left"] = insert(node["left"], value)
    else:
        node["right"] = insert(node["right"], value)
    return node

def contains(node, value):
    if node is None:
        return False
    if value == node["value"]:
        return True
    if value < node["value"]:
        return contains(node["left"], value)
    return contains(node["right"], value)

root = None
for v in [8, 3, 10, 1, 6]:
    root = insert(root, v)
print(contains(root, 6))
print(contains(root, 7))
`, "True\nFalse"),
        js(src`
function insert(node, value) {
  if (node === null) {
    return { value: value, left: null, right: null };
  }
  if (value < node.value) {
    node.left = insert(node.left, value);
  } else {
    node.right = insert(node.right, value);
  }
  return node;
}

function contains(node, value) {
  if (node === null) {
    return false;
  }
  if (value === node.value) {
    return true;
  }
  if (value < node.value) {
    return contains(node.left, value);
  }
  return contains(node.right, value);
}

let root = null;
for (const v of [8, 3, 10, 1, 6]) {
  root = insert(root, v);
}
console.log(contains(root, 6));
console.log(contains(root, 7));
`, "true\nfalse"),
        py(src`
def in_order(node, out):
    if node is None:
        return
    in_order(node["left"], out)
    out.append(node["value"])
    in_order(node["right"], out)

def insert(node, value):
    if node is None:
        return {"value": value, "left": None, "right": None}
    if value < node["value"]:
        node["left"] = insert(node["left"], value)
    else:
        node["right"] = insert(node["right"], value)
    return node

root = None
for v in [8, 3, 10, 1, 6, 14]:
    root = insert(root, v)
result = []
in_order(root, result)
print(result)
`, "[1, 3, 6, 8, 10, 14]", "Python: in-order gives sorted data"),
      ],
      walkthrough: [
        "Insert 8, 3, 10, 1, 6 in that order. 8 is the root. 3 < 8 goes left. 10 > 8 goes right. 1 < 8 then 1 < 3, so it goes left of 3. 6 < 8 then 6 > 3, so it goes right of 3.",
        "Search for 6: start at 8, 6 < 8 so go left to 3. 6 > 3 so go right. Found 6.",
        "Search for 7: 8 → left to 3 → right to 6 → 7 > 6, go right, which is None. Not found.",
        "Reading the tree left, node, right (in-order) always gives the values in sorted order.",
      ],
      mistakes: [
        "Only comparing a node with its direct parent. The rule must hold for the whole left and right sides.",
        "Inserting items in already sorted order. The tree becomes a long chain and loses its speed.",
        "Forgetting how to treat duplicates. Decide a rule (here, equal values go right) and stay consistent.",
      ],
      complexity: "Search, insert: O(log n) for a balanced tree, but O(n) in the worst case (a chain). Space: O(n).",
      practice: [
        { title: "Smallest value", prompt: "Find the smallest value in a BST.", hint: "Keep going left until there is no left child." },
        { title: "Is it a valid BST?", prompt: "Check if a tree obeys the BST rule.", hint: "Pass down a minimum and a maximum that each value must stay between." },
        { title: "Count values in a range", prompt: "Count how many values are between a and b.", hint: "Skip whole sides of the tree when they are out of range." },
      ],
      check: q("bst-check", "In a BST, where does a value smaller than the current node go?", ["To the left", "To the right", "Above the node", "Anywhere"], 0, "Smaller values always go in the left side of a node, bigger ones to the right."),
    }),
    deepLesson({
      id: "heaps",
      title: "Heaps and Priority Queues",
      intro: "A heap is a special tree that always keeps the smallest item (in a min-heap) at the top. A priority queue uses it to give out the most important item first.",
      meaning: "In a min-heap, every parent is smaller than or equal to its children. A heap is stored in a plain list: the children of position i are at 2i + 1 and 2i + 2, and the parent of i is at (i - 1) // 2.",
      why: "Need the smallest (or largest) item over and over, while items keep arriving? A heap gives it in O(1) and updates in O(log n). It is used for scheduling, the top k items and shortest-path search.",
      how: [
        "To push: add the item at the end of the list, then \"bubble it up\": while it is smaller than its parent, swap them.",
        "To read the minimum: look at position 0.",
        "To pop: take position 0, move the last item to position 0, then \"sink it down\": swap it with its smaller child until the rule holds.",
        "Python has this built in as heapq, and the same idea is used in a C++ priority_queue.",
      ],
      examples: [
        py(src`
def push(heap, value):
    heap.append(value)
    i = len(heap) - 1
    while i > 0:
        parent = (i - 1) // 2
        if heap[parent] <= heap[i]:
            break
        heap[parent], heap[i] = heap[i], heap[parent]
        i = parent

heap = []
for v in [5, 3, 8, 1, 4]:
    push(heap, v)
    print(heap)
print("Smallest:", heap[0])
`, "[5]\n[3, 5]\n[3, 5, 8]\n[1, 3, 8, 5]\n[1, 3, 8, 5, 4]\nSmallest: 1"),
        js(src`
function push(heap, value) {
  heap.push(value);
  let i = heap.length - 1;
  while (i > 0) {
    const parent = Math.floor((i - 1) / 2);
    if (heap[parent] <= heap[i]) {
      break;
    }
    const temp = heap[parent];
    heap[parent] = heap[i];
    heap[i] = temp;
    i = parent;
  }
}

const heap = [];
for (const v of [5, 3, 8, 1, 4]) {
  push(heap, v);
  console.log(heap.join(", "));
}
console.log("Smallest:", heap[0]);
`, "5\n3, 5\n3, 5, 8\n1, 3, 8, 5\n1, 3, 8, 5, 4\nSmallest: 1"),
        py(src`
import heapq

tasks = []
heapq.heappush(tasks, (2, "write report"))
heapq.heappush(tasks, (1, "fix bug"))
heapq.heappush(tasks, (3, "relax"))
while tasks:
    priority, name = heapq.heappop(tasks)
    print(priority, name)
`, "1 fix bug\n2 write report\n3 relax", "Python: priority queue with heapq", false),
      ],
      walkthrough: [
        "Push 5: [5]. Push 3: it goes at the end, and is smaller than its parent 5, so they swap: [3, 5].",
        "Push 8: [3, 5, 8]. Its parent is 3, which is smaller, so it stays.",
        "Push 1: placed at position 3, its parent is 5 (position 1), swap: [3, 1, 8, 5]. Parent is now 3 (position 0), swap again: [1, 3, 8, 5].",
        "Push 4: [1, 3, 8, 5, 4]. Its parent is 3, which is smaller, so it stays. The smallest item, 1, is at position 0.",
      ],
      mistakes: [
        "Thinking the whole list is sorted. A heap only guarantees that the smallest item is first.",
        "Mixing up min-heap and max-heap. Python's heapq is a min-heap. For a max-heap, store negative numbers.",
        "Wrong index maths. Children are 2i + 1 and 2i + 2, and the parent is (i - 1) // 2.",
      ],
      complexity: "Read the top: O(1). Push and pop: O(log n). Building a heap from n items: O(n). Space: O(n).",
      practice: [
        { title: "Top 3 biggest", prompt: "Find the three biggest numbers in a long list.", hint: "Keep a min-heap of size 3. Push each number, and pop when it grows past 3." },
        { title: "Sort with a heap", prompt: "Sort a list by pushing everything and popping everything.", hint: "Pop returns the smallest each time, so the pops come out sorted." },
        { title: "Task scheduler", prompt: "Always run the task with the lowest priority number first.", hint: "Push (priority, name) pairs and pop the smallest." },
      ],
      check: q("hp-check", "In a min-heap, which item is always at position 0?", ["The smallest", "The biggest", "The newest", "The oldest"], 0, "A min-heap keeps the smallest item at the top, ready to be read in O(1)."),
    }),
  ],
  quiz: [
    q("ds1", "Which structure removes the item that was added LAST?", ["Stack", "Queue", "Linked list", "Heap"], 0, "A stack is last in, first out."),
    q("ds2", "Which structure is first in, first out?", ["Queue", "Stack", "Tree", "Heap"], 0, "In a queue, the item that joined first is served first."),
    q("ds3", "How do you move to the next node in a linked list?", ["node = node.next", "node = node + 1", "node = head", "node = node.prev"], 0, "Each node stores a link to the next one. Following it takes you along the chain."),
    q("ds4", "In a binary search tree, to find a value bigger than the current node you go:", ["Right", "Left", "Up", "To the root"], 0, "Bigger values are stored on the right-hand side of a node."),
    q("ds5", "What does a min-heap keep at position 0?", ["The smallest item", "The largest item", "The most recent item", "The average"], 0, "A min-heap always keeps the smallest item at the top."),
  ],
};
