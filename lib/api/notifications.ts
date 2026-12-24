import { http } from "./http";
import type { AppNotification, NotifyCategory, NotifyPrefs } from "./types";

export const notificationsApi = {
  async list(limit = 30) {
    const { data } = await http.get<{ items: AppNotification[]; unread: number }>("/notifications", { params: { limit } });
    return data;
  },
  async markRead(ids?: string[]) {
    await http.post("/notifications/read", ids ? { ids } : {});
  },
  async config() {
    const { data } = await http.get<{ pushSupported: boolean; publicKey: string | null }>("/notifications/config");
    return data;
  },
  async subscribe(sub: PushSubscriptionJSON) {
    await http.post("/notifications/push/subscribe", sub);
  },
  async unsubscribe(endpoint: string) {
    await http.post("/notifications/push/unsubscribe", { endpoint });
  },
  async prefs() {
    const { data } = await http.get<{ prefs: NotifyPrefs; devices: number }>("/notifications/prefs");
    return data;
  },
  async setPrefs(body: Partial<Record<NotifyCategory, boolean>>) {
    const { data } = await http.put<{ prefs: NotifyPrefs }>("/notifications/prefs", body);
    return data.prefs;
  },
  async test() {
    await http.post("/notifications/test");
  },
};

export const adminNotificationsApi = {
  async announce(cohortId: string, body: { title: string; body: string }) {
    const { data } = await http.post<{ sent: number; members: number }>(`/admin/cohorts/${cohortId}/announce`, body);
    return data;
  },
};
