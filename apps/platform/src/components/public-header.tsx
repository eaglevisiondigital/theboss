import Link from "next/link";
import { Brand } from "./brand";

export function PublicHeader({ showSignIn = true, previewSurface }: { showSignIn?: boolean; previewSurface?: string }) {
  return (
    <header className="public-header container">
      <Brand previewSurface={previewSurface} />
      {showSignIn ? (
        <nav className="public-links" aria-label="Primary navigation">
          <Link href="/organizers">For Organizers</Link>
          <Link className="button button-small button-outline" href="/login">
            Sign In
            <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      ) : (
        <span className="header-label">Your Boss account</span>
      )}
    </header>
  );
}
