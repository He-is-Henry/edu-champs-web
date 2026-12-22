import { http } from "./http";
import type { PublicProfile } from "./types";

export const profilesApi = {
  async get(userId: string) {
    const { data } = await http.get<PublicProfile>(`/profiles/${userId}`);
    return data;
  },
};
