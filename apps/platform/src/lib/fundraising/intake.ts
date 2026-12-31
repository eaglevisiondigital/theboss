export const templates = {
  school: ["School", "Open doors for", "Our students learn by doing. Help fund", "Share with families and alumni."],
  sports: ["Sports team", "Get behind", "Help our athletes compete by covering", "Rally the fans in your stands."],
  church: ["Church", "Serve alongside", "Our congregation is coming together to provide", "Invite your small group to join us."],
  missions: ["Mission trip", "Send out", "Help our team reach its destination and provide", "Share this trip with a mission partner."],
  stl: ["Speed the Light", "Speed the Light with", "Our youth are equipping missionaries through Speed the Light. Help provide", "Invite another youth group to take part."],
  nonprofit: ["Nonprofit", "Stand with", "Your support helps our volunteers deliver", "Introduce a friend to this work."],
  arts: ["Band and performing arts", "Bring the stage to life for", "Help our performers prepare by funding", "Share with the audience."],
  youth: ["Youth group", "Make room for", "Help young people take part by providing", "Invite a mentor to get involved."],
  community: ["Community organization", "Join neighbors supporting", "Together we can provide", "Spread the word in your neighborhood."],
} as const;

export type Kind = keyof typeof templates;
export function generateCampaign(kind: Kind, group: string, need: string, impact: string) {
  const [label, lead, appeal, invitation] = templates[kind];
  return {
    name: `${group.trim()} · ${label}`,
    headline: `${lead} ${group.trim()}`,
    description: `${appeal} ${need.trim()}. ${impact.trim()} ${invitation}`,
  };
}

export function intake(form: FormData) {
  const get = (key: string) => String(form.get(key) ?? "").trim();
  const kind = get("kind"), mode = get("launch_mode");
  const group = get("group"), need = get("need"), impact = get("impact");
  if (!Object.hasOwn(templates, kind) || !["approval", "immediate"].includes(mode) ||
      !group || group.length > 80 || !need || need.length > 400 || !impact || impact.length > 800) return null;
  return { ...generateCampaign(kind as Kind, group, need, impact), launch_mode: mode };
}
