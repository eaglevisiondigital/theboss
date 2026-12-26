import { cache } from "react";
import "server-only";
import { createClient } from "../supabase/server";
import { readCurrentAccount } from "./read-current-account";

export const loadCurrentAccount = cache(async () => {
  return readCurrentAccount(await createClient());
});
