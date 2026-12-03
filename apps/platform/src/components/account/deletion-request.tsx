import { deletionRequestPath, type DeletionRequest } from "@/lib/account/deletion-request";

export function DeletionRequestPanel({ request, unavailable, invalid }: {
  request: DeletionRequest | null;
  unavailable: boolean;
  invalid: boolean;
}) {
  const action = deletionRequestPath + "/update";
  return <section className="admin-section" aria-labelledby="deletion-request-heading">
    <h1 id="deletion-request-heading">Account deletion request</h1>
    <p>A single request covers your shared account across BOSS apps. Your account stays accessible while the request is pending.</p>
    {unavailable ? <p role="status">Account deletion requests are temporarily unavailable.</p> : <>
      {invalid && <p role="status">Review the request and try again.</p>}
      {request?.status === "requested" ? <>
        <p role="status">Your request is pending.</p>
        <form action={action} method="post">
          <input type="hidden" name="action" value="withdraw" />
          <input type="hidden" name="request" value={request.id} />
          <button type="submit" className="button button-outline">Withdraw request</button>
        </form>
      </> : <>
        {request?.status === "withdrawn" && <p role="status">You withdrew your last request.</p>}
        <form action={action} method="post" className="admin-form">
          <input type="hidden" name="action" value="request" />
          <label><input type="checkbox" name="confirm" value="yes" required /> I want to request deletion of my BOSS account.</label>
          <button type="submit" className="button button-outline">Submit request</button>
        </form>
      </>}
    </>}
  </section>;
}
