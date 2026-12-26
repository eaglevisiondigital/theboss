"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { benefitsLine, sponsorTiers, type PublicSet } from "@/lib/intake/model";
import { Brand } from "../brand";
import styles from "./GeneratedFundraiser.module.css";

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const closingDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

type Choice = { amount: number; tier?: string };
type Group = "tiles" | "amounts" | "tiers";

// Choices stay on this page. They cannot reserve a tile or initiate a payment.
function SupportOptions({ amounts, tiles }: {
  amounts: number[];
  tiles: number[];
}) {
  const [selected, setSelected] = useState<string | null>(null);

  function options(group: Group, heading: React.ReactNode, choices: readonly Choice[]) {
    if (!choices.length) return null;
    return (
      <section aria-labelledby={group} className={group === "tiles" ? styles.board : undefined}>
        <h2 id={group}>{heading}</h2>
        <p id={`${group}-gift`} className={styles.benefits}>{benefitsLine}</p>
        <div className={styles[group]} role="group" aria-labelledby={group} aria-describedby={`${group}-gift`}>
          {choices.map(({ amount, tier }) => {
            const key = `${group}-${amount}`;
            const pressed = selected === key;
            return (
              <button type="button" key={key} aria-pressed={pressed}
                data-state={pressed ? "selected" : "available"}
                onClick={() => setSelected(pressed ? null : key)}>
                {tier && <small>{tier}</small>}
                <span className={amount >= 1000 ? styles.large : undefined}>{dollars.format(amount)}</span>
                {group === "tiles" && <small>{pressed ? "SELECTED" : "AVAILABLE"}</small>}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className={styles.choices}>
      {options("tiles", <>Money <span>Board</span></>, tiles.map(amount => ({ amount })))}
      {options("amounts", "Choose an amount", amounts.map(amount => ({ amount })))}
      {options("tiers", "Become a sponsor", sponsorTiers)}
    </div>
  );
}

const labels = {
  school_team: "School team",
  church: "Church",
  nonprofit: "Nonprofit",
  individual: "Individual",
};

export function GeneratedFundraiser({ data, participant }: {
  data: PublicSet;
  participant: PublicSet["participants"][number] | null;
}) {
  const { intake, endsOn, participants } = data;
  const { board, name, photo, goal, youtube, support } = intake;
  const home = `/give/${data.id}`;
  const tiles = board.enabled ? Array.from({ length: board.count }, (_, i) => 10 + i * board.step) : [];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.frame}>
          <Brand previewSurface="bossplus" />
          <p className={styles.preview}><strong>Preview only.</strong> No money will be collected.</p>
        </div>
      </header>
      <main id="main-content">
        <div className={styles.hero}>
          <div className={styles.frame}>
            {photo && (
              <div className={styles.photo}>
                <Image src={photo} width={1200} height={800} unoptimized alt={`${name} fundraiser`} />
              </div>
            )}
            <div className={styles.intro}>
              <p className={styles.eyebrow}>
                {participant ? <Link href={home}>{name}</Link> : `${labels[intake.orgType]} fundraiser`}
              </p>
              <h1><span>Support</span> {participant?.name ?? name}</h1>
              <p className={styles.goal}>
                <strong>{dollars.format(goal)} campaign goal</strong>
                <span>Ends <time dateTime={endsOn}>{closingDate.format(new Date(endsOn))}</time></span>
              </p>
              <div className={styles.actions}>
                <a href={board.enabled ? "#tiles" : "#amounts"}>Ways to give</a>
                {!participant && <a href="#participants">Find a participant</a>}
              </div>
            </div>
          </div>
        </div>
        <div className={`${styles.frame} ${styles.content}`}>
          <section className={styles.story}>
            <h2>What your gift supports</h2>
            <p>{intake.why}</p>
            {youtube.length > 0 && (
              <div className={styles.links}>
                {youtube.map((url, i) => (
                  <a key={i} href={url} rel="noreferrer">
                    Watch {youtube.length > 1 && `video ${i + 1} `}on YouTube
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            )}
          </section>
          <SupportOptions key={participant?.id ?? data.id} amounts={support} tiles={tiles} />
          {!participant && (
            <nav id="participants" aria-label="Participant pages">
              <h2>Support a participant</h2>
              <div className={styles.links}>
                {participants.map(person => (
                  <Link key={person.id} prefetch={false} href={`${home}/${person.id}`}>
                    {person.name}<span aria-hidden="true">→</span>
                  </Link>
                ))}
              </div>
            </nav>
          )}
        </div>
      </main>
    </div>
  );
}
