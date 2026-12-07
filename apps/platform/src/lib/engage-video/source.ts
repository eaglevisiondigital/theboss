export const watchProviders = ["YouTube", "Facebook", "Vimeo", "Hudl", "Pixellot", "Veo"] as const;

type WatchSource = {
  provider: typeof watchProviders[number];
  sourceUrl: string;
  embedUrl: string | null;
};

function httpsUrl(input: string): URL | null {
  if (!input || input.length > 2048 || /[\s\\]/.test(input)) return null;
  try {
    const url = new URL(input);
    return url.protocol === "https:" && !url.username && !url.password && !url.port ? url : null;
  } catch {
    return null;
  }
}

const youtubeId = /^[A-Za-z0-9_-]{11}$/;
const digits = /^\d{1,20}$/;

export function parseWatchSource(input: string): WatchSource | null {
  const url = httpsUrl(input.trim());
  if (!url) return null;
  const host = url.hostname;
  const path = url.pathname.replace(/\/$/, "");
  const source = (provider: WatchSource["provider"], sourceUrl: string, embedUrl: string | null): WatchSource =>
    ({ provider, sourceUrl, embedUrl });

  if (["www.youtube.com", "youtube.com", "m.youtube.com", "www.youtube-nocookie.com", "youtu.be"].includes(host)) {
    const id = host === "youtu.be" ? path.slice(1)
      : path === "/watch" ? url.searchParams.get("v")
      : /^\/(?:live|embed)\/([A-Za-z0-9_-]+)$/.exec(path)?.[1];
    if (id && youtubeId.test(id)) {
      return source("YouTube", "https://www.youtube.com/watch?v=" + id, "https://www.youtube-nocookie.com/embed/" + id);
    }
    const channel = /^\/channel\/(UC[A-Za-z0-9_-]{22})(?:\/live)?$/.exec(path)?.[1];
    if (channel) {
      return source("YouTube", "https://www.youtube.com/channel/" + channel + "/live",
        "https://www.youtube-nocookie.com/embed/live_stream?channel=" + channel);
    }
    const handle = /^\/(@[A-Za-z0-9_.-]{3,30})(?:\/live)?$/.exec(path)?.[1];
    if (handle) return source("YouTube", "https://www.youtube.com/" + handle + "/live", null);
    return null;
  }

  if (["www.facebook.com", "facebook.com", "m.facebook.com"].includes(host)) {
    const id = path === "/watch" ? url.searchParams.get("v") : null;
    const videoPath = /^\/[A-Za-z0-9_.-]+\/videos\/\d+$/.test(path) || /^\/(?:videos|reel)\/\d+$/.test(path);
    const permalink = videoPath ? "https://www.facebook.com" + path
      : id && digits.test(id) ? "https://www.facebook.com/watch/?v=" + id : null;
    if (permalink) {
      return source("Facebook", permalink, "https://www.facebook.com/plugins/video.php?show_text=false&href=" + encodeURIComponent(permalink));
    }
    return null;
  }

  if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
    const event = /^\/event\/(\d{1,20})(?:\/embed)?$/.exec(path)?.[1];
    if (event) return source("Vimeo", "https://vimeo.com/event/" + event, "https://vimeo.com/event/" + event + "/embed");
    const video = /^\/(?:video\/)?(\d{1,20})(?:\/([A-Fa-f0-9]{6,32}))?$/.exec(path);
    if (!video) return null;
    const hash = video[2] ?? url.searchParams.get("h");
    if (hash !== null && !/^[A-Fa-f0-9]{6,32}$/.test(hash)) return null;
    return source("Vimeo", "https://vimeo.com/" + video[1] + (hash ? "/" + hash : ""),
      "https://player.vimeo.com/video/" + video[1] + (hash ? "?h=" + hash : ""));
  }

  if (host === "vcloud.blueframetech.com" && /^\/broadcast\/embed\/\d+$/.test(path)) {
    return source("Hudl", url.origin + path, url.origin + path);
  }
  if (["fan.hudl.com", "www.team1sports.com", "team1sports.com", "www.hudl.com"].includes(host)
    && /^\/(?:watch|video|profile|broadcast|[A-Za-z0-9_-]+)(?:\/[A-Za-z0-9_~.-]+)*$/.test(path)) {
    const broadcast = url.searchParams.get("B");
    return source("Hudl", url.origin + path + (broadcast && digits.test(broadcast) ? "?B=" + broadcast : ""), null);
  }

  if (host === "pixellot-web-sdk.pixellot.tv" && path === "/v3-public/embed.html") {
    const project = url.searchParams.get("project-id");
    if (!project || !/^[A-Za-z0-9_-]{1,80}$/.test(project)) return null;
    const player = new URL(url.origin + path);
    player.searchParams.set("project-id", project);
    for (const key of ["api-base-url", "hd-src", "pano-src"]) {
      const value = url.searchParams.get(key);
      if (value === null) continue;
      const linked = httpsUrl(value);
      if (!linked || !(linked.hostname === "pixellot.tv" || linked.hostname.endsWith(".pixellot.tv"))) return null;
      player.searchParams.set(key, linked.href);
    }
    if (!player.searchParams.has("hd-src") && !player.searchParams.has("pano-src")) return null;
    if (player.href.length > 2048) return null;
    return source("Pixellot", player.href, player.href);
  }
  if (["you.pixellot.tv", "my.pixellot.tv"].includes(host) && /^\/[A-Za-z0-9_~./-]+$/.test(path)) {
    return source("Pixellot", url.origin + path, null);
  }

  if (["live.veo.co", "app.veo.co"].includes(host) && /^\/[A-Za-z0-9_~./-]+$/.test(path)) {
    return source("Veo", url.origin + path, null);
  }
  return null;
}
