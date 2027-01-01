"use client";

import { copy } from "@/components/member/format";
import { useState } from "react";
import { agreementProfit, CARD_PRICE, CARD_TIERS, MAX_CARDS, projectCardSales } from "@/lib/fundraising/card-projection";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
});
const base = CARD_TIERS[0];
const top = CARD_TIERS[CARD_TIERS.length - 1];

function Agreement({ cards }: { cards: string }) {
  const [method, setMethod] = useState("");
  const [minimums, setMinimums] = useState(CARD_TIERS.slice(1).map(() => ""));
  const profit = agreementProfit(cards, method, minimums);
  return <details className="agreement-estimate">
    <summary>Use your agreement’s sales targets</summary>
    <p>Enter the first card number for each higher rate. These estimates stay on this page.</p>
    <label>Tier method
      <select value={method} onChange={event => setMethod(event.target.value)}>
        <option value="">Choose your agreement method</option>
        <option value="progressive">Progressive (each tier separately)</option>
        <option value="retroactive">Retroactive (one rate for all cards)</option>
      </select>
    </label>
    {CARD_TIERS.slice(1).map(({ perCard }, i) =>
      <label key={perCard}><span>First card at <sup>$</sup>{perCard}</span>
        <input inputMode="numeric" value={minimums[i]} onChange={event => {
          const value = event.target.value;
          setMinimums(previous => previous.map((old, j) => j === i ? value : old));
        }} />
      </label>)}
    <p role="status">{profit !== null ? <>Estimated profit under these terms is <sup>$</sup>{profit.toLocaleString("en-US")}</> :
      !projectCardSales(cards) ? "Check the number of cards sold." :
      !method ? "Choose a tier method." : "Enter four increasing whole numbers, starting above 1."}</p>
  </details>;
}

export function ProfitCalculator() {
  const [input, setInput] = useState("100");
  const estimate = projectCardSales(input);

  return (
    <section className="profit-calculator" aria-labelledby="calculator-title" id="calculator">
      <h2 id="calculator-title">Fundraiser <span>profit calculator</span></h2>
      <div className="calculator-grid">
        <div className="profit-estimate">
          <label htmlFor="cards-sold">Cards sold</label>
          <div className="card-count">
            <button type="button" aria-label="Subtract one card" disabled={!estimate?.cards}
              onClick={() => setInput(String(Number(input) - 1))}>−</button>
            <input id="cards-sold" inputMode="numeric" type="text" value={input}
              aria-invalid={!estimate} aria-describedby="card-hint"
              onChange={event => setInput(event.target.value)} />
            <button type="button" aria-label="Add one card" disabled={!estimate || estimate.cards === MAX_CARDS}
              onClick={() => setInput(String(Number(input) + 1))}>+</button>
          </div>
          <p id="card-hint" role="status">
            {estimate
              ? copy(`${usd.format(CARD_PRICE)} per card · ${usd.format(estimate.sales)} in sales`)
              : Number(input) > MAX_CARDS
                ? "That number is too large. Enter fewer cards."
                : "Enter a whole number of cards, starting at 0."}
          </p>
          <output htmlFor="cards-sold" aria-live="polite" aria-atomic="true">
            Projected profit at {copy(usd.format(base.perCard))} per card
            <strong>{estimate ? copy(usd.format(estimate.comparisons[0].profit)) : "No estimate"}</strong>
          </output>
        </div>
        <div className="profit-tiers">
          <h3>Compare volume tiers</h3>
          <p>
            The first tier starts at {copy(usd.format(base.perCard))} per card. Your agreement sets the sales targets
            for higher tiers. Each example applies one rate to every card.
          </p>
          <table aria-label="Projected profit if one rate applies to every card">
            <thead>
              <tr><th scope="col">Per card</th><th scope="col" colSpan={2}>Projected profit</th></tr>
            </thead>
            <tbody>
              {CARD_TIERS.map(({ perCard }, index) => {
                const profit = estimate?.comparisons[index].profit;
                return (
                  <tr key={perCard}>
                    <th scope="row">{copy(usd.format(perCard))}</th>
                    <td aria-hidden="true">
                      {profit != null && profit > 0 && (
                        <span className="profit-bar" style={{ width: `${perCard / top.perCard * 100}%` }} />
                      )}
                    </td>
                    <td>{profit != null ? copy(usd.format(profit)) : "N/A"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Agreement cards={input} />
        </div>
      </div>
    </section>
  );
}
