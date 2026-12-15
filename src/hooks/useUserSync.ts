import { useUserStore } from "@/store/useStore";
import { useUser } from "@clerk/expo";
import { useEffect } from "react";
import { useSupabase } from "./useSupabase";

type DbUser = {
  clerk_id: string;
  is_admin: boolean | null;
};

/**
 * Makes sure the signed-in Clerk user has a row in the Supabase `users` table.
 * - Row already exists  -> nothing is created, just read `is_admin`.
 * - Row does not exist  -> create it, then read `is_admin`.
 */
export const useUserSync = () => {
  const { user, isLoaded } = useUser();
  const setIsAdmin = useUserStore((state) => state.setIsAdmin);
  const authSupabase = useSupabase();

  // Only primitive values as deps, so the effect doesn't re-run every time
  // Clerk hands back a new `user` object.
  const clerkId = user?.id;
  const email = user?.primaryEmailAddress?.emailAddress ?? null;
  const name = user?.fullName ?? user?.username ?? null;
  const imageUrl = user?.imageUrl ?? null;

  useEffect(() => {
    if (!isLoaded) return;

    if (!clerkId) {
      setIsAdmin(false);
      return;
    }

    let cancelled = false;

    const findUser = () =>
      authSupabase
        .from("users")
        .select("clerk_id, is_admin")
        .eq("clerk_id", clerkId)
        .maybeSingle<DbUser>();

    const syncUser = async () => {
      // 1. Is the user already in the database?
      const existing = await findUser();
      if (cancelled) return;

      if (existing.error) {
        console.warn("Failed to fetch user from Supabase:", existing.error.message);
        return;
      }

      if (existing.data) {
        // Already exists -> don't create anything.
        setIsAdmin(existing.data.is_admin ?? false);
        return;
      }

      // 2. Not found -> create the user.
      const created = await authSupabase
        .from("users")
        .insert({
          clerk_id: clerkId,
          email,
          name,
          image_url: imageUrl,
        })
        .select("clerk_id, is_admin")
        .single<DbUser>();
      if (cancelled) return;

      if (created.error) {
        // 23505 = unique violation: another request created the row first.
        if (created.error.code === "23505") {
          const retry = await findUser();
          if (!cancelled && retry.data) setIsAdmin(retry.data.is_admin ?? false);
          return;
        }
        console.warn("Failed to create user in Supabase:", created.error.message);
        return;
      }

      setIsAdmin(created.data.is_admin ?? false);
    };

    syncUser();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, clerkId, email, name, imageUrl, authSupabase, setIsAdmin]);
};
