import type { Metadata } from "next";
import Link from "next/link";
import { signInOptions } from "@/lib/auth/preview";
import { PublicHeader } from "@/components/public-header";
import { SignInArrow } from "@/components/sign-in-arrow";
import { ReviewLogin } from "@/components/portal-review/shell";
import { isPortalReview } from "@/lib/portal-review";
import { getSafeNextPath } from "@/lib/auth/redirects";

export const metadata: Metadata = { title: "Sign in" };

type LoginSearchParams = Record<string, string | string[] | undefined>;

const errorMessages = new Map([
  ["invalid", "We couldn’t sign you in. Check your details and try again."],
  ["unavailable", "Sign-in is temporarily unavailable. Please try again later."],
  ["expired", "Your session has ended. Please sign in again."],
]);

const guardianMessages = new Map([
  ["check-email", "If we can use that address, you’ll receive an email link. Open it in this browser."],
  ["invalid", "Enter a valid email address."],
  ["verification-required", "We couldn’t verify that link. Request a new one and try again."],
]);

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const surface = process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE;
  const options = signInOptions(surface);
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next);
  const errorCode = typeof params.error === "string" ? params.error : undefined;
  const errorMessage = errorCode ? errorMessages.get(errorCode) : undefined;

  const review = isPortalReview();
  const signInForm = (
    <form
      action="/auth/login"
      method="post"
      className={review ? "stack" : "login-form"}
      aria-describedby={errorMessage ? "login-error" : undefined}
    >
      <input type="hidden" name="next" value={review && nextPath === "/app" ? "/app/account" : nextPath} />
      <div className="form-field">
        <label htmlFor="email">Email address</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          inputMode="email"
          maxLength={254}
          required
        />
      </div>
      <div className="form-field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {review && errorMessage && <strong role="alert" id="login-error">{errorMessage}</strong>}
      <button className={review ? "primary" : "button button-primary"} type="submit">
        Sign in
        {review ? <span aria-hidden="true">›</span> : <SignInArrow />}
      </button>
      {review && <p>Payments are off.</p>}
    </form>
  );
  if (review) return <ReviewLogin>{signInForm}</ReviewLogin>;

  const guardianMessage = typeof params.guardian === "string" ? guardianMessages.get(params.guardian) : undefined;

  return (
    <div className="public-page">
      <PublicHeader showSignIn={false} previewSurface={process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE} />
      <main id="main-content" className="login-main container">
        <div className="login-shell">
          <section className="login-intro" aria-labelledby="login-intro-title">
            <p className="eyebrow"><span className="eyebrow-mark" aria-hidden="true" />One Boss account</p>
            <h1 id="login-intro-title">Your place <br />in The Boss.</h1>
            <p>One account. Many possibilities.</p>
            <div className="login-accent" aria-hidden="true" />
          </section>
          <section className="login-form-panel" aria-labelledby="login-title">
            {!options.password ? <>
              <p className="eyebrow muted">Protected preview</p>
              <h2 id="login-title">Boss Plus</h2>
              <p className="form-description">Sign-in is disabled on this preview. You can explore the Boss Bucks Account page without an account.</p>
              <Link className="button button-outline" href="/boss-bucks-account">View Boss Bucks Account</Link>
            </> : <>
            <p className="eyebrow muted">{surface === "platform" ? "Platform preview" : "Welcome back"}</p>
            <h2 id="login-title">Sign in</h2>
            <p className="form-description">{surface === "platform"
              ? "Use your assigned synthetic account. Email enrollment and recovery are off."
              : "Enter your Boss account details to continue."}</p>
            {errorMessage && (
              <p className="form-notice" role="alert" id="login-error">
                {errorMessage}
              </p>
            )}
            {signInForm}
            {options.guardianEmail && <section id="guardian-email" aria-labelledby="guardian-email-title">
              <h3 id="guardian-email-title">Guardian enrollment and recovery</h3>
              {guardianMessage && <p className="form-notice" role="status">{guardianMessage}</p>}
              <form action="/auth/guardian-email" method="post" className="login-form">
                <div className="form-field">
                  <label htmlFor="guardian-address">Guardian email address</label>
                  <input id="guardian-address" name="email" type="email" autoComplete="email" maxLength={254} required />
                </div>
                <button className="button button-outline" type="submit" name="purpose" value="enroll">
                  Start guardian enrollment
                </button>
                <button className="button button-outline" type="submit" name="purpose" value="recover">
                  Recover your account
                </button>
              </form>
            </section>}
            </>}
          </section>
        </div>
      </main>
      <footer className="public-footer container">
        <span>The Boss</span>
        <span>Your connections start here.</span>
      </footer>
    </div>
  );
}
