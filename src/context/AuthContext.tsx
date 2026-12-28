import {
  createContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, authConfigured } from "../lib/supabase";
interface AuthValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  configured: boolean;
  recoveryReady: boolean;
  signOut: () => Promise<void>;
  initializationError: string;
}
export const AuthContext = createContext<AuthValue | undefined>(undefined);
const recoveryKey = "code-club-recovery-user";
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [initializationError, setInitializationError] = useState("");
  const eventReceived = useRef(false);
  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let live = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      if (!live) return;
      eventReceived.current = true;
      setSession(next);
      setLoading(false);
      if (event === "PASSWORD_RECOVERY" && next) {
        sessionStorage.setItem(recoveryKey, next.user.id);
        setRecoveryReady(true);
      } else if (!next) {
        sessionStorage.removeItem(recoveryKey);
        setRecoveryReady(false);
      } else
        setRecoveryReady(sessionStorage.getItem(recoveryKey) === next.user.id);
    });
    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!live) return;
        if (error)
          setInitializationError(
            "We couldn’t restore your session. Please sign in again.",
          );
        if (!eventReceived.current) {
          setSession(data.session);
          setRecoveryReady(
            !!data.session &&
              sessionStorage.getItem(recoveryKey) === data.session.user.id,
          );
          setLoading(false);
        }
      })
      .catch(() => {
        if (live) {
          setInitializationError(
            "We couldn’t reach the authentication service. Please try again.",
          );
          setLoading(false);
        }
      });
    return () => {
      live = false;
      subscription.unsubscribe();
      eventReceived.current = false;
    };
  }, []);
  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;
    sessionStorage.removeItem(recoveryKey);
    setRecoveryReady(false);
  }
  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        session,
        loading,
        configured: authConfigured,
        recoveryReady,
        signOut,
        initializationError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
