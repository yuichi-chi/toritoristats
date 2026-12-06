import { allowPageFetch } from "./rate-limit";
import { fetchTeamMembers, fetchTeams } from "./toritori";
import {
  getTeam,
  getTeamMembers,
  listTeams,
  saveTeamMembers,
  saveTeams,
  teamMembersCheckedAt,
  type SavedTeam,
  type SavedTeamMember,
} from "./store";

const CACHE_MS = 30 * 60 * 1000;
const globalForTeams = globalThis as unknown as { toritoriTeamsAt?: number };

export async function loadTeamList(priority = 10): Promise<SavedTeam[]> {
  const fresh = globalForTeams.toritoriTeamsAt != null && Date.now() - globalForTeams.toritoriTeamsAt < CACHE_MS;
  if (!fresh && allowPageFetch()) {
    try {
      const teams = await fetchTeams(priority);
      if (teams.length > 0) {
        saveTeams(teams);
        globalForTeams.toritoriTeamsAt = Date.now();
      }
    } catch (error) {
      console.error("[teams] list failed", error);
    }
  }
  return listTeams();
}

export async function loadTeam(
  name: string,
  priority = 10,
): Promise<{ team: SavedTeam; members: SavedTeamMember[] } | null> {
  await loadTeamList(priority);
  const checkedAt = teamMembersCheckedAt(name);
  const fresh = checkedAt > 0 && Date.now() - checkedAt < CACHE_MS;
  if (!fresh && allowPageFetch()) {
    const members = await fetchTeamMembers(name, priority).catch(() => null);
    if (members) saveTeamMembers(name, members);
  }
  const team = getTeam(name);
  if (!team) return null;
  return { team, members: getTeamMembers(team.name) };
}
