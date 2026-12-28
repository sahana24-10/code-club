import { src } from "../../src";
import { c, cpp, deepLesson, js, py, q } from "../deepHelpers";
import type { LearningPath } from "../types";

export const graphsPath: LearningPath = {
  id: "graphs",
  level: 3,
  title: "Graphs",
  description: "Networks of connected things: maps, friends, web pages. Learn to store them and explore them.",
  language: "python",
  badge: "◎",
  lessons: [
    deepLesson({
      id: "graph-basics",
      title: "Graphs and How to Store Them",
      intro: "A graph is a set of dots (nodes or vertices) joined by lines (edges). It can describe road maps, friendships, flights, or links between web pages.",
      meaning: "Edges can be undirected (a two-way road) or directed (a one-way street), and weighted (a road with a distance). Two common ways to store a graph are an adjacency list and an adjacency matrix.",
      why: "Once you can store a graph, you can ask real questions: Can I get from A to B? What is the shortest route? Are these two people connected?",
      how: [
        "Give every node a name or number.",
        "Adjacency list: a dictionary (or list of lists) where each node maps to the list of its neighbours.",
        "For an undirected graph, add each edge in both directions.",
        "The degree of a node is the number of neighbours it has.",
      ],
      examples: [
        py(src`
graph = {}

def add_edge(a, b):
    if a not in graph:
        graph[a] = []
    if b not in graph:
        graph[b] = []
    graph[a].append(b)
    graph[b].append(a)

add_edge("A", "B")
add_edge("A", "C")
add_edge("B", "D")
add_edge("C", "D")
add_edge("D", "E")

for node in graph:
    print(node, "->", graph[node], "degree", len(graph[node]))
`, "A -> ['B', 'C'] degree 2\nB -> ['A', 'D'] degree 2\nC -> ['A', 'D'] degree 2\nD -> ['B', 'C', 'E'] degree 3\nE -> ['D'] degree 1"),
        js(src`
const graph = {};

function addEdge(a, b) {
  if (!(a in graph)) graph[a] = [];
  if (!(b in graph)) graph[b] = [];
  graph[a].push(b);
  graph[b].push(a);
}

addEdge("A", "B");
addEdge("A", "C");
addEdge("B", "D");
addEdge("C", "D");
addEdge("D", "E");

for (const node in graph) {
  console.log(node, "->", graph[node].join(","), "degree", graph[node].length);
}
`, "A -> B,C degree 2\nB -> A,D degree 2\nC -> A,D degree 2\nD -> B,C,E degree 3\nE -> D degree 1"),
        py(src`
nodes = ["A", "B", "C", "D"]
matrix = [
    [0, 1, 1, 0],
    [1, 0, 0, 1],
    [1, 0, 0, 1],
    [0, 1, 1, 0],
]
print("Is B connected to D?", matrix[1][3] == 1)
print("Neighbours of A:", [nodes[j] for j in range(4) if matrix[0][j] == 1])
`, "Is B connected to D? True\nNeighbours of A: ['B', 'C']", "Python: adjacency matrix"),
      ],
      walkthrough: [
        "Edges: A-B, A-C, B-D, C-D, D-E. Because the graph is undirected, add_edge records both A→B and B→A.",
        "A has neighbours B and C (degree 2). D has neighbours B, C and E (degree 3). E has only D (degree 1).",
        "In the matrix, row i and column j hold 1 when node i and node j are connected. Row A = [0, 1, 1, 0] means A is joined to B and C.",
        "The list uses space for the edges that exist. The matrix always uses n × n cells.",
      ],
      mistakes: [
        "Adding an undirected edge in only one direction.",
        "Reading graph[node] for a node that was never added (KeyError). Make sure every node gets an entry, even if it has no neighbours.",
        "Using a matrix for a huge graph with few edges. It wastes a lot of memory.",
      ],
      complexity: "Adjacency list: O(V + E) space. Adjacency matrix: O(V²) space but O(1) to check if two nodes are connected.",
      practice: [
        { title: "Most popular node", prompt: "Find the node with the highest degree.", hint: "Compare len(graph[node]) for every node." },
        { title: "Directed graph", prompt: "Store a one-way graph where A → B but not B → A.", hint: "Only add the edge in one direction." },
        { title: "Count edges", prompt: "Count the edges in an undirected adjacency list.", hint: "Add all degrees and divide by 2." },
      ],
      check: q("gb-check", "In an undirected graph with edge A-B, what must an adjacency list contain?", ["B in A's list and A in B's list", "Only B in A's list", "Only A in B's list", "Neither"], 0, "An undirected edge works both ways, so each node appears in the other's neighbour list."),
    }),
    deepLesson({
      id: "bfs",
      title: "Breadth-First Search (BFS)",
      intro: "BFS explores a graph level by level: first the start node, then all its neighbours, then their neighbours, like ripples spreading in a pond.",
      meaning: "It uses a queue. You take a node from the front, visit it, and add its unvisited neighbours to the back. Because nodes closer to the start are always processed first, BFS finds the shortest path in an unweighted graph.",
      why: "Use it to find the fewest steps between two places, spread through a map, or find everyone within 2 connections of you.",
      how: [
        "Put the start node in a queue and mark it as visited.",
        "Take the first node out of the queue and handle it.",
        "For each neighbour not yet visited: mark it visited, record its distance, and add it to the queue.",
        "Repeat until the queue is empty.",
      ],
      examples: [
        py(src`
graph = {
    "A": ["B", "C"],
    "B": ["A", "D"],
    "C": ["A", "D"],
    "D": ["B", "C", "E"],
    "E": ["D"],
}

def bfs(start):
    visited = [start]
    queue = [start]
    distance = {start: 0}
    while len(queue) > 0:
        node = queue.pop(0)
        for neighbour in graph[node]:
            if neighbour not in visited:
                visited.append(neighbour)
                distance[neighbour] = distance[node] + 1
                queue.append(neighbour)
    return visited, distance

order, dist = bfs("A")
print(order)
print(dist)
`, "['A', 'B', 'C', 'D', 'E']\n{'A': 0, 'B': 1, 'C': 1, 'D': 2, 'E': 3}"),
        js(src`
const graph = {
  A: ["B", "C"],
  B: ["A", "D"],
  C: ["A", "D"],
  D: ["B", "C", "E"],
  E: ["D"],
};

function bfs(start) {
  const visited = [start];
  const queue = [start];
  const distance = { [start]: 0 };
  while (queue.length > 0) {
    const node = queue.shift();
    for (const neighbour of graph[node]) {
      if (!visited.includes(neighbour)) {
        visited.push(neighbour);
        distance[neighbour] = distance[node] + 1;
        queue.push(neighbour);
      }
    }
  }
  return [visited, distance];
}

const [order, dist] = bfs("A");
console.log(order.join(" "));
console.log(JSON.stringify(dist));
`, "A B C D E\n{\"A\":0,\"B\":1,\"C\":1,\"D\":2,\"E\":3}", "JavaScript"),
        cpp(src`
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
    vector<vector<int>> g = {{1, 2}, {0, 3}, {0, 3}, {1, 2, 4}, {3}};
    vector<int> dist(5, -1);
    queue<int> q;
    dist[0] = 0;
    q.push(0);
    while (!q.empty()) {
        int node = q.front();
        q.pop();
        for (int next : g[node]) {
            if (dist[next] == -1) {
                dist[next] = dist[node] + 1;
                q.push(next);
            }
        }
    }
    for (int i = 0; i < 5; i++) cout << i << ":" << dist[i] << " ";
    cout << endl;
    return 0;
}
`, "0:0 1:1 2:1 3:2 4:3", "C++"),
      ],
      walkthrough: [
        "Start at A (distance 0). Queue: [A].",
        "Take A. Its neighbours B and C are new, so they get distance 1. Queue: [B, C].",
        "Take B. Neighbour D is new: distance 2. Take C. D is already visited. Queue: [D].",
        "Take D. Neighbour E is new: distance 3. The queue then empties. Order visited: A, B, C, D, E.",
      ],
      mistakes: [
        "Not marking a node as visited when it is ADDED to the queue. It then gets added many times.",
        "Using a stack instead of a queue. That makes depth-first search.",
        "Using pop(0) on a long Python list (slow). Use collections.deque for big graphs.",
      ],
      complexity: "Time: O(V + E), each node and edge is handled once. Space: O(V) for the queue and visited set.",
      practice: [
        { title: "Shortest path length", prompt: "How many steps from A to E?", hint: "Return distance[E] after running BFS from A." },
        { title: "Within 2 steps", prompt: "List the nodes that are at most 2 steps from A.", hint: "Filter the distance dictionary." },
        { title: "Grid maze", prompt: "Find the shortest path through a grid of walls and open squares.", hint: "Treat each open square as a node and its four neighbours as edges." },
      ],
      check: q("bf-check", "Which data structure does BFS use to decide which node to visit next?", ["A queue", "A stack", "A heap", "A tree"], 0, "A queue serves the oldest waiting node first, which gives the level-by-level order."),
    }),
    deepLesson({
      id: "dfs",
      title: "Depth-First Search (DFS)",
      intro: "DFS explores as far as possible down one path before backing up and trying another, like exploring a maze by always following one corridor to its end.",
      meaning: "It uses recursion (or a stack). Visit a node, then immediately dive into its first unvisited neighbour, and only come back when there is nowhere left to go.",
      why: "DFS finds out whether two nodes are connected, counts separate groups (connected components), detects cycles and solves mazes and puzzles.",
      how: [
        "Mark the current node as visited.",
        "For each neighbour that is not visited, call DFS on it.",
        "When all neighbours are done, return (back up).",
        "To count components: start a new DFS from every node not yet visited.",
      ],
      examples: [
        py(src`
graph = {
    "A": ["B", "C"],
    "B": ["A", "D"],
    "C": ["A"],
    "D": ["B"],
    "X": ["Y"],
    "Y": ["X"],
}

visited = []

def dfs(node):
    visited.append(node)
    for neighbour in graph[node]:
        if neighbour not in visited:
            dfs(neighbour)

dfs("A")
print("From A:", visited)

groups = 0
visited = []
for node in graph:
    if node not in visited:
        groups += 1
        dfs(node)
print("Groups:", groups)
`, "From A: ['A', 'B', 'D', 'C']\nGroups: 2"),
        js(src`
const graph = {
  A: ["B", "C"],
  B: ["A", "D"],
  C: ["A"],
  D: ["B"],
  X: ["Y"],
  Y: ["X"],
};

let visited = [];

function dfs(node) {
  visited.push(node);
  for (const neighbour of graph[node]) {
    if (!visited.includes(neighbour)) {
      dfs(neighbour);
    }
  }
}

dfs("A");
console.log("From A:", visited.join(" "));

let groups = 0;
visited = [];
for (const node in graph) {
  if (!visited.includes(node)) {
    groups++;
    dfs(node);
  }
}
console.log("Groups:", groups);
`, "From A: A B D C\nGroups: 2"),
      ],
      walkthrough: [
        "dfs(A): visit A. Its first neighbour is B, so dive into B.",
        "dfs(B): visit B. Its neighbours are A (visited) and D. Dive into D.",
        "dfs(D): visit D. Its only neighbour B is visited, so return to B, then back to A.",
        "Back in A, the next neighbour C is unvisited: visit C. Order: A, B, D, C. X and Y are never reached, so they form a second group.",
      ],
      mistakes: [
        "Forgetting the visited check: on a graph with a cycle, DFS never ends.",
        "Expecting DFS to find the shortest path. It finds a path, not necessarily the shortest one (BFS does that).",
        "Recursion too deep on huge graphs. Use an explicit stack in that case.",
      ],
      complexity: "Time: O(V + E). Space: O(V) for the visited list and the recursion stack.",
      practice: [
        { title: "Is there a path?", prompt: "Check whether you can get from A to D.", hint: "Run DFS from A and see if D is visited." },
        { title: "Count islands", prompt: "Count the groups of connected 1s in a grid.", hint: "Start a DFS at every unvisited 1 and count the starts." },
        { title: "Detect a cycle", prompt: "Does an undirected graph contain a cycle?", hint: "Pass the parent along. A visited neighbour that is not the parent means a cycle." },
      ],
      check: q("df-check", "How does DFS differ from BFS?", ["DFS goes as deep as possible first; BFS goes level by level", "DFS uses a queue", "DFS only works on trees", "There is no difference"], 0, "DFS dives down one path before backing up. BFS explores all nodes at one distance before moving further."),
    }),
    deepLesson({
      id: "shortest-path",
      title: "Shortest Path (Dijkstra)",
      intro: "When edges have different weights (distances or costs), BFS is not enough. Dijkstra's algorithm finds the cheapest route from a start node to every other node.",
      meaning: "It keeps a table of the best known distance to each node. Each round it settles the closest unsettled node, then checks whether going through it gives a cheaper way to its neighbours. This update is called relaxing an edge.",
      why: "It powers route finding in maps and network routing. It works whenever all weights are zero or positive.",
      how: [
        "Set the distance to the start to 0 and to every other node to \"infinity\" (a huge number).",
        "Pick the unsettled node with the smallest distance and mark it settled.",
        "For each neighbour: if distance[node] + weight is smaller than the neighbour's distance, update it.",
        "Repeat until every node is settled. (Real programs use a heap to pick the smallest quickly.)",
      ],
      examples: [
        py(src`
graph = {
    "A": {"B": 4, "C": 1},
    "B": {"D": 1},
    "C": {"B": 2, "D": 5},
    "D": {},
}

dist = {"A": 0, "B": 1000, "C": 1000, "D": 1000}
done = []

while len(done) < len(dist):
    best = None
    for node in dist:
        if node not in done and (best is None or dist[node] < dist[best]):
            best = node
    done.append(best)
    for neighbour in graph[best]:
        new_cost = dist[best] + graph[best][neighbour]
        if new_cost < dist[neighbour]:
            dist[neighbour] = new_cost

print(dist)
`, "{'A': 0, 'B': 3, 'C': 1, 'D': 4}"),
        js(src`
const graph = {
  A: { B: 4, C: 1 },
  B: { D: 1 },
  C: { B: 2, D: 5 },
  D: {},
};

const dist = { A: 0, B: 1000, C: 1000, D: 1000 };
const done = [];

while (done.length < Object.keys(dist).length) {
  let best = null;
  for (const node in dist) {
    if (!done.includes(node) && (best === null || dist[node] < dist[best])) {
      best = node;
    }
  }
  done.push(best);
  for (const neighbour in graph[best]) {
    const newCost = dist[best] + graph[best][neighbour];
    if (newCost < dist[neighbour]) {
      dist[neighbour] = newCost;
    }
  }
}

console.log(JSON.stringify(dist));
`, "{\"A\":0,\"B\":3,\"C\":1,\"D\":4}"),
      ],
      walkthrough: [
        "Start: A = 0, everything else = 1000 (infinity). Settle A (0). Relax: B becomes 4, C becomes 1.",
        "Settle C (1, the smallest). Relax: B via C = 1 + 2 = 3, which is better than 4, so B = 3. D via C = 1 + 5 = 6.",
        "Settle B (3). Relax: D via B = 3 + 1 = 4, better than 6, so D = 4.",
        "Settle D (4). Final cheapest costs from A: A 0, B 3, C 1, D 4. The best route to B is A → C → B, not the direct edge.",
      ],
      mistakes: [
        "Using Dijkstra with negative edge weights. It can give wrong answers. Use Bellman-Ford instead.",
        "Forgetting to skip nodes that are already settled.",
        "Setting \"infinity\" too small, so a real distance is bigger than it.",
      ],
      complexity: "This simple version: O(V²). With a heap (priority queue): O((V + E) log V). Space: O(V).",
      practice: [
        { title: "Print the route", prompt: "Show the actual path A → C → B → D, not just its length.", hint: "Store a parent for each node whenever you update its distance." },
        { title: "Unreachable node", prompt: "What does your code print for a node that cannot be reached?", hint: "It stays at the infinity value." },
        { title: "Use a heap", prompt: "Rewrite the selection step with a heap.", hint: "Push (distance, node) pairs and pop the smallest." },
      ],
      check: q("sp-check", "Why can Dijkstra's algorithm give wrong answers with negative weights?", ["A settled node might later get a cheaper route through a negative edge", "It cannot read negative numbers", "It only works with strings", "It runs too slowly"], 0, "Dijkstra assumes that once a node is settled its distance is final, which is only true when no edge makes a path cheaper later."),
    }),
    deepLesson({
      id: "union-find",
      title: "Disjoint Set Union (Union-Find)",
      intro: "Union-Find keeps track of groups. It can quickly merge two groups and quickly answer \"are these two items in the same group?\".",
      meaning: "Each item points to a parent. Items in the same group share the same root (the top parent). find follows parents up to the root. union joins two groups by pointing one root to the other.",
      why: "It is perfect for connectivity questions that change over time: friend groups, connecting computers, and building a network without loops.",
      how: [
        "Start with every item as its own parent: parent[i] = i.",
        "find(x): follow parent links until an item is its own parent. That is the root. (Path compression: point every item on the way straight at the root.)",
        "union(a, b): find both roots. If they differ, set one root's parent to the other.",
        "Two items are connected when find gives the same root.",
      ],
      examples: [
        py(src`
parent = [0, 1, 2, 3, 4, 5]

def find(x):
    if parent[x] != x:
        parent[x] = find(parent[x])
    return parent[x]

def union(a, b):
    root_a = find(a)
    root_b = find(b)
    if root_a != root_b:
        parent[root_a] = root_b

union(0, 1)
union(1, 2)
union(3, 4)
print(find(0) == find(2))
print(find(0) == find(4))
groups = len(set([find(i) for i in range(6)]))
print("Groups:", groups)
`, "True\nFalse\nGroups: 3", "Python", false),
        js(src`
const parent = [0, 1, 2, 3, 4, 5];

function find(x) {
  if (parent[x] !== x) {
    parent[x] = find(parent[x]);
  }
  return parent[x];
}

function union(a, b) {
  const rootA = find(a);
  const rootB = find(b);
  if (rootA !== rootB) {
    parent[rootA] = rootB;
  }
}

union(0, 1);
union(1, 2);
union(3, 4);
console.log(find(0) === find(2));
console.log(find(0) === find(4));
const roots = new Set(parent.map((_, i) => find(i)));
console.log("Groups:", roots.size);
`, "true\nfalse\nGroups: 3", "JavaScript", false),
        c(src`
#include <stdio.h>

int parent[6] = {0, 1, 2, 3, 4, 5};

int find(int x) {
    if (parent[x] != x) parent[x] = find(parent[x]);
    return parent[x];
}

void unite(int a, int b) {
    int ra = find(a), rb = find(b);
    if (ra != rb) parent[ra] = rb;
}

int main(void) {
    unite(0, 1);
    unite(1, 2);
    unite(3, 4);
    printf("%d %d\n", find(0) == find(2), find(0) == find(4));
    return 0;
}
`, "1 0", "C"),
      ],
      walkthrough: [
        "Start with six separate groups: {0} {1} {2} {3} {4} {5}.",
        "union(0, 1): the roots 0 and 1 differ, so parent[0] = 1. Now {0, 1}. union(1, 2): root of 1 is 1, root of 2 is 2, so parent[1] = 2. Now {0, 1, 2}.",
        "union(3, 4) gives {3, 4}. 5 is alone. So the groups are {0, 1, 2}, {3, 4}, {5}.",
        "find(0) follows 0 → 1 → 2, root 2. find(2) is 2. Same root: connected. find(4) has root 4, a different group.",
      ],
      mistakes: [
        "Comparing items directly instead of their roots. Always compare find(a) with find(b).",
        "Skipping path compression. The trees can become long chains and find becomes slow.",
        "Forgetting to call find before changing a parent. Only roots should be re-pointed.",
      ],
      complexity: "With path compression (and union by size) each operation is almost O(1) (inverse Ackermann). Space: O(n).",
      practice: [
        { title: "Number of friend groups", prompt: "Given pairs of friends, count the groups.", hint: "Union each pair, then count the distinct roots." },
        { title: "Detect a cycle", prompt: "Does adding an edge join two nodes that are already connected?", hint: "If find(a) == find(b) before the union, the new edge creates a cycle." },
        { title: "Kruskal's idea", prompt: "Build a network connecting all nodes using the cheapest edges.", hint: "Sort edges by weight and add an edge only if it joins two different groups." },
      ],
      check: q("uf-check", "How do you check whether two items are in the same group?", ["Their find results (roots) are equal", "Their numbers are equal", "They are next to each other", "Their parents are 0"], 0, "Items are in the same group exactly when they share the same root."),
    }),
  ],
  quiz: [
    q("gr1", "In an adjacency list, what is stored for each node?", ["The list of its neighbours", "Its colour", "Its distance from every other node", "Its parent"], 0, "An adjacency list maps each node to the nodes it is directly connected to."),
    q("gr2", "Which algorithm finds the fewest edges between two nodes in an unweighted graph?", ["BFS", "DFS", "Bubble sort", "Binary search"], 0, "BFS spreads out level by level, so the first time it reaches a node is by a shortest path."),
    q("gr3", "What does DFS use (explicitly or through recursion)?", ["A stack", "A queue", "A heap", "A matrix"], 0, "Recursion uses the call stack. DFS can also be written with its own stack."),
    q("gr4", "What does Dijkstra's algorithm need to be correct?", ["No negative edge weights", "A sorted graph", "A tree", "Only two nodes"], 0, "It assumes settled distances are final, which is true when weights are not negative."),
    q("gr5", "What does union-find do well?", ["Quickly merge groups and test if two items are in the same group", "Sort numbers", "Find the largest number", "Print a list"], 0, "That is exactly its job: union and find."),
  ],
};

export const complexityBitsPath: LearningPath = {
  id: "complexity-bits",
  level: 3,
  title: "Complexity, Bits & Trees",
  description: "Measure how fast code grows, play with bits, and finish with advanced tree problems.",
  language: "python",
  badge: "O",
  lessons: [
    deepLesson({
      id: "big-o",
      title: "Time and Space Complexity (Big O)",
      intro: "Big O notation describes how the work of an algorithm grows as the input gets bigger. It lets you compare algorithms without a stopwatch.",
      meaning: "Time complexity counts how many steps an algorithm takes. Space complexity counts how much extra memory it needs. Big O keeps only the fastest-growing part and ignores constants: 3n + 5 is just O(n).",
      why: "A solution that is fine for 10 items can take years for 10 million. Knowing the Big O helps you choose the right method before you write the code.",
      how: [
        "Pick the input size, n (for example the length of a list).",
        "Count how the number of steps grows when n grows: a single loop is about n steps, a loop inside a loop is about n × n.",
        "Drop constants and smaller terms: n² + n becomes O(n²).",
        "Common classes from fastest to slowest: O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ).",
      ],
      examples: [
        py(src`
def constant(n):
    return 1

def linear(n):
    steps = 0
    for i in range(n):
        steps += 1
    return steps

def quadratic(n):
    steps = 0
    for i in range(n):
        for j in range(n):
            steps += 1
    return steps

def logarithmic(n):
    steps = 0
    while n > 1:
        n = n // 2
        steps += 1
    return steps

for n in [10, 100, 1000]:
    print(n, constant(n), logarithmic(n), linear(n), quadratic(n))
`, "10 1 3 10 100\n100 1 6 100 10000\n1000 1 9 1000 1000000", "Python: counting steps", false),
        js(src`
function logarithmic(n) {
  let steps = 0;
  while (n > 1) {
    n = Math.floor(n / 2);
    steps++;
  }
  return steps;
}

function quadratic(n) {
  let steps = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      steps++;
    }
  }
  return steps;
}

for (const n of [10, 100, 1000]) {
  console.log(n, logarithmic(n), n, quadratic(n));
}
`, "10 3 10 100\n100 6 100 10000\n1000 9 1000 1000000", "JavaScript: counting steps", false),
      ],
      walkthrough: [
        "constant takes one step whatever n is: O(1).",
        "logarithmic halves n each time. For n = 1000 it needs about 9 halvings: O(log n).",
        "linear does n steps and quadratic does n × n. For n = 1000 that is 1,000 versus 1,000,000 steps.",
        "Look at the table: when n is 10 times bigger, the linear steps are 10 times bigger but the quadratic steps are 100 times bigger.",
      ],
      mistakes: [
        "Thinking O(n) means exactly n steps. It describes how the growth looks, not exact counts.",
        "Forgetting about space: recursion and new lists use memory too.",
        "Counting only the loop you can see. Library calls like list.pop(0), `in` on a list, or sorting hide extra loops.",
      ],
      complexity: "Quick guide: single loop O(n). Nested loops O(n²). Halving each step O(log n). Sorting well O(n log n). Trying all subsets O(2ⁿ). Hash map lookup O(1) on average.",
      practice: [
        { title: "What is the Big O?", prompt: "What is the time complexity of a function that loops through a list once to find the maximum?", hint: "One loop over n items." },
        { title: "Two lists", prompt: "A loop over list a inside a loop over list b. What is the Big O?", hint: "If they have sizes n and m, it is O(n × m)." },
        { title: "Improve it", prompt: "Checking for duplicates with two loops is O(n²). How could a hash map make it O(n)?", hint: "Store items you have already seen." },
      ],
      check: q("bo-check", "Which grows faster as n gets large?", ["n²", "n", "log n", "1"], 0, "n² grows much faster than n, which grows faster than log n, and 1 does not grow at all."),
    }),
    deepLesson({
      id: "bit-manipulation",
      title: "Bit Manipulation",
      intro: "Computers store numbers as bits (0s and 1s). Bit manipulation means working with those bits directly using special operators.",
      meaning: "& (AND), | (OR), ^ (XOR) compare bits of two numbers. << shifts bits left (doubling) and >> shifts bits right (halving). n & 1 looks at the last bit, which tells you if n is odd.",
      why: "Bit tricks are very fast, save memory, and give neat solutions: checking odd or even, powers of two, counting set bits and finding the one number that has no pair.",
      how: [
        "Write the number in binary (5 is 101).",
        "AND (&) keeps a bit only where BOTH numbers have 1. OR (|) keeps it where EITHER has 1. XOR (^) keeps it where they DIFFER.",
        "x << k multiplies by 2ᵏ. x >> k divides by 2ᵏ (rounding down).",
        "Useful facts: x ^ x = 0, x ^ 0 = x, and x & (x - 1) removes the lowest 1 bit.",
      ],
      examples: [
        py(src`
n = 13
print(bin(n), n & 1, "odd" if n & 1 else "even")
print(5 & 3, 5 | 3, 5 ^ 3)
print(3 << 2, 20 >> 2)

def is_power_of_two(x):
    return x > 0 and (x & (x - 1)) == 0

print(is_power_of_two(16), is_power_of_two(18))

def count_bits(x):
    count = 0
    while x > 0:
        x = x & (x - 1)
        count += 1
    return count

print(count_bits(13))
`, "0b1101 1 odd\n1 7 6\n12 5\nTrue False\n3", "Python", false),
        js(src`
const n = 13;
console.log(n.toString(2), n & 1, n & 1 ? "odd" : "even");
console.log(5 & 3, 5 | 3, 5 ^ 3);
console.log(3 << 2, 20 >> 2);

function isPowerOfTwo(x) {
  return x > 0 && (x & (x - 1)) === 0;
}
console.log(isPowerOfTwo(16), isPowerOfTwo(18));

const nums = [4, 1, 2, 1, 2];
let single = 0;
for (const v of nums) {
  single ^= v;
}
console.log("Single number:", single);
`, "1101 1 odd\n1 7 6\n12 5\ntrue false\nSingle number: 4", "JavaScript"),
        c(src`
#include <stdio.h>

int main(void) {
    int a = 5, b = 9;
    a = a ^ b;
    b = a ^ b;
    a = a ^ b;
    printf("%d %d\n", a, b);
    return 0;
}
`, "9 5", "C: swap with XOR"),
      ],
      walkthrough: [
        "13 in binary is 1101. The last bit is 1, so 13 & 1 = 1: odd.",
        "5 is 101 and 3 is 011. AND gives 001 = 1. OR gives 111 = 7. XOR gives 110 = 6.",
        "3 << 2 moves 11 to 1100, which is 12 (3 × 4). 20 >> 2 is 5 (20 ÷ 4).",
        "16 is 10000 and 15 is 01111, so 16 & 15 = 0: a power of two. For 18, 18 & 17 = 16, which is not 0. In the single-number trick, pairs cancel (x ^ x = 0), leaving 4.",
      ],
      mistakes: [
        "Confusing & with &&. One compares bits, the other combines true/false values.",
        "Forgetting operator precedence: write (x & 1) == 0 with brackets.",
        "Shifting negative numbers without thinking about how they are stored.",
      ],
      complexity: "Each bit operation is O(1). Counting bits with x & (x - 1) takes as many steps as there are 1 bits. Space: O(1).",
      practice: [
        { title: "Odd or even", prompt: "Decide odd or even using only a bit operator.", hint: "Look at n & 1." },
        { title: "Set the kth bit", prompt: "Turn on bit k of a number.", hint: "Use n | (1 << k)." },
        { title: "Missing number", prompt: "A list holds 0..n except one number. Find it with XOR.", hint: "XOR all numbers 0..n with all items in the list. Everything cancels except the missing one." },
      ],
      check: q("bm-check", "What is 5 ^ 5 (XOR of a number with itself)?", ["0", "5", "10", "1"], 0, "XOR keeps bits that differ. A number never differs from itself, so the result is 0."),
    }),
    deepLesson({
      id: "advanced-trees",
      title: "Advanced Tree Algorithms",
      intro: "Now combine recursion with trees to answer richer questions: the longest path through a tree (diameter), reading it level by level, and finding the lowest common ancestor.",
      meaning: "Many tree questions follow one pattern: solve for the left subtree, solve for the right subtree, then combine the two answers at the current node. This is called a post-order approach.",
      why: "These ideas appear in file systems, organisation charts, decision trees and many interview problems.",
      how: [
        "Define the base case: an empty tree (None) has a simple answer (height 0, no path).",
        "Recurse on the left and right children.",
        "Combine at the current node (for example diameter = left height + right height).",
        "Keep a variable outside the recursion for an answer that is not returned (like the best diameter so far).",
      ],
      examples: [
        py(src`
tree = {
    "value": 1,
    "left": {"value": 2, "left": {"value": 4, "left": None, "right": None}, "right": {"value": 5, "left": None, "right": None}},
    "right": {"value": 3, "left": None, "right": None},
}

best = [0]

def height(node):
    if node is None:
        return 0
    left = height(node["left"])
    right = height(node["right"])
    best[0] = max(best[0], left + right)
    return 1 + max(left, right)

print("Height:", height(tree))
print("Diameter (edges):", best[0])
`, "Height: 3\nDiameter (edges): 3"),
        js(src`
const tree = {
  value: 1,
  left: {
    value: 2,
    left: { value: 4, left: null, right: null },
    right: { value: 5, left: null, right: null },
  },
  right: { value: 3, left: null, right: null },
};

function levels(root) {
  const result = [];
  let current = [root];
  while (current.length > 0) {
    const values = [];
    const next = [];
    for (const node of current) {
      values.push(node.value);
      if (node.left !== null) next.push(node.left);
      if (node.right !== null) next.push(node.right);
    }
    result.push(values);
    current = next;
  }
  return result;
}

console.log(JSON.stringify(levels(tree)));
`, "[[1],[2,3],[4,5]]", "JavaScript: level by level"),
        py(src`
def lca(node, a, b):
    if node["value"] > a and node["value"] > b:
        return lca(node["left"], a, b)
    if node["value"] < a and node["value"] < b:
        return lca(node["right"], a, b)
    return node["value"]

def make(value, left=None, right=None):
    return {"value": value, "left": left, "right": right}

bst = make(8, make(3, make(1), make(6, make(4), make(7))), make(10, None, make(14)))
print(lca(bst, 1, 7))
print(lca(bst, 4, 14))
`, "3\n8", "Python: lowest common ancestor in a BST"),
      ],
      walkthrough: [
        "Tree: 1 has children 2 and 3; 2 has children 4 and 5. At node 2 the left height is 1 and right height is 1, so a path through 2 has 2 edges (4-2-5).",
        "At the root: left height 2, right height 1, so a path through 1 has 3 edges (4-2-1-3). That is the diameter.",
        "Level order uses a queue-like loop: [1], then [2, 3], then [4, 5].",
        "LCA in a BST: for 1 and 7 start at 8. Both are smaller, go left to 3. 1 is smaller and 7 is bigger, so the paths split here: the answer is 3. For 4 and 14 the split happens at 8.",
      ],
      mistakes: [
        "Forgetting that the longest path may not go through the root. Keep updating a best value at every node.",
        "Mixing up height (counted in nodes or edges) and diameter. Be clear which unit you use.",
        "Using the BST shortcut on a tree that is not a BST.",
      ],
      complexity: "Height, diameter and level order are O(n): each node is visited once. LCA in a BST is O(h), where h is the height. Space: O(h) for recursion.",
      practice: [
        { title: "Is it balanced?", prompt: "A tree is balanced if the heights of the two sides of every node differ by at most 1.", hint: "Compute heights bottom-up and compare left and right at each node." },
        { title: "Right-side view", prompt: "List the last node you would see at each level.", hint: "Use level order and take the last item of each level." },
        { title: "Path sum", prompt: "Is there a root-to-leaf path that adds up to a target?", hint: "Subtract the node's value from the target as you go down." },
      ],
      check: q("at-check", "The diameter of a tree is:", ["The longest path between any two nodes", "The number of nodes", "The height of the root", "The number of leaves"], 0, "The diameter measures the longest path between two nodes, which may or may not pass through the root."),
    }),
  ],
  quiz: [
    q("cb1", "A single loop over n items has what time complexity?", ["O(n)", "O(1)", "O(n²)", "O(log n)"], 0, "The work grows in proportion to n."),
    q("cb2", "What does O(log n) usually come from?", ["Halving the problem each step", "A loop inside a loop", "Reading one item", "Sorting"], 0, "Cutting the input in half each time takes about log n steps."),
    q("cb3", "What is 6 & 3? (110 and 011)", ["2", "7", "5", "0"], 0, "Only the middle bit is 1 in both numbers: 010 = 2."),
    q("cb4", "In Big O, 3n² + 5n + 10 simplifies to:", ["O(n²)", "O(n)", "O(3n²)", "O(10)"], 0, "Only the fastest-growing term matters, and constants are dropped."),
  ],
};
