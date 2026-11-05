"use client";
import { useCallback, useEffect, useState } from "react";
import type { AccountProfile, GuestProfile } from "@/lib/profile";

export function useAccount() {
  const [account, setAccount] = useState<AccountProfile | null>(null);
  const [guest, setGuest] = useState<GuestProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/profile", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await response.json()) as {
        account: AccountProfile | null;
        guest?: GuestProfile | null;
        error?: string;
      };
      if (!response.ok)
        throw new Error(data.error || "Não foi possível carregar seu perfil.");
      setAccount(data.account);
      setGuest(data.guest || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar a conta.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  async function saveName(displayName: string) {
    const response = await fetch("/api/profile", {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName }),
    });
    const data = (await response.json()) as {
      account: AccountProfile;
      error?: string;
    };
    if (!response.ok)
      throw new Error(data.error || "Não foi possível salvar o perfil.");
    setAccount(data.account);
    return data.account as AccountProfile;
  }
  async function startGuest(displayName?: string) {
    const response = await fetch("/api/guest", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(displayName ? { displayName } : {}),
    });
    const data = (await response.json()) as {
      guest: GuestProfile;
      error?: string;
    };
    if (!response.ok)
      throw new Error(data.error || "Não foi possível iniciar a sessão.");
    setGuest(data.guest);
    return data.guest;
  }
  return { account, guest, loading, error, reload, saveName, startGuest };
}
