"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Profile, RoleSlug } from "@/types/database";
import { isAdminRole, isStaffRole, canOperatePOSRole, canVerifyRole } from "@/lib/auth/roles";

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  roles: RoleSlug[];
  loading: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  canVerify: boolean;
  canOperatePOS: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  roles: [],
  loading: true,
  isStaff: false,
  isAdmin: false,
  canVerify: false,
  canOperatePOS: false,
  refreshProfile: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<RoleSlug[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (u: User | null) => {
    if (!u || !isSupabaseConfigured) {
      setProfile(null);
      setRoles([]);
      return;
    }
    try {
      const supabase = createClient();
      const { data: prof } = await supabase
        .from("upscycle_profiles")
        .select("*")
        .eq("id", u.id)
        .maybeSingle();

      if (prof) {
        setProfile(prof as Profile);
      } else {
        setProfile({
          id: u.id,
          school_id: null,
          email: u.email || "",
          full_name: (u.user_metadata?.full_name as string) || u.email?.split("@")[0] || "Member",
          grade_or_department: null,
          student_identifier: null,
          avatar_url: null,
          is_minor: true,
          account_status: "pending_verification",
          community_verified: false,
          guardian_consent_required: false,
          created_at: u.created_at,
        });
      }

      const { data: roleRows } = await supabase
        .from("upscycle_user_roles")
        .select("upscycle_roles(slug)")
        .eq("user_id", u.id);

      const slugs = (roleRows || [])
        .map((r) => {
          const roleObj = r.upscycle_roles as unknown as { slug: RoleSlug } | null;
          return roleObj?.slug;
        })
        .filter((s): s is RoleSlug => Boolean(s));

      setRoles(slugs.length > 0 ? slugs : ["buyer", "seller"]);
    } catch {
      setRoles(["buyer", "seller"]);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    const supabase = createClient();

    supabase.auth.getUser().then(async ({ data }) => {
      setUser(data.user ?? null);
      await loadProfile(data.user ?? null);
      setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      await loadProfile(nextUser);
      setLoading(false);
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setRoles([]);
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadProfile(user);
  }, [loadProfile, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        roles,
        loading,
        isStaff: isStaffRole(roles),
        isAdmin: isAdminRole(roles),
        canVerify: canVerifyRole(roles),
        canOperatePOS: canOperatePOSRole(roles),
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
