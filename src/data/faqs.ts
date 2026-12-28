import type { FAQ } from "../components/common/FAQAccordion";

// The answers describe how the app really behaves today:
//  - the landing page, Visual Lab, Learning Nook and Code Corner pages can be opened without signing in;
//  - JavaScript runs in the browser, but Python, C and C++ run on a secure server and need a signed-in student;
//  - lesson progress is saved in the browser.
export const FAQS: FAQ[] = [
  { question: "What is Code Club?", answer: "Code Club is an interactive learning platform that helps students understand programming through hands-on coding, visualisation, and structured lessons." },
  { question: "Is Code Club suitable for beginners?", answer: "Yes. Learning Nook provides structured lessons that help learners start with fundamentals and gradually explore more advanced topics." },
  { question: "Which programming languages can I practise?", answer: "Code Corner supports JavaScript, Python, C, and C++." },
  { question: "What can I do in Visual Lab?", answer: "You can explore how supported code executes step by step, inspect variables, and understand program flow." },
  { question: "Does Code Club have advanced learning topics?", answer: "Yes. Learning Nook includes more advanced concepts beyond basic programming fundamentals." },
  { question: "Do I need an account?", answer: "You can explore the website, Visual Lab and Learning Nook without signing in, and you can run JavaScript in Code Corner too. Running Python, C, or C++ happens on a secure server, so those need you to sign in. Your learning progress is saved in your own browser." },
  { question: "Can I share feedback or suggestions?", answer: "Absolutely! Use the Reviews & Feedback page to share your thoughts." },
];

