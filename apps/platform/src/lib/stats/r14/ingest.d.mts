import type { Actor, Scope, Policy } from "./review.mjs";
export function createVideoIngest(options: {
  getGame(scope: Scope): object;
  canAttachVideo: Policy;
  storeUpload(input: { digest: string }): { locatorRef: string };
  saveGame(scope: Scope, next: object, revision: number): Promise<boolean>;
}): { attachVideo(actor: Actor, input: object): Promise<object> };
