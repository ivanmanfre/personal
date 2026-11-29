import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { toastError, toastSuccess } from "../lib/dashboardActions";
import type { CallClip, ClipStatus } from "../types/callClips";

function mapRow(row: any): CallClip {
  return {
    id: row.id,
    sourceRecordingId: row.source_recording_id,
    hookLine: row.hook_line || "",
    transcriptText: row.transcript_text || "",
    suggestedCaption: row.suggested_caption || "",
    postCopyLinkedIn: row.post_copy_linkedin,
    postCopyInstagram: row.post_copy_instagram,
    instagramCrossPost: row.instagram_cross_post ?? true,
    score: Number(row.score ?? 0),
    startTime: Number(row.start_time),
    endTime: Number(row.end_time),
    durationSeconds: Number(row.duration_seconds),
    anonymizationFlags: row.anonymization_flags || [],
    needsExplicitConsent: !!row.needs_explicit_consent,
    consentReceived: !!row.consent_received,
    layoutOverride: row.layout_override ?? null,
    status: row.status as ClipStatus,
    renderError: row.render_error,
    publishError: row.publish_error,
    videoUrl: row.video_url,
    linkedinPostUrl: row.linkedin_post_url,
    instagramPostUrl: row.instagram_post_url,
    scheduledAt: row.scheduled_at,
    postedAt: row.posted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export type ScheduleFromStatus = "ready" | "publish_error";

export class StaleClipError extends Error {
  constructor() {
    super("This clip changed since you loaded it. Check its current status and try again.");
    this.name = "StaleClipError";
  }
}

/**
 * Move a clip to 'scheduled' only if it is still in the status the user saw.
 * A stale tab must not pull a clip the publisher already claimed ('posting')
 * back to 'scheduled': a second run could post it twice and posts cannot be
 * deleted. Zero matched rows means the card was stale.
 */
export async function guardedClipUpdate(
  client: { from: (t: string) => any },
  id: string,
  seenStatus: ClipStatus,
  patch: Record<string, unknown>,
): Promise<void> {
  const { data, error } = await client
    .from("video_shorts")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", seenStatus)
    .select("id");
  if (error) throw error;
  if (!data || data.length === 0) throw new StaleClipError();
}

export function scheduleClipGuarded(
  client: { from: (t: string) => any },
  id: string,
  seenStatus: ScheduleFromStatus,
  patch: Record<string, unknown>,
): Promise<void> {
  return guardedClipUpdate(client, id, seenStatus, { ...patch, status: "scheduled" });
}

const RENDERER_URL = import.meta.env.VITE_CLIP_RENDERER_URL || "";

export function useCallClips(statusFilter: ClipStatus[] | "all" = "all") {
  const [clips, setClips] = useState<CallClip[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchClips = useCallback(async () => {
    setLoading(true);
    try {
      let q = supabase
        .from("video_shorts")
        .select("*")
        .eq("source_type", "call_recording")
        .order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        q = q.in("status", statusFilter as string[]);
      }

      const { data, error } = await q;
      if (error) throw error;
      setClips((data || []).map(mapRow));
    } catch (e) {
      toastError("load call clips", e);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchClips();
  }, [fetchClips]);

  const update = useCallback(
    async (id: string, patch: Record<string, unknown>) => {
      try {
        const { error } = await supabase
          .from("video_shorts")
          .update({ ...patch, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        await fetchClips();
      } catch (e) {
        toastError("update clip", e);
        throw e;
      }
    },
    [fetchClips]
  );

  // Approve/reject are offered on 'pending' cards only. Matching that status stops a
  // stale tab from overwriting a clip that has since been rendered or published.
  const guarded = useCallback(
    async (id: string, seenStatus: ClipStatus, patch: Record<string, unknown>): Promise<boolean> => {
      try {
        await guardedClipUpdate(supabase, id, seenStatus, patch);
        await fetchClips();
        return true;
      } catch (e) {
        toastError("update clip", e);
        if (e instanceof StaleClipError) await fetchClips();
        return false;
      }
    },
    [fetchClips]
  );

  const approve = useCallback(
    async (id: string, seenStatus: "pending" | "render_error" = "pending") => {
      if (!(await guarded(id, seenStatus, { status: "approved" }))) return;
      toastSuccess("Approved, render starting");
      if (RENDERER_URL) {
        try {
          await fetch(`${RENDERER_URL}/render`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ clip_id: id }),
          });
        } catch (e) {
          toastError("trigger render", e);
        }
      }
    },
    [guarded]
  );

  const reject = useCallback(
    async (id: string) => {
      if (await guarded(id, "pending", { status: "rejected" })) toastSuccess("Rejected");
    },
    [guarded]
  );

  const schedule = useCallback(
    async (
      id: string,
      scheduledAt: string,
      postCopy: string,
      igCrossPost: boolean,
      seenStatus: ScheduleFromStatus,
    ) => {
      try {
        await scheduleClipGuarded(supabase, id, seenStatus, {
          scheduled_at: scheduledAt,
          post_copy_linkedin: postCopy,
          instagram_cross_post: igCrossPost,
        });
      } catch (e) {
        toastError("schedule clip", e);
        // Refetch only for a stale card; an ordinary write error keeps the user's edits mounted.
        if (e instanceof StaleClipError) await fetchClips();
        return;
      }
      await fetchClips();
      toastSuccess("Scheduled");
    },
    [fetchClips]
  );

  return { clips, loading, refresh: fetchClips, update, approve, reject, schedule };
}
