import type { ReactNode } from "react";
import { useAuth } from "../../hooks/useAuth";
import AuthCharacter from "./AuthCharacter";
import AuthFormMessage from "./AuthFormMessage";
export default function AuthLayout({
  children,
  title,
  subtitle,
  attempt = 0,
}: {
  children: ReactNode;
  title: string;
  subtitle: string;
  attempt?: number;
}) {
  const { configured, initializationError } = useAuth();
  return (
    <main id="main" tabIndex={-1} className="signin-page auth-page">
      <section className="signin-art auth-art">
        <span className="eyebrow">A LITTLE CURIOSITY. GOOD COMPANY.</span>
        <h1>
          Hello again,
          <br />
          bright mind<span>.</span>
        </h1>
        <p>
          Bring your ideas.
          <br />
          We’ll bring the encouragement.
        </p>
        <AuthCharacter attempt={attempt} />
        <span className="art-caption">
          Three friends. A little courage. Your next chapter.
        </span>
      </section>
      <section className="signin-form-wrap">
        <div className="signin-form auth-form-card">
          <span className="eyebrow">WELCOME TO CODE CLUB</span>
          <h2>{title}</h2>
          <p className="form-intro">{subtitle}</p>
          {!configured && (
            <AuthFormMessage
              kind="info"
              message="Setup needed: add your Supabase public URL and key to .env, then restart. Authentication is unavailable until configured. Don’t enter a real password yet."
            />
          )}
          {initializationError && (
            <AuthFormMessage message={initializationError} />
          )}{" "}
          {children}
        </div>
      </section>
    </main>
  );
}
