"use client";

import {
  ParentLinkSetting,
  WeeklyEmailSetting,
} from "@/components/account/sharing-settings";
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
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

/** An SAT total: 400-1600 in steps of 10. Empty clears it (null); anything else is undefined. */
function parseSatScore(raw: string): number | null | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d{3,4}$/.test(trimmed)) return undefined;
  const n = Number(trimmed);
  return n >= 400 && n <= 1600 && n % 10 === 0 ? n : undefined;
}

// --- Reusable UI Components for the New Layout ---

const SettingsSection = ({
  title,
  description,
  children,
  isLast = false,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  isLast?: boolean;
}) => (
  <div className={`py-8 ${!isLast ? "border-b border-gray-200/70" : ""}`}>
    <div className="max-w-2xl">
      <h3 className="text-[15px] font-semibold text-[#111827] mb-1">{title}</h3>
      <p className="text-[14px] text-gray-500 mb-5">{description}</p>
      {children}
    </div>
  </div>
);

const StaticInput = ({
  value,
}: {
  value: string | number | null | undefined;
}) => (
  <div className="bg-[#f3f4f6] text-[#111827] text-[14px] px-4 py-2.5 rounded-lg w-full max-w-md font-medium h-10 flex items-center">
    {value || "Not provided"}
  </div>
);

const EditableInput = ({
  value,
  onSave,
  label,
}: {
  value: string | number | null | undefined;
  onSave: (newValue: string) => Promise<void>;
  label?: string;
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(String(value ?? ""));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setEditValue(String(value ?? ""));
    }
  }, [value, isEditing]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(editValue);
      setIsEditing(false);
      toast.success("Saved.");
    } catch (error) {
      console.error("Error saving:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to save. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditValue(String(value ?? ""));
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-2 w-full max-w-md">
        <input
          type="text"
          aria-label={label || "Edit value"}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSave();
            if (e.key === "Escape") handleCancel();
          }}
          className="flex-1 bg-white border border-gray-300 text-[#111827] text-[14px] px-4 py-2.5 rounded-lg font-medium h-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus:border-gray-500"
          autoFocus
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="h-10 px-4 py-2 bg-[#111827] text-white rounded-lg text-[14px] font-medium hover:bg-gray-800 active:scale-[0.96] disabled:opacity-50 transition-[background-color,transform] duration-150"
        >
          {isSaving ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={handleCancel}
          disabled={isSaving}
          className="h-10 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-[14px] font-medium hover:bg-gray-50 active:scale-[0.96] disabled:opacity-50 transition-[background-color,transform] duration-150"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 w-full max-w-md">
      <StaticInput value={value} />
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className="h-10 px-4 py-2 bg-white border border-gray-200 hover:bg-gray-50 active:scale-[0.96] rounded-lg text-[14px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-[background-color,transform] duration-150 whitespace-nowrap"
      >
        Edit
      </button>
    </div>
  );
};

const SkeletonLayout = () => (
  <div className="w-full flex flex-col pt-8">
    <div className="h-10 bg-gray-200 rounded-md w-48 mb-8 shimmer" />
    <div className="flex gap-6 mb-8 border-b border-gray-200/70 pb-3">
      <div className="h-5 bg-gray-200 rounded w-16 shimmer" />
      <div className="h-5 bg-gray-200 rounded w-24 shimmer" />
      <div className="h-5 bg-gray-200 rounded w-16 shimmer" />
    </div>
    <div className="py-8 border-b border-gray-200/70">
      <div className="h-5 bg-gray-200 rounded w-24 mb-2 shimmer" />
      <div className="h-4 bg-gray-200 rounded w-64 mb-6 shimmer" />
      <div className="w-24 h-24 bg-gray-200 rounded-2xl shimmer" />
    </div>
    <div className="py-8 border-b border-gray-200/70">
      <div className="h-5 bg-gray-200 rounded w-32 mb-2 shimmer" />
      <div className="h-4 bg-gray-200 rounded w-72 mb-6 shimmer" />
      <div className="h-10 bg-gray-200 rounded-lg max-w-md shimmer" />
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New feature states
  const [streakData, setStreakData] = useState<{
    currentStreak: number;
    longestStreak: number;
  } | null>(null);
  const [domainAnalytics, setDomainAnalytics] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);

  // Active tab state
  const [activeTab, setActiveTab] = useState("Account");
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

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

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth?.currentUser || !storage) return;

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
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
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
    await updateUserProfile({ graduationYear: newYear });
    setOnboardingData((prev: any) => ({ ...prev, graduationYear: newYear }));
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

  const handleEmailUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pendingEmail.trim();
    if (!trimmed || !auth?.currentUser) return;
    setSavingEmail(true);
    try {
      // The address changes only once the link in the new inbox is opened.
      await verifyBeforeUpdateEmail(auth.currentUser, trimmed);
      setIsEditingEmail(false);
      setPendingEmail("");
      toast.success(
        `We sent a link to ${trimmed}. Open it to finish, then sign in with the new email.`,
      );
    } catch (error: any) {
      console.error("Email update error:", error);
      toast.error(authErrorMessage(error, "Couldn't change your email. Please try again."));
    } finally {
      setSavingEmail(false);
    }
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
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") {
      toast.error("Type DELETE to confirm account deletion.");
      return;
    }
    if (!auth?.currentUser || !db) return;

    setDeletingAccount(true);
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
      if (error?.code === "auth/requires-recent-login") {
        toast.error(
          "Please sign out and sign back in recently before deleting your account.",
        );
      } else {
        toast.error(
          error?.message || "Failed to delete account. Please try again.",
        );
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleFAQ = () => {
    router.push("/#faq");
  };

  const handleContactSupport = () => {
    window.location.href = "mailto:support@moriprep.xyz";
  };

  const handleReportBug = () => {
    const subject = encodeURIComponent("Bug Report - Mori Prep");
    const body = encodeURIComponent(
      "Please describe the bug you encountered:\n\n" +
        "Steps to reproduce:\n\n" +
        "Expected behavior:\n\n" +
        "Actual behavior:\n\n",
    );
    window.location.href = `mailto:support@moriprep.xyz?subject=${subject}&body=${body}`;
  };

  const handleFeatureRequest = () => {
    const subject = encodeURIComponent("Feature Request - Mori Prep");
    const body = encodeURIComponent(
      "Please describe the feature you'd like to see:\n\n" +
        "Why would this feature be useful?\n\n",
    );
    window.location.href = `mailto:support@moriprep.xyz?subject=${subject}&body=${body}`;
  };

  const tabs = [
    "Account",
    "Stats & Progress",
    "Data & Privacy",
    "Help & Support",
  ];

  return (
    <div className="min-h-screen w-full bg-[#fafafa] sm:bg-white text-[#111827] font-sans selection:bg-gray-200 selection:text-black flex flex-col items-center">
      {/* Top Navigation (Preserved exactly as requested) */}
      <div className="w-full bg-white/80 backdrop-blur-xl flex justify-center sticky top-0 z-50 border-b border-black/5">
        <div className="w-full max-w-3xl px-2 py-3 flex justify-between items-center">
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

      <div className="w-full max-w-[800px] px-4 sm:px-10 pt-10 pb-24 flex-1">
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
              {/* Header */}
              <h1 className="text-[32px] font-semibold tracking-tight text-[#111827] mb-8">
                Account
              </h1>

              {/* Tabs */}
              <div className="flex gap-6 border-b border-gray-200/70 mb-2 overflow-x-auto [&::-webkit-scrollbar]:hidden -mx-6 px-6 sm:mx-0 sm:px-0">
                {tabs.map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`pb-3 px-2 py-2 text-[14px] font-medium transition-colors relative whitespace-nowrap ${
                      activeTab === tab
                        ? "text-[#111827]"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    {tab}
                    {activeTab === tab && (
                      <motion.div
                        layoutId="activeTabIndicator"
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#111827]"
                      />
                    )}
                  </button>
                ))}
              </div>

              {/* Content Sections */}
              <div className="flex flex-col">
                {/* Account Tab */}
                {activeTab === "Account" && (
                  <>
                    <SettingsSection
                      title="Avatar"
                      description="Choose how your profile is displayed."
                    >
                      <div className="flex flex-col gap-3">
                        <div className="relative w-24 h-24 rounded-2xl overflow-hidden shadow-sm bg-[#111827] flex items-center justify-center group">
                          {userPhotoURL ? (
                            <img
                              src={userPhotoURL}
                              alt="Profile"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-white text-3xl font-medium tracking-tight">
                              {userName
                                ? userName.substring(0, 2).toUpperCase()
                                : "U"}
                            </span>
                          )}

                          {/* Upload Badge */}
                          <motion.button
                            type="button"
                            aria-label="Upload profile photo"
                            onClick={handleUploadClick}
                            disabled={uploadingPhoto}
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.96 }}
                            className="absolute bottom-1.5 right-1.5 w-7 h-7 bg-white rounded-full flex items-center justify-center shadow-md text-gray-700 hover:text-black disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            <AnimatePresence mode="wait">
                              {uploadingPhoto ? (
                                <motion.svg
                                  key="loading"
                                  initial={{ opacity: 0, scale: 0.5 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.5 }}
                                  className="animate-spin"
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                                </motion.svg>
                              ) : (
                                <motion.svg
                                  key="upload"
                                  initial={{ opacity: 0, scale: 0.5 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.5 }}
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                  <polyline points="17 8 12 3 7 8" />
                                  <line x1="12" y1="3" x2="12" y2="15" />
                                </motion.svg>
                              )}
                            </AnimatePresence>
                          </motion.button>
                        </div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                        <p className="text-[13px] text-gray-500">
                          We recommend a size of at least 256x256 px. Max 5MB.
                        </p>
                      </div>
                    </SettingsSection>

                    <SettingsSection
                      title="Account Name"
                      description="Shown on the leaderboard and on your account."
                    >
                      <EditableInput label="Account Name" value={userName} onSave={handleSaveName} />
                    </SettingsSection>

                    <SettingsSection
                      title="Account Email"
                      description="Manage the email you use to sign in and receive updates."
                    >
                      {isEditingEmail ? (
                        <form
                          onSubmit={handleEmailUpdate}
                          className="flex flex-wrap items-center gap-2 w-full max-w-md"
                        >
                          <input
                            type="email"
                            aria-label="New email address"
                            required
                            autoFocus
                            value={pendingEmail}
                            onChange={(e) => setPendingEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="flex-1 min-w-[200px] bg-white border border-gray-300 text-[#111827] text-[14px] px-4 py-2.5 rounded-lg font-medium h-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus:border-gray-500"
                          />
                          <button
                            type="submit"
                            disabled={savingEmail}
                            className="h-10 px-4 py-2 bg-[#111827] text-white rounded-lg text-[14px] font-medium hover:bg-gray-800 active:scale-[0.96] disabled:opacity-50 transition-[background-color,transform] duration-150"
                          >
                            {savingEmail ? "Saving…" : "Save"}
                          </button>
                          <button
                            type="button"
                            disabled={savingEmail}
                            onClick={() => {
                              setIsEditingEmail(false);
                              setPendingEmail("");
                            }}
                            className="h-10 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg text-[14px] font-medium hover:bg-gray-50 active:scale-[0.96] disabled:opacity-50 transition-[background-color,transform] duration-150"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center gap-3">
                          <StaticInput value={userEmail} />
                          <button
                            type="button"
                            onClick={() => {
                              setPendingEmail(userEmail ?? "");
                              setIsEditingEmail(true);
                            }}
                            className="h-10 px-4 py-2 bg-white border border-gray-200 hover:bg-gray-50 active:scale-[0.96] rounded-lg text-[14px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-[background-color,transform] duration-150 whitespace-nowrap"
                          >
                            Update
                          </button>
                        </div>
                      )}
                    </SettingsSection>

                    {onboardingData?.school && (
                      <SettingsSection
                        title="Institution"
                        description="The primary school or institution you are currently attending."
                      >
                        <EditableInput
                          label="Institution"
                          value={onboardingData.school}
                          onSave={handleSaveInstitution}
                        />
                      </SettingsSection>
                    )}

                    {(onboardingData?.role ||
                      onboardingData?.graduationYear) && (
                      <SettingsSection
                        title="Academic Details"
                        description="Your current academic status and expected graduation."
                      >
                        <div className="flex flex-col sm:flex-row gap-4 max-w-md">
                          <div className="flex-1">
                            <label className="text-[12px] font-medium text-gray-500 mb-1.5 block ml-1">
                              Role
                            </label>
                            <EditableInput
                              label="Role"
                              value={
                                onboardingData.role
                                  ? onboardingData.role
                                      .charAt(0)
                                      .toUpperCase() +
                                    onboardingData.role.slice(1)
                                  : null
                              }
                              onSave={handleSaveRole}
                            />
                          </div>
                          <div className="flex-[2]">
                            <label className="text-[12px] font-medium text-gray-500 mb-1.5 block ml-1">
                              Graduation Year
                            </label>
                            <EditableInput
                              label="Graduation Year"
                              value={onboardingData.graduationYear}
                              onSave={handleSaveGraduationYear}
                            />
                          </div>
                        </div>
                      </SettingsSection>
                    )}

                    {(onboardingData?.bestTotalScore ||
                      onboardingData?.goalScore) && (
                      <SettingsSection
                        title="Test Scores"
                        description="Your current standing and target goals for standardized testing."
                      >
                        <div className="flex flex-col sm:flex-row gap-4 max-w-md">
                          <div className="flex-1">
                            <label className="text-[12px] font-medium text-gray-500 mb-1.5 block ml-1">
                              Top Score
                            </label>
                            <EditableInput
                              label="Top Score"
                              value={onboardingData.bestTotalScore}
                              onSave={handleSaveTopScore}
                            />
                          </div>
                          <div className="flex-1">
                            <label className="text-[12px] font-medium text-gray-500 mb-1.5 block ml-1">
                              Target Score
                            </label>
                            <EditableInput
                              label="Target Score"
                              value={onboardingData.goalScore}
                              onSave={handleSaveTargetScore}
                            />
                          </div>
                        </div>
                      </SettingsSection>
                    )}

                    <SettingsSection
                      title="Session Management"
                      description="Log out of your account on this device."
                      isLast={true}
                    >
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="h-10 px-5 py-2 bg-white border border-red-200 hover:border-red-300 hover:bg-red-50 active:scale-[0.96] text-red-600 rounded-lg text-[14px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-[background-color,border-color,transform] duration-150"
                      >
                        Log out
                      </button>
                    </SettingsSection>
                  </>
                )}

                {/* Stats & Progress Tab */}
                {activeTab === "Stats & Progress" && (
                  <div className="flex flex-col">
                    <SettingsSection
                      title="Study Streak"
                      description="Track your consistency with daily practice."
                    >
                      <div className="flex items-center gap-6">
                        <div className="text-center">
                          <div className="text-3xl font-bold tabular-nums text-[#111827]">
                            {streakData?.currentStreak || 0}
                          </div>
                          <div className="text-[13px] text-gray-500 mt-1">
                            Current Streak
                          </div>
                        </div>
                        <div className="w-px h-12 bg-gray-200"></div>
                        <div className="text-center">
                          <div className="text-3xl font-bold tabular-nums text-[#111827]">
                            {streakData?.longestStreak || 0}
                          </div>
                          <div className="text-[13px] text-gray-500 mt-1">
                            Longest Streak
                          </div>
                        </div>
                      </div>
                    </SettingsSection>

                    <SettingsSection
                      title="Domain Analytics"
                      description="Time spent and performance by subject domain."
                    >
                      <div className="space-y-3 max-w-md">
                        {domainAnalytics.length > 0 ? (
                          domainAnalytics
                            .slice(0, 5)
                            .map((domain: any, index: number) => (
                              <div
                                key={index}
                                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                              >
                                <div>
                                  <div className="text-[14px] font-medium text-[#111827]">
                                    {domain.domain}
                                  </div>
                                  <div className="text-[12px] text-gray-500">
                                    {Math.round(domain.accuracy)}% accuracy
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-[14px] font-medium text-[#111827]">
                                    {Math.round(domain.totalTime / 60000)}m
                                  </div>
                                  <div className="text-[12px] text-gray-500">
                                    {domain.questionsAnswered} questions
                                  </div>
                                </div>
                              </div>
                            ))
                        ) : (
                          <div className="text-[14px] text-gray-500">
                            No data yet
                          </div>
                        )}
                      </div>
                    </SettingsSection>

                    <SettingsSection
                      title="Recent Sessions"
                      description="Your last 5 study sessions."
                      isLast={true}
                    >
                      <div className="space-y-3 max-w-md">
                        {sessions.length > 0 ? (
                          sessions.map((session: any, index: number) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                            >
                              <div>
                                <div className="text-[14px] font-medium text-[#111827]">
                                  {new Date(
                                    session.startTime,
                                  ).toLocaleDateString()}
                                </div>
                                <div className="text-[12px] text-gray-500">
                                  {session.questionsAttempted} questions
                                </div>
                              </div>
                              <div className="text-[14px] font-medium text-[#111827]">
                                {Math.round(session.duration / 60000)}m
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-[14px] text-gray-500">
                            No sessions yet
                          </div>
                        )}
                      </div>
                    </SettingsSection>
                  </div>
                )}

                {/* Data & Privacy Tab */}
                {activeTab === "Data & Privacy" && (
                  <div className="flex flex-col">
                    <SettingsSection
                      title="Weekly Email"
                      description="Questions done, weakest topic and days until your test."
                    >
                      <WeeklyEmailSetting />
                    </SettingsSection>

                    <SettingsSection
                      title="Parent Link"
                      description="A private page that shows a parent how your week went."
                    >
                      <ParentLinkSetting />
                    </SettingsSection>

                    <SettingsSection
                      title="Download Your Data"
                      description="Get a copy of all your practice data and progress."
                    >
                      <button
                        onClick={handleDownloadData}
                        className="h-10 px-5 py-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-[14px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors"
                      >
                        Download Data
                      </button>
                    </SettingsSection>

                    <SettingsSection
                      title="Delete Account"
                      description="Permanently delete your account and all associated data."
                    >
                      {showDeleteConfirm ? (
                        <div className="max-w-md rounded-xl border border-red-200 bg-red-50/50 p-4 space-y-3">
                          <p className="text-[13.5px] font-medium text-red-900">
                            This permanently deletes your account and practice history. Type{" "}
                            <span className="font-mono font-semibold">DELETE</span> to confirm.
                          </p>
                          <input
                            type="text"
                            aria-label="Type DELETE to confirm account deletion"
                            value={deleteConfirmText}
                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                            placeholder="Type DELETE"
                            className="w-full bg-white border border-red-200 text-[#111827] text-[14px] px-3.5 py-2 rounded-lg font-medium h-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleDeleteAccount}
                              disabled={
                                deletingAccount ||
                                deleteConfirmText.trim().toUpperCase() !== "DELETE"
                              }
                              className="h-9 px-4 bg-red-600 text-white rounded-lg text-[13.5px] font-medium hover:bg-red-700 active:scale-[0.96] disabled:opacity-50 transition-[background-color,transform] duration-150"
                            >
                              {deletingAccount ? "Deleting…" : "Confirm deletion"}
                            </button>
                            <button
                              type="button"
                              disabled={deletingAccount}
                              onClick={() => {
                                setShowDeleteConfirm(false);
                                setDeleteConfirmText("");
                              }}
                              className="h-9 px-4 bg-white border border-gray-200 text-gray-700 rounded-lg text-[13.5px] font-medium hover:bg-gray-50 active:scale-[0.96] transition-[background-color,transform] duration-150"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(true)}
                          className="h-10 px-5 py-2 bg-white border border-red-200 hover:border-red-300 hover:bg-red-50 active:scale-[0.96] text-red-600 rounded-lg text-[14px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-[background-color,border-color,transform] duration-150"
                        >
                          Delete Account
                        </button>
                      )}
                    </SettingsSection>

                    <SettingsSection
                      title="Privacy Settings"
                      description="Manage your privacy preferences."
                      isLast={true}
                    >
                      <StaticInput value="Standard privacy settings" />
                    </SettingsSection>
                  </div>
                )}

                {/* Help & Support Tab */}
                {activeTab === "Help & Support" && (
                  <div className="flex flex-col">
                    <SettingsSection
                      title="FAQ"
                      description="Find answers to commonly asked questions."
                    >
                      <button
                        onClick={handleFAQ}
                        className="h-10 px-5 py-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-[14px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors"
                      >
                        View FAQ
                      </button>
                    </SettingsSection>

                    <SettingsSection
                      title="Contact Support"
                      description="Get help from our support team."
                    >
                      <button
                        onClick={handleContactSupport}
                        className="h-10 px-5 py-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-[14px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors"
                      >
                        Contact Support
                      </button>
                    </SettingsSection>

                    <SettingsSection
                      title="Report a Bug"
                      description="Let us know if something isn't working right."
                    >
                      <button
                        onClick={handleReportBug}
                        className="h-10 px-5 py-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-[14px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors"
                      >
                        Report Bug
                      </button>
                    </SettingsSection>

                    <SettingsSection
                      title="Feature Requests"
                      description="Suggest new features or improvements."
                      isLast={true}
                    >
                      <button
                        onClick={handleFeatureRequest}
                        className="h-10 px-5 py-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-[14px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors"
                      >
                        Submit Request
                      </button>
                    </SettingsSection>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
