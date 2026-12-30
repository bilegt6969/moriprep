"use client";

import { AccountView } from "@/components/account/account-view";
import { authErrorMessage } from "@/lib/auth/messages";
import {
    auth,
    db,
    doc,
    getDownloadURL,
    ref,
    storage,
    updateProfile,
    uploadBytes,
} from "@/lib/firebase";
import {
    getDomainAnalytics,
    getUserAnswers,
    getUserProfile,
    getUserSessions,
    updateUserProfile,
} from "@/lib/user-api";
import { computeLongestStreak, computeStreak } from "@/lib/streak";
import type { Auth } from "firebase/auth";
import { onAuthStateChanged, signOut, verifyBeforeUpdateEmail } from "firebase/auth";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/** An SAT total: 400-1600 in steps of 10. Empty clears it (null); anything else is undefined. */
function parseSatScore(raw: string): number | null | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d{3,4}$/.test(trimmed)) return undefined;
  const n = Number(trimmed);
  return n >= 400 && n <= 1600 && n % 10 === 0 ? n : undefined;
}

const SkeletonLayout = () => (
  <div
    role="status"
    aria-label="Loading your account…"
    className="grid gap-10 min-[56.25rem]:grid-cols-[220px_minmax(0,1fr)] min-[56.25rem]:gap-20"
  >
    <div className="h-12 w-44 rounded-[12px] bg-[#f5f5f7] shimmer" />
    <div>
      <div className="h-10 w-56 rounded-[12px] bg-[#f0f0f2] shimmer" />
      <div className="mt-12 h-[320px] w-full rounded-[12px] bg-[#f5f5f7] shimmer" />
    </div>
  </div>
);

export default function AccountPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userPhotoURL, setUserPhotoURL] = useState<string | null>(null);
  const [userCreatedDate, setUserCreatedDate] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [onboardingData, setOnboardingData] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // New feature states
  const [streakData, setStreakData] = useState<{
    currentStreak: number;
    longestStreak: number;
  } | null>(null);
  const [domainAnalytics, setDomainAnalytics] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);

  useEffect(() => {
    if (!auth) {
      setLoadingProfile(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth as Auth, (user) => {
      if (!user) {
        router.replace("/sign-in?next=/account");
        return;
      }
      setUserEmail(user.email);
      setUserName(user.displayName);
      setUserPhotoURL(user.photoURL);
      if (user.metadata?.creationTime) {
        const createdDate = new Date(user.metadata.creationTime);
        setUserCreatedDate(
          createdDate.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          }),
        );
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    const fetchOnboardingData = async () => {
      if (!auth?.currentUser) return;
      try {
        const userData = await getUserProfile();
        if (userData) {
          setOnboardingData(userData);
        }

        // Same source as the Overview page: days with a saved answer
        const stamps = (await getUserAnswers()).map((a) => a.timestamp);
        setStreakData({
          currentStreak: computeStreak(stamps),
          longestStreak: computeLongestStreak(stamps),
        });

        // Fetch domain analytics
        const analytics = await getDomainAnalytics();
        setDomainAnalytics(analytics);

        // Fetch recent sessions
        const userSessions = await getUserSessions();
        setSessions(userSessions.slice(0, 5)); // Last 5 sessions
      } catch (error) {
        console.error("Error fetching onboarding data:", error);
      } finally {
        setLoadingProfile(false);
      }
    };
    if (authReady) fetchOnboardingData();
  }, [authReady]);

  const handleLogout = async () => {
    try {
      if (auth) await signOut(auth);
      router.push("/");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handlePhotoUpload = async (file: File) => {
    if (!auth?.currentUser || !storage) return;

    // Validate file type and size
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      // 5MB limit
      toast.error("File size must be less than 5 MB.");
      return;
    }

    setUploadingPhoto(true);
    try {
      const user = auth.currentUser;
      const fileRef = ref(
        storage,
        `avatars/${user.uid}/${Date.now()}_${file.name}`,
      );

      await uploadBytes(fileRef, file);
      const downloadURL = await getDownloadURL(fileRef);

      await updateProfile(user, { photoURL: downloadURL });
      setUserPhotoURL(downloadURL);

      // Also update Firestore user document via API
      await updateUserProfile({ photoURL: downloadURL });
      toast.success("Profile photo updated.");
    } catch (error) {
      console.error("Error uploading photo:", error);
      toast.error("Failed to upload photo. Please try again.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveName = async (newName: string) => {
    if (!auth?.currentUser) throw new Error("Not authenticated");
    const name = newName.trim().replace(/\s+/g, " ");
    if (!name) throw new Error("Enter your name.");
    if (name.length > 60) throw new Error("Use 60 characters or fewer.");
    await updateUserProfile({ name });
    await updateProfile(auth.currentUser, { displayName: name });
    setUserName(name);
  };

  const handleSaveInstitution = async (newSchool: string) => {
    if (!auth?.currentUser) throw new Error("Not authenticated");
    await updateUserProfile({ school: newSchool });
    setOnboardingData((prev: any) => ({ ...prev, school: newSchool }));
  };

  const handleSaveRole = async (newRole: string) => {
    if (!auth?.currentUser) throw new Error("Not authenticated");
    await updateUserProfile({ role: newRole.toLowerCase() });
    setOnboardingData((prev: any) => ({
      ...prev,
      role: newRole.toLowerCase(),
    }));
  };

  const handleSaveGraduationYear = async (newYear: string) => {
    if (!auth?.currentUser) throw new Error("Not authenticated");
    const year = newYear.trim();
    if (!/^20[0-4]\d$/.test(year)) throw new Error("Enter a year, like 2027.");
    await updateUserProfile({ graduationYear: year });
    setOnboardingData((prev: any) => ({ ...prev, graduationYear: year }));
  };

  const handleSaveTopScore = async (newScore: string) => {
    if (!auth?.currentUser) throw new Error("Not authenticated");
    const parsed = parseSatScore(newScore);
    if (parsed === undefined) {
      throw new Error("Enter an SAT score from 400 to 1600, like 1350.");
    }
    await updateUserProfile({ bestTotalScore: parsed });
    setOnboardingData((prev: any) => ({
      ...prev,
      bestTotalScore: parsed,
    }));
  };

  const handleSaveTargetScore = async (newScore: string) => {
    if (!auth?.currentUser) throw new Error("Not authenticated");
    const parsed = parseSatScore(newScore);
    if (parsed === undefined) {
      throw new Error("Enter a target score from 400 to 1600, like 1450.");
    }
    await updateUserProfile({ goalScore: parsed });
    setOnboardingData((prev: any) => ({
      ...prev,
      goalScore: parsed,
    }));
  };

  const handleEmailUpdate = async (newEmail: string) => {
    if (!auth?.currentUser) throw new Error("Not authenticated");
    const trimmed = newEmail.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
      throw new Error("Enter an email address, like you@example.com.");
    }
    try {
      // The address changes only once the link in the new inbox is opened.
      await verifyBeforeUpdateEmail(auth.currentUser, trimmed);
    } catch (error) {
      console.error("Email update error:", error);
      throw new Error(authErrorMessage(error, "Couldn't change your email. Please try again."));
    }
    toast.success(`Link sent to ${trimmed}. Open it, then sign in with the new email.`);
  };

  /** Shows a short message once a value is saved; errors stay in the sheet. */
  const saved = (save: (value: string) => Promise<void>) => async (value: string) => {
    await save(value);
    toast.success("Saved");
  };

  const handleDownloadData = async () => {
    if (!auth?.currentUser) return;
    try {
      // Full export from the server: profile, progress, stats, bookmarks,
      // sessions and reports (previously only profile + progress).
      const token = await auth.currentUser.getIdToken();
      const response = await fetch("/api/user/export", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.error || "Export failed");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `moriprep-data-${auth.currentUser.uid}-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Your data export has started.");
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Failed to download data. Please try again.");
    }
  };

  const handleDeleteAccount = async () => {
    if (!auth?.currentUser || !db) throw new Error("Not authenticated");
    try {
      // The server deletes every stored record and then the auth user, so a
      // failure can't leave a half-deleted account behind.
      const token = await auth.currentUser.getIdToken(true);
      const response = await fetch("/api/user/account", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw Object.assign(new Error("Failed to delete account."), {
          code:
            body?.error === "requires-recent-login"
              ? "auth/requires-recent-login"
              : undefined,
        });
      }
      await signOut(auth).catch(() => {});
      toast.success("Your account has been deleted.");
      router.push("/");
    } catch (error: any) {
      console.error("Delete account error:", error);
      throw new Error(
        error?.code === "auth/requires-recent-login"
          ? "For your safety, log out and sign back in, then try again."
          : "Couldn't delete your account. Please try again.",
      );
    }
  };

  return (
    <div className="min-h-screen w-full bg-white text-[#111827] font-sans selection:bg-gray-200 selection:text-black flex flex-col items-center">
      {/* Top Navigation (Preserved exactly as requested) */}
      <div className="w-full bg-white/80 backdrop-blur-xl flex justify-center sticky top-0 z-50 border-b border-black/5">
        <div className="w-full max-w-[1088px] px-4 sm:px-8 py-3 flex justify-between items-center">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="flex items-center gap-1.5 text-[17px] font-medium text-[#6e6e73] hover:text-[#2c2c2e] active:scale-[0.96] transition-[color,transform] duration-150"
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <Link
            href="/"
            className="flex items-center h-6 hover:opacity-70 transition-opacity"
          >
            <img
              src="/morin.svg"
              alt="Mori Prep"
              className="h-full w-auto object-contain opacity-80"
            />
          </Link>
        </div>
      </div>

      <div className="w-full max-w-[1088px] px-4 sm:px-8 pt-8 min-[56.25rem]:pt-16 pb-24 flex-1">
        <AnimatePresence mode="wait">
          {loadingProfile ? (
            <motion.div
              key="profile-skeleton"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <SkeletonLayout />
            </motion.div>
          ) : (
            <motion.div
              key="profile-content"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col"
            >
              <AccountView
                name={userName}
                email={userEmail}
                photoURL={userPhotoURL}
                joined={userCreatedDate}
                uploadingPhoto={uploadingPhoto}
                onPhoto={handlePhotoUpload}
                profile={onboardingData ?? {}}
                streak={streakData}
                domains={domainAnalytics}
                sessions={sessions}
                onSave={{
                  name: saved(handleSaveName),
                  email: handleEmailUpdate,
                  school: saved(handleSaveInstitution),
                  role: saved(handleSaveRole),
                  graduationYear: saved(handleSaveGraduationYear),
                  bestTotalScore: saved(handleSaveTopScore),
                  goalScore: saved(handleSaveTargetScore),
                }}
                onLogout={handleLogout}
                onDownload={handleDownloadData}
                onDelete={handleDeleteAccount}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
