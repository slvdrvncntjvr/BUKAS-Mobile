import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, useCallback } from 'react';

export type UserRole = 'student' | 'teacher';

export type StoredUser = {
  role: UserRole;
  name: string;
};

export type QuizScore = {
  subject: string;
  lesson: string;
  score: number;
  total: number;
  date: string;
};

export type ScannedStudent = {
  student: string;
  section?: string;
  grade?: number;
  streak?: number;
  scores?: QuizScore[];
  timestamp?: string;
  scannedAt: string;
};

const KEYS = {
  user: 'bukas_user',
  scores: 'bukas_scores',
  streak: 'bukas_streak',
  scanned: 'bukas_scanned_students',
} as const;

async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJSON(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function getUser(): Promise<StoredUser | null> {
  return readJSON<StoredUser | null>(KEYS.user, null);
}

export async function saveUser(user: StoredUser): Promise<void> {
  await writeJSON(KEYS.user, user);
}

export async function clearUser(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.user);
}

export async function getScores(): Promise<QuizScore[]> {
  return readJSON<QuizScore[]>(KEYS.scores, []);
}

export async function addScore(score: QuizScore): Promise<QuizScore[]> {
  const existing = await getScores();
  const next = [...existing, score];
  await writeJSON(KEYS.scores, next);
  return next;
}

export async function getStreak(): Promise<number> {
  return readJSON<number>(KEYS.streak, 7);
}

export async function setStreak(value: number): Promise<void> {
  await writeJSON(KEYS.streak, value);
}

export async function getScannedStudents(): Promise<ScannedStudent[]> {
  return readJSON<ScannedStudent[]>(KEYS.scanned, []);
}

export async function addScannedStudent(student: ScannedStudent): Promise<ScannedStudent[]> {
  const existing = await getScannedStudents();
  const next = [student, ...existing];
  await writeJSON(KEYS.scanned, next);
  return next;
}

export function useStoredUser() {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const u = await getUser();
    setUser(u);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { user, loading, refresh };
}

export function useScores() {
  const [scores, setScores] = useState<QuizScore[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const s = await getScores();
    setScores(s);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { scores, loading, refresh };
}
