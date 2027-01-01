import { isRecord } from "../communications/input";
import { teamFileLabel, teamFileTypes, type TeamFile } from "./contracts";

// Storage can be unavailable even after the team read granted access to the room.
export async function listRoomFiles(list: () => Promise<{ error: unknown; data: unknown }>): Promise<TeamFile[] | null> {
  try {
    const { error, data } = await list();
    if (error || !Array.isArray(data)) return null;
    return data.flatMap(file => {
      if (!isRecord(file) || !file.id || typeof file.name !== "string" || !isRecord(file.metadata)) return [];
      const label = teamFileLabel(file.name);
      const mime = file.metadata.mimetype;
      if (!label || typeof mime !== "string" || !teamFileTypes.some(type => type === mime)) return [];
      return [{ name: file.name, label, mime, isPhoto: mime === "image/png" || mime === "image/jpeg" }];
    });
  } catch { return null; }
}
