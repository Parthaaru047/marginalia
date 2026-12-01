'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/components/auth-provider';
import { getSupabase } from '@/lib/supabase/client';

export default function OnboardingPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [college, setCollege] = useState('');
  const [course, setCourse] = useState('');
  const [semester, setSemester] = useState('');
  const [subjects, setSubjects] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setCollege(profile.college);
      setCourse(profile.course);
      setSemester(profile.semester);
    } else if (user) {
      setDisplayName(user.user_metadata?.full_name ?? '');
    }
  }, [profile, user]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    const supabase = getSupabase();
    const values = {
      display_name: displayName.trim(),
      college: college.trim(),
      course: course.trim(),
      semester: semester.trim(),
    };
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      ...values,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      setError('Could not save your profile. Check your connection and try again.');
      setSaving(false);
      return;
    }
    // Pre-create subjects from the comma list (optional step).
    const list = subjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    if (list.length) {
      await supabase
        .from('subjects')
        .insert(list.map((name, i) => ({ name, position: i })));
    }
    router.push('/dashboard');
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  if (!user) {
    router.replace('/auth');
    return null;
  }

  return (
    <div className="bg-wash flex min-h-screen items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 24 }}
        className="w-full max-w-lg"
      >
        <div className="mb-8 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bar-gradient shadow-md shadow-primary/30">
            <Sparkles className="h-4 w-4 on-gradient" />
          </span>
          <span className="font-heading text-lg font-semibold">Marginalia</span>
        </div>
        <h1 className="text-balance font-heading text-3xl font-semibold tracking-tight">
          Set up your <span className="text-gradient-primary">study profile</span>
        </h1>
        <p className="mt-2 text-muted-foreground">
          This context helps tailor the notes to your course and semester. You
          can change everything later in Settings.
        </p>

        <form onSubmit={save} className="mt-8 space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="name">Your name</Label>
            <Input
              id="name"
              required
              placeholder="Asha Menon"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="college">College</Label>
              <Input
                id="college"
                placeholder="RV College of Engineering"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="semester">Semester</Label>
              <Input
                id="semester"
                placeholder="5th semester"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="course">Course or degree</Label>
            <Input
              id="course"
              placeholder="B.Tech Computer Science"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="subjects">Subjects (optional, comma separated)</Label>
            <Input
              id="subjects"
              placeholder="Operating Systems, Databases, Discrete Maths"
              value={subjects}
              onChange={(e) => setSubjects(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              You can also add subjects later, or upload a syllabus and we will
              create them for you.
            </p>
          </div>
          {error && (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" className="btn-gradient w-full rounded-xl" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Start studying
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
