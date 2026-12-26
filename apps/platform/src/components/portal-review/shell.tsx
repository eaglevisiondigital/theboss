import { Suspense, type ReactNode } from "react";
import { Brand } from "../brand";
import { ReviewNavigation } from "./navigation";
import "./review.css";

export function ReviewLogin({ children }: { children: ReactNode }) {
  return <div className="review-portal entry">
    <header><Brand href="/login" previewSurface="bossplus" /></header>
    <main id="main-content">
      <section aria-labelledby="login-title">
        <p className="eyebrow">Private preview</p>
        <h1 id="login-title">My <em>BOSS</em></h1>
        {children}
      </section>
    </main>
  </div>;
}

export function ReviewShell({ name, superAdministrator, children }: {
  name?: string; superAdministrator: boolean; children: ReactNode;
}) {
  return <div className="review-portal shell">
    <header>
      <Brand href="/app/account" previewSurface="bossplus" />
      {name && <span>{name}</span>}
      <form method="post" action="/auth/logout"><button type="submit" className="logout">Sign out</button></form>
    </header>
    <Suspense fallback={<nav className="rail" aria-label="Portal" />}>
      <ReviewNavigation superAdministrator={superAdministrator} />
    </Suspense>
    <main id="main-content">
      {children}
      <footer>Private preview · Payments are off</footer>
    </main>
  </div>;
}
