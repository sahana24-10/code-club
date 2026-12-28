import { passwordStrength } from "../../features/auth/validation";
export default function PasswordStrength({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  return (
    <div className="password-strength" aria-live="polite">
      <div className="strength-segments" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span
            className={
              password && score >= n
                ? "filled strength-" + label.toLowerCase()
                : ""
            }
            key={n}
          />
        ))}
      </div>
      <span>
        {password
          ? label + " password"
          : "Use at least 8 characters. Longer is better."}
      </span>
    </div>
  );
}
