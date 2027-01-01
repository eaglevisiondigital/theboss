// The companion is intentionally empty. Platform uses pre-created test users.
// Never send an enrollment or recovery message from either preview.
export function signInOptions(surface: string | undefined) {
  return { password: surface === undefined || surface === "platform", guardianEmail: surface === undefined };
}
