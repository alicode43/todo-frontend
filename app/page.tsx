"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getProfile, logoutUser } from "@/lib/api";
import TodoManager from "@/app/components/TodoManager";

type Profile = {
  id: string;
  name: string;
  email: string;
};

export default function Home() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await getProfile();
        setProfile(data.user);
      } catch (err) {
        router.push("/login");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [router]);

  async function handleLogout() {
    await logoutUser();
    router.push("/login");
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
        <div className="mx-auto max-w-5xl rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
          <p className="text-center text-lg font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[320px_1fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold">Dashboard</h1>
              <p className="mt-3 text-slate-600">Manage your profile and todos from the home page.</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-2xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100"
            >
              Logout
            </button>
          </div>

          <div className="mt-8 space-y-4 rounded-3xl bg-slate-50 p-4">
            <div>
              <h2 className="text-sm uppercase tracking-[0.2em] text-slate-500">Profile</h2>
              <p className="mt-3 text-xl font-medium text-slate-900">{profile.name}</p>
              <p className="mt-1 text-sm text-slate-500">{profile.email}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-500">Authenticated through backend token flow with refresh cookie support.</p>
            </div>
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <TodoManager profile={profile} />
        </section>
      </div>
    </div>
  );
}
