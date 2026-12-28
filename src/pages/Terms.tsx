import { Link } from "react-router-dom";
export default function Terms() {
  return (
    <main id="main" tabIndex={-1} className="terms-page">
      <span className="eyebrow">CODE CLUB · DEVELOPMENT PROJECT</span>
      <h1>Project usage terms.</h1>
      <p>
        This is a learning project under development, not a finished public
        education service. Features can change and learning content is not
        available yet.
      </p>
      <p>
        Use an email address you control. Keep your password private, don’t
        share another person’s information, and don’t use the project to abuse
        or disrupt its services.
      </p>
      <p>
        Registration sends your email, password and chosen name to the
        configured Supabase project. Supabase manages authentication; CODE CLUB
        does not store plaintext passwords. Signing in stores session tokens in
        this browser or tab according to your “Remember me” choice. Artwork
        selection stores only a recent image index.
      </p>
      <p>
        The project owner must publish reviewed terms, a privacy notice, contact
        details, age/consent requirements and account-deletion procedures before
        inviting public users. These development terms are not a legal
        compliance assessment.
      </p>
      <Link className="button dark" to="/create-account">
        Back to Create Account
      </Link>
    </main>
  );
}
