import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { Suspense, lazy, useEffect } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AuthCallback from "./pages/AuthCallback";
import Account from "./pages/Account";
import Terms from "./pages/Terms";
import ComingSoon from "./pages/ComingSoon";
import ProtectedRoute, { GuestRoute } from "./components/auth/ProtectedRoute";
import SpaceLoading from "./components/spaces/SpaceLoading";
import PageLoading from "./components/common/PageLoading";

// The three learning spaces load on demand so the landing page stays fast.
const CodeCorner = lazy(() => import("./pages/spaces/CodeCorner"));
const VisualLab = lazy(() => import("./pages/spaces/VisualLab"));
const LearningNook = lazy(() => import("./pages/spaces/LearningNook"));

// About, Reviews & Feedback and Contact load on demand as well.
const About = lazy(() => import("./pages/About"));
const Reviews = lazy(() => import("./pages/Reviews"));
const Contact = lazy(() => import("./pages/Contact"));
export default function App() {
  const location = useLocation();
  const reduced = useReducedMotion();
  useEffect(() => {
    window.scrollTo(0, 0);
    const titles: Record<string, string> = {
      "/": "Home",
      "/sign-in": "Sign In",
      "/create-account": "Create Account",
      "/forgot-password": "Forgot Password",
      "/reset-password": "Reset Password",
      "/account": "My Account",
      "/terms": "Project Terms",
      "/auth/callback": "Email Verification",
      "/spaces/code-corner": "Code Corner",
      "/spaces/visual-lab": "Visual Lab",
      "/about": "About",
      "/reviews": "Reviews & Feedback",
      "/contact": "Contact",
    };
    const title = location.pathname.startsWith("/spaces/learning-nook")
      ? "Learning Nook"
      : (titles[location.pathname] ?? "Coming soon");
    document.title = title + " · CODE CLUB";
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [location.pathname]);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <motion.div
        key={
          // Moving between Learning Nook lessons keeps the page (and its progress state) alive.
          location.pathname.startsWith("/spaces/learning-nook")
            ? "/spaces/learning-nook"
            : location.pathname
        }
        initial={reduced ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path="/sign-in"
            element={
              <GuestRoute>
                <SignIn />
              </GuestRoute>
            }
          />
          <Route
            path="/create-account"
            element={
              <GuestRoute>
                <SignUp />
              </GuestRoute>
            }
          />
          <Route
            path="/sign-up"
            element={<Navigate to="/create-account" replace />}
          />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <Account />
              </ProtectedRoute>
            }
          />
          <Route path="/terms" element={<Terms />} />
          <Route
            path="/spaces/code-corner"
            element={
              <Suspense fallback={<SpaceLoading />}>
                <CodeCorner />
              </Suspense>
            }
          />
          <Route
            path="/spaces/visual-lab"
            element={
              <Suspense fallback={<SpaceLoading />}>
                <VisualLab />
              </Suspense>
            }
          />
          <Route
            path="/spaces/learning-nook/*"
            element={
              <Suspense fallback={<SpaceLoading />}>
                <LearningNook />
              </Suspense>
            }
          />
          <Route path="/spaces/:spaceId" element={<ComingSoon />} />
          <Route path="/about" element={<Suspense fallback={<PageLoading />}><About /></Suspense>} />
          <Route path="/reviews" element={<Suspense fallback={<PageLoading />}><Reviews /></Suspense>} />
          <Route path="/contact" element={<Suspense fallback={<PageLoading />}><Contact /></Suspense>} />
          <Route path="*" element={<ComingSoon />} />
        </Routes>
      </motion.div>
      <Footer />
    </>
  );
}
