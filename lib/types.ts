export interface Profile {
  id: string;
  display_name: string;
  college: string;
  course: string;
  semester: string;
  plan: 'free' | 'pro';
  razorpay_order_id: string | null;
  pro_expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  user_id: string;
  name: string;
  code: string;
  position: number;
  created_at: string;
}

export interface Unit {
  id: string;
  subject_id: string;
  user_id: string;
  name: string;
  position: number;
  created_at: string;
}

export interface Topic {
  id: string;
  unit_id: string;
  user_id: string;
  name: string;
  position: number;
  done: boolean;
  created_at: string;
}

export interface Note {
  id: string;
  topic_id: string | null;
  user_id: string;
  subject_name: string;
  unit_name: string;
  topic_name: string;
  title: string;
  content: string;
  depth: 'brief' | 'standard' | 'detailed';
  tone: 'simple' | 'exam';
  topic_position: number;
  created_at: string;
  updated_at: string;
}

export interface ExtractedTopics {
  subject: string;
  units: {
    name: string;
    topics: string[];
  }[];
}

export const FREE_MONTHLY_LIMIT = 10;
