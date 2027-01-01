import Link from "next/link";
import { PublicHeader } from "@/components/public-header";
import { SignInArrow } from "@/components/sign-in-arrow";

export default function PlatformLandingPage() {
  return (
    <div className="public-page">
      <PublicHeader previewSurface={process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE} />
      <main id="main-content" className="landing-main container">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-mark" aria-hidden="true" />The Boss platform</p>
            <h1 id="landing-title">Your Boss<br />connection.</h1>
            <p className="hero-description">
              One account for your place in the Boss ecosystem.
            </p>
            <Link className="button button-primary" href="/login">
              Sign in to The Boss
              <SignInArrow />
            </Link>
          </div>
          <div className="hero-art" aria-hidden="true">
            <span className="art-caption">One connected ecosystem</span>
            <div className="art-circle" />
            <p className="art-words">ONE<br />BOSS<br />ACCOUNT.</p>
            <span className="art-footnote">It starts with you.</span>
          </div>
        </section>
        <div className="landing-note">
          <p className="eyebrow">A connected foundation</p>
          <p>Your Boss account is the starting point for what comes next.</p>
        </div>
      </main>
      <footer className="public-footer container">
        <span>The Boss</span>
        <nav className="spanish-links" aria-label="Páginas en español" lang="es">
          <Link href="/es/merchants" lang="es" hrefLang="es">Para comercios en español</Link>
          <Link href="/es/trial" lang="es" hrefLang="es">Prueba de Boss Bucks en español</Link>
        </nav>
        <Link href="/shop">BOSS merch</Link>
        <span>One account. Many possibilities.</span>
      </footer>
    </div>
  );
}
