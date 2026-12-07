import { tsToIso, type FirestoreApi } from "./firestore-shared";

export interface UserProfile {
  createdAt: string | null;
  bio: string;
}

const userDoc = (api: FirestoreApi, uid: string) => api.doc("users", uid);

function newUserDoc(
  api: FirestoreApi,
  uid: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    uid,
    email: "",
    displayName: "",
    photoURL: null,
    createdAt: api.serverTimestamp(),
    likedPostIds: [],
    ...extra,
  };
}

export async function ensureUserProfileCore(
  api: FirestoreApi,
  user: { uid: string },
): Promise<void> {
  const ref = userDoc(api, user.uid);
  const snap = await api.getDoc(ref);

  if (!snap.exists) {
    // Only server-derived state is stored. Sign-in metadata (email,
    // displayName, photoURL, account creation time) arrives from the client and
    // is therefore unverified; nothing reads it, so it is not persisted.
    // `createdAt` is the first time this server saw the account, which is the
    // only value the server can vouch for. `likedPostIds` is created lazily by
    // the like paths, so a concurrent first like is never clobbered here.
    await api.setDoc(ref, { uid: user.uid, createdAt: api.serverTimestamp() }, { merge: true });
  }
}

export async function getUserLikedIdsCore(api: FirestoreApi, uid: string): Promise<string[]> {
  const snap = await api.getDoc(userDoc(api, uid));
  if (!snap.exists) return [];
  const liked = snap.data().likedPostIds;
  return Array.isArray(liked) ? (liked as string[]) : [];
}

export async function toggleUserLikeCore(
  api: FirestoreApi,
  uid: string,
  posterId: string,
): Promise<{ added: boolean }> {
  const ref = userDoc(api, uid);
  const snap = await api.getDoc(ref);

  if (!snap.exists) {
    await api.setDoc(ref, newUserDoc(api, uid, { likedPostIds: [posterId] }));
    await adjustPosterLikeCount(api, posterId, 1);
    return { added: true };
  }

  const liked: string[] = Array.isArray(snap.data().likedPostIds)
    ? (snap.data().likedPostIds as string[])
    : [];
  const isLiked = liked.includes(posterId);

  if (isLiked) {
    await api.updateDoc(ref, { likedPostIds: api.arrayRemove(posterId) });
    await adjustPosterLikeCount(api, posterId, -1);
    return { added: false };
  }
  await api.updateDoc(ref, { likedPostIds: api.arrayUnion(posterId) });
  await adjustPosterLikeCount(api, posterId, 1);
  return { added: true };
}

export async function getUserProfileCore(api: FirestoreApi, uid: string): Promise<UserProfile> {
  const snap = await api.getDoc(userDoc(api, uid));
  if (!snap.exists) return { createdAt: null, bio: "" };
  const data = snap.data();
  return {
    createdAt: tsToIso(data.createdAt),
    bio: typeof data.bio === "string" ? data.bio : "",
  };
}

export const MAX_BIO_LENGTH = 280;

export async function updateBioCore(api: FirestoreApi, uid: string, bio: string): Promise<void> {
  const ref = userDoc(api, uid);
  const snap = await api.getDoc(ref);
  // The client caps the textarea, but that is not an enforcement boundary: a
  // direct RPC call can send any length. Bound it server-side before the write.
  const trimmed = bio.slice(0, MAX_BIO_LENGTH);

  if (!snap.exists) {
    await api.setDoc(ref, newUserDoc(api, uid, { bio: trimmed }));
  } else {
    await api.updateDoc(ref, { bio: trimmed });
  }
}

export async function mergeLikedPostersCore(
  api: FirestoreApi,
  uid: string,
  posterIds: string[],
): Promise<void> {
  if (posterIds.length === 0) return;

  const ref = userDoc(api, uid);
  const snap = await api.getDoc(ref);

  // `data()` is undefined for a missing document, so the existence check must
  // come first — a brand-new user could otherwise crash the merge.
  const existing: string[] =
    snap.exists && Array.isArray(snap.data().likedPostIds)
      ? (snap.data().likedPostIds as string[])
      : [];
  const merged = [...new Set([...existing, ...posterIds])];

  if (!snap.exists) {
    await api.setDoc(ref, newUserDoc(api, uid, { likedPostIds: merged }));
  } else {
    await api.updateDoc(ref, { likedPostIds: merged });
  }

  // Backfill global counts for newly-merged pins (best-effort).
  const fresh = merged.filter((id) => !existing.includes(id)).slice(0, 200);
  for (const id of fresh) {
    await adjustPosterLikeCount(api, id, 1);
  }
}

/**
 * Global like counts for /trending. Stored in public `poster_stats/{id}`
 * so the trending page never reads private user docs. Best-effort: stats
 * failures never fail the pin itself.
 */
const statsDoc = (api: FirestoreApi, posterId: string) => api.doc("poster_stats", posterId);

async function adjustPosterLikeCount(
  api: FirestoreApi,
  posterId: string,
  delta: 1 | -1,
): Promise<void> {
  try {
    const ref = statsDoc(api, posterId);
    const snap = await api.getDoc(ref);
    const current = snap.exists ? Number(snap.data().likeCount || 0) : 0;
    const next = Math.max(0, (Number.isFinite(current) ? current : 0) + delta);
    if (!snap.exists) {
      await api.setDoc(ref, { likeCount: next, updatedAt: api.serverTimestamp() });
    } else {
      await api.updateDoc(ref, { likeCount: next, updatedAt: api.serverTimestamp() });
    }
  } catch (err) {
    console.error("Failed to update poster like count:", err);
  }
}

/** Batch-read public like counts. Missing docs resolve to 0. */
export async function getPosterLikeCountsCore(
  api: FirestoreApi,
  posterIds: string[],
): Promise<Record<string, number>> {
  const ids = [...new Set(posterIds)].slice(0, 200);
  const entries = await Promise.all(
    ids.map(async (id) => {
      try {
        const snap = await api.getDoc(statsDoc(api, id));
        const n = snap.exists ? Number(snap.data().likeCount || 0) : 0;
        return [id, Number.isFinite(n) && n > 0 ? n : 0] as const;
      } catch {
        return [id, 0] as const;
      }
    }),
  );
  return Object.fromEntries(entries);
}
