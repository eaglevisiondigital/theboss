import Link from "next/link";
import { Brand } from "./brand";
import { SignInArrow } from "./sign-in-arrow";

export function PublicHeader({ showSignIn = true, previewSurface }: { showSignIn?: boolean; previewSurface?: string }) {
  return (
    <header className="public-header container">
      <Brand previewSurface={previewSurface} />
      {showSignIn ? (
        <nav className="public-links" aria-label="Primary navigation">
          <Link href="/organizers">For Organizers</Link>
          <Link className="button button-small button-outline" href="/login">
            Sign In
            <SignInArrow />
          </Link>
        </nav>
      ) : (
        <span className="header-label">Your Boss account</span>
      )}
    </header>
  );
}
