import { getAdminApp, verifyIdToken } from "@/lib/auth/server";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const LEADERBOARD_LIMIT = 100;

type RankedStats = {
  userId: string;
  correctAnswers: number;
  totalQuestions: number;
  accuracy: number;
  rank: number;
};

type LeaderboardRecord = {
  correctAnswers: number;
  totalQuestions: number;
  accuracy: number;
  rank: number;
  name: string;
  photoURL: string | null;
  isCurrentUser: boolean;
};

function toCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : 0;
}

function publicPhotoUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;

  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function rankByCorrectAnswers(records: Omit<RankedStats, "rank">[]) {
  const sorted = [...records].sort(
    (a, b) =>
      b.correctAnswers - a.correctAnswers ||
      b.accuracy - a.accuracy ||
      b.totalQuestions - a.totalQuestions ||
      a.userId.localeCompare(b.userId),
  );

  let rank = 0;
  let previousCorrectAnswers: number | null = null;

  return sorted.map((record, index) => {
    if (record.correctAnswers !== previousCorrectAnswers) {
      rank = index + 1;
      previousCorrectAnswers = record.correctAnswers;
    }

    return { ...record, rank };
  });
}

export async function GET(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");
    let currentUserId: string | null = null;

    if (authorization) {
      if (!authorization.startsWith("Bearer ")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const decodedToken = await verifyIdToken(authorization.slice(7));
      if (!decodedToken) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      currentUserId = decodedToken.uid;
    }

    const firestore = getFirestore(getAdminApp());
    const statsCollection = firestore.collection("userStats");
    const [statsSnapshot, participantsSnapshot] = await Promise.all([
      statsCollection
        .orderBy("correctAnswers", "desc")
        .limit(LEADERBOARD_LIMIT)
        .get(),
      statsCollection.count().get(),
    ]);

    const stats = statsSnapshot.docs
      .map((snapshot) => {
        const data = snapshot.data();
        const totalQuestions = toCount(data.totalQuestions);
        const correctAnswers = Math.min(
          toCount(data.correctAnswers),
          totalQuestions,
        );

        return {
          userId: snapshot.id,
          correctAnswers,
          totalQuestions,
          accuracy:
            totalQuestions > 0
              ? Math.round((correctAnswers / totalQuestions) * 100)
              : 0,
        };
      })
      .filter((record) => record.totalQuestions > 0);

    const rankedStats = rankByCorrectAnswers(stats);
    const profilesCollection = firestore.collection("users");
    const profileSnapshots = rankedStats.length
      ? await firestore.getAll(
          ...rankedStats.map((record) => profilesCollection.doc(record.userId)),
        )
      : [];
    const profilesByUserId = new Map(
      profileSnapshots.map((snapshot) => [snapshot.id, snapshot.data() ?? {}]),
    );

    const profileName = (profile: Record<string, unknown>) =>
      [profile.name, profile.displayName, profile.username].find(
        (value): value is string =>
          typeof value === "string" && value.trim().length > 0,
      );

    // Most people never set a name on their profile (email signups aren't
    // asked for one), so fall back to the name on their sign-in account.
    const missing = rankedStats
      .filter((r) => !profileName(profilesByUserId.get(r.userId) ?? {}))
      .map((r) => ({ uid: r.userId }));
    const authNames = new Map<string, string>();
    if (missing.length) {
      try {
        const { users } = await getAuth(getAdminApp()).getUsers(missing);
        for (const u of users) {
          if (u.displayName?.trim()) authNames.set(u.uid, u.displayName.trim());
        }
      } catch (error) {
        console.error("Leaderboard: couldn't read sign-in names", error);
      }
    }

    const entries: LeaderboardRecord[] = rankedStats.map((record, index) => {
      const profile = profilesByUserId.get(record.userId) ?? {};
      const name =
        profileName(profile) ??
        authNames.get(record.userId) ??
        `Learner ${index + 1}`;
      const { userId, ...publicStats } = record;

      return {
        ...publicStats,
        name: name.trim().slice(0, 60),
        photoURL: publicPhotoUrl(profile.photoURL),
        isCurrentUser: userId === currentUserId,
      };
    });

    let currentUser: {
      rank: number;
      correctAnswers: number;
      totalQuestions: number;
      accuracy: number;
    } | null = null;

    if (currentUserId) {
      const currentStatsSnapshot = await statsCollection
        .doc(currentUserId)
        .get();
      if (currentStatsSnapshot.exists) {
        const data = currentStatsSnapshot.data() ?? {};
        const totalQuestions = toCount(data.totalQuestions);
        const correctAnswers = Math.min(
          toCount(data.correctAnswers),
          totalQuestions,
        );

        if (totalQuestions > 0) {
          const higherScores = await statsCollection
            .where("correctAnswers", ">", correctAnswers)
            .count()
            .get();
          currentUser = {
            rank: higherScores.data().count + 1,
            correctAnswers,
            totalQuestions,
            accuracy: Math.round((correctAnswers / totalQuestions) * 100),
          };
        }
      }
    }

    return NextResponse.json(
      {
        entries,
        participantCount: participantsSnapshot.data().count,
        currentUser,
        updatedAt: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    return NextResponse.json(
      { error: "Unable to load leaderboard right now." },
      { status: 500 },
    );
  }
}
