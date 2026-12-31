import { useCallback, useEffect, useMemo, useReducer } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { trackEvent } from "@/lib/events";
import { getAuthToken } from "@/lib/auth-token";
import { readStateIdle } from "@/lib/read-state";
import { COLLECTIONS_LOAD_ERROR, collectionsReducer } from "@/lib/collections-read-state";
import {
  type UserCollection,
  type CollectionVisibility,
  listMyCollections,
  listPublicCollections,
  createCollection,
  duplicateCollection,
  updateCollection,
  deleteCollection,
  addPosterToCollection,
  removePosterFromCollection,
} from "@/lib/collections";

// Lightweight cross-instance dedup: concurrent fetches for the same UID share a
// single in-flight request instead of each useCollections() instance firing one.
const inflightByUid = new Map<string, Promise<UserCollection[]>>();

function fetchMyCollections(uid: string, token: string): Promise<UserCollection[]> {
  const existing = inflightByUid.get(uid);
  if (existing) return existing;
  const request = listMyCollections({ data: { token } })
    .then((res) => {
      // Migrated server fns resolve { ok:false } instead of rejecting; treat
      // that exactly like the RPC failures this function always handled.
      if (!res.ok) throw new Error(res.error.message);
      return res.data;
    })
    .finally(() => {
      if (inflightByUid.get(uid) === request) inflightByUid.delete(uid);
    });
  inflightByUid.set(uid, request);
  return request;
}

export function useCollections({ enabled = true }: { enabled?: boolean } = {}) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(collectionsReducer, readStateIdle<UserCollection[]>([]));

  const collections = useMemo(() => state.data ?? [], [state.data]);
  const loading = state.loading;
  const error = state.error;

  const refresh = useCallback(async () => {
    if (!user) {
      dispatch({ type: "SUCCESS", data: [] });
      return;
    }
    // Avoid fetching while the consuming surface is closed (e.g. a dialog).
    if (!enabled) return;
    dispatch({ type: "START" });
    try {
      const token = await getAuthToken(user);
      if (!token) {
        dispatch({ type: "FAIL", error: COLLECTIONS_LOAD_ERROR });
        return;
      }
      const list = await fetchMyCollections(user.uid, token);
      dispatch({ type: "SUCCESS", data: list });
    } catch (err) {
      console.error("Failed to load collections:", err);
      // Preserve any existing collection list; surface the error.
      dispatch({ type: "FAIL", error: COLLECTIONS_LOAD_ERROR });
    }
  }, [user, enabled]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = useCallback(
    async (input: {
      name: string;
      description?: string;
      visibility?: CollectionVisibility;
      posterId?: string | null;
      posterIds?: string[];
    }) => {
      if (!user) {
        toast.error("Sign in to create a collection");
        return null;
      }
      try {
        const token = await getAuthToken(user);
        if (!token) {
          toast.error("Authentication required. Please sign in again.");
          return null;
        }
        const res = await createCollection({
          data: {
            token,
            ownerName: user.displayName,
            name: input.name,
            description: input.description,
            visibility: input.visibility,
            posterId: input.posterId,
            posterIds: input.posterIds,
          },
        });
        if (!res.ok) {
          toast.error(res.error.message);
          return null;
        }
        const col = res.data;
        trackEvent("create_collection", {
          seeded_pins: col.posterIds.length,
          visibility: col.visibility,
        });
        dispatch({
          type: "SET",
          data: [col, ...(state.data ?? []).filter((c) => c.id !== col.id)],
        });
        toast.success(`Created “${col.name}”`);
        return col;
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to create collection");
        return null;
      }
    },
    [user, state.data],
  );

  const update = useCallback(
    async (
      id: string,
      patch: {
        name?: string;
        description?: string;
        visibility?: CollectionVisibility;
        coverPosterId?: string | null;
        posterIds?: string[];
      },
    ) => {
      if (!user) return null;
      try {
        const token = await getAuthToken(user);
        if (!token) return null;
        const res = await updateCollection({
          data: { token, id, ...patch },
        });
        if (!res.ok) {
          toast.error(res.error.message);
          return null;
        }
        dispatch({
          type: "SET",
          data: (state.data ?? []).map((c) => (c.id === id ? res.data : c)),
        });
        return res.data;
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to update collection");
        return null;
      }
    },
    [user, state.data],
  );

  const remove = useCallback(
    async (id: string) => {
      if (!user) return false;
      try {
        const token = await getAuthToken(user);
        if (!token) return false;
        const res = await deleteCollection({ data: { token, id } });
        if (!res.ok) {
          toast.error(res.error.message);
          return false;
        }
        dispatch({
          type: "SET",
          data: (state.data ?? []).filter((c) => c.id !== id),
        });
        toast.success("Collection deleted");
        return true;
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to delete collection");
        return false;
      }
    },
    [user, state.data],
  );

  const addPoster = useCallback(
    async (collectionId: string, posterId: string) => {
      if (!user) {
        toast.error("Sign in to add to a collection");
        return null;
      }
      try {
        const token = await getAuthToken(user);
        if (!token) {
          toast.error("Authentication required. Please sign in again.");
          return null;
        }
        const res = await addPosterToCollection({
          data: { token, collectionId, posterId },
        });
        if (!res.ok) {
          toast.error(res.error.message);
          return null;
        }
        trackEvent("add_to_collection", { total_posters: res.data.posterIds.length });
        dispatch({
          type: "SET",
          data: (state.data ?? []).map((c) => (c.id === collectionId ? res.data : c)),
        });
        return res.data;
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to add poster");
        return null;
      }
    },
    [user, state.data],
  );

  const removePoster = useCallback(
    async (collectionId: string, posterId: string) => {
      if (!user) return null;
      try {
        const token = await getAuthToken(user);
        if (!token) return null;
        const res = await removePosterFromCollection({
          data: { token, collectionId, posterId },
        });
        if (!res.ok) {
          toast.error(res.error.message);
          return null;
        }
        dispatch({
          type: "SET",
          data: (state.data ?? []).map((c) => (c.id === collectionId ? res.data : c)),
        });
        return res.data;
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to remove poster");
        return null;
      }
    },
    [user, state.data],
  );

  const remix = useCallback(
    async (sourceId: string) => {
      if (!user) {
        toast.error("Sign in to remix this collection");
        return null;
      }
      try {
        const token = await getAuthToken(user);
        if (!token) {
          toast.error("Authentication required. Please sign in again.");
          return null;
        }
        const res = await duplicateCollection({
          data: { token, id: sourceId, ownerName: user.displayName },
        });
        if (!res.ok) {
          toast.error(res.error.message);
          return null;
        }
        trackEvent("remix_collection", { total_posters: res.data.posterIds.length });
        dispatch({
          type: "SET",
          data: [res.data, ...(state.data ?? []).filter((c) => c.id !== res.data.id)],
        });
        toast.success(`Remixed as “${res.data.name}”`);
        return res.data;
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to remix collection");
        return null;
      }
    },
    [user, state.data],
  );

  const isInCollection = useCallback(
    (collectionId: string, posterId: string) => {
      const col = collections.find((c) => c.id === collectionId);
      return col ? col.posterIds.includes(posterId) : false;
    },
    [collections],
  );

  return {
    collections,
    loading,
    error,
    refresh,
    retry: refresh,
    create,
    update,
    remove,
    addPoster,
    removePoster,
    remix,
    isInCollection,
  };
}

export async function fetchPublicCollections(limit = 100): Promise<UserCollection[]> {
  const res = await listPublicCollections({ data: { limit } });
  if (!res.ok) throw new Error(res.error.message);
  return res.data;
}
