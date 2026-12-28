import { useRef, useState } from "react";
import { friendlyAuthError } from "../features/auth/validation";
export function useAuthForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const locked = useRef(false);
  async function run(task: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setMessage("");
    setAttempt((n) => n + 1);
    try {
      await task();
    } catch (error) {
      setMessage(friendlyAuthError(error));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return { busy, message, setMessage, attempt, run };
}
