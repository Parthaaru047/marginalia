'use client';

import { useCallback, useEffect, useState } from 'react';
import { getSupabase } from '@/lib/supabase/client';
import { useAuth } from '@/components/auth-provider';
import type { Note, Subject, Topic, Unit } from '@/lib/types';

export interface LoadedData {
  subjects: Subject[];
  units: Unit[];
  topics: Topic[];
  notes: Note[];
}

export function useStudyData() {
  const { user } = useAuth();
  const [data, setData] = useState<LoadedData>({
    subjects: [],
    units: [],
    topics: [],
    notes: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    const supabase = getSupabase();
    const [subjectsRes, unitsRes, topicsRes, notesRes] = await Promise.all([
      supabase.from('subjects').select('*').order('position'),
      supabase.from('units').select('*').order('position'),
      supabase.from('topics').select('*').order('position'),
      supabase
        .from('notes')
        .select('*, topic:topics(position)'),
    ]);
    const firstError =
      subjectsRes.error ?? unitsRes.error ?? topicsRes.error ?? notesRes.error;
    if (firstError) {
      setError('Could not load your data. Check your connection and refresh.');
      setLoading(false);
      return;
    }
    const notes = ((notesRes.data ?? []) as (Note & {
      topic: { position: number } | null;
    })[]).map(({ topic, ...note }) => ({
      ...note,
      topic_position: topic?.position ?? Number.MAX_SAFE_INTEGER,
    }));
    setData({
      subjects: (subjectsRes.data ?? []) as Subject[],
      units: (unitsRes.data ?? []) as Unit[],
      topics: (topicsRes.data ?? []) as Topic[],
      notes,
    });
    setError(null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    reload();
  }, [user, reload]);

  return { ...data, loading, error, reload, setData };
}
