import { supabase } from './supabase';

// ============ TYPES ============
export type Profile = {
  id: string;
  role: 'admin' | 'teacher' | 'student';
  full_name: string;
  email: string | null;
  school_id: string | null;
  grade: number | null;
  section: string | null;
  pin_hash: string | null;
  avatar_url: string | null;
  created_at: string;
};

export type Class = {
  id: string;
  name: string;
  code: string;
  grade_level: number;
  section: string;
  teacher_id: string;
  school_id: string | null;
  created_at: string;
};

export type Subject = {
  id: string;
  name: string;
  icon: string;
  color: string;
  grade_level: number;
};

export type Lesson = {
  id: string;
  subject_id: string;
  title: string;
  description: string | null;
  duration: string | null;
  content_json: { heading: string; text: string }[];
  order_index: number;
  created_by: string | null;
  class_id: string | null;
};

export type QuizQuestion = {
  id: string;
  lesson_id: string;
  question: string;
  options: string[];
  correct_index: number;
  order_index: number;
};

export type Progress = {
  id: string;
  student_id: string;
  lesson_id: string;
  completed_at: string;
  time_spent_seconds: number;
};

export type QuizAttempt = {
  id: string;
  student_id: string;
  lesson_id: string;
  score: number;
  total: number;
  answers_json: any[];
  created_at: string;
};

export type Streak = {
  id: string;
  user_id: string;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
};

export type ChatMessage = {
  id: string;
  user_id: string;
  role: 'user' | 'bot';
  content: string;
  created_at: string;
};

// ============ AUTH ============

export async function signUpTeacher(email: string, pin: string, fullName: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password: pin.padEnd(8, '0'), // Supabase requires min 6 chars
    options: { data: { role: 'teacher', full_name: fullName } },
  });
  if (error) throw error;

  if (data.user) {
    const { error: profileError } = await supabase.from('profiles').insert({
      id: data.user.id,
      role: 'teacher',
      full_name: fullName,
      email,
      pin_hash: pin,
    });
    if (profileError) {
      console.error('Profile insert failed:', profileError);
      throw new Error('Account created but profile setup failed. Please try logging in.');
    }
  }
  return data;
}

export async function signInTeacher(email: string, pin: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: pin.padEnd(8, '0'),
  });
  if (error) throw error;
  return data;
}

export async function signUpStudent(fullName: string, classCode: string, pin: string) {
  // Find class by code
  const { data: classData, error: classError } = await supabase
    .from('classes')
    .select('*')
    .eq('code', classCode.toUpperCase())
    .single();
  if (classError || !classData) throw new Error('Class not found. Check the code and try again.');

  // Create auth user with a generated email (students don't have real emails)
  const fakeEmail = `${fullName.toLowerCase().replace(/\s+/g, '.')}.${classCode.toLowerCase()}@bukas.student`;
  const { data, error } = await supabase.auth.signUp({
    email: fakeEmail,
    password: pin.padEnd(8, '0'),
    options: { data: { role: 'student', full_name: fullName } },
  });
  if (error) throw error;

  if (data.user) {
    // Create profile
    await supabase.from('profiles').insert({
      id: data.user.id,
      role: 'student',
      full_name: fullName,
      grade: classData.grade_level,
      section: classData.section,
      pin_hash: pin,
      school_id: classData.school_id,
    });

    // Create enrollment
    await supabase.from('enrollments').insert({
      student_id: data.user.id,
      class_id: classData.id,
      student_pin_hash: pin,
    });

    // Create streak record
    await supabase.from('streaks').insert({
      user_id: data.user.id,
      current_streak: 0,
      longest_streak: 0,
    });
  }

  return { user: data.user, classInfo: classData };
}

export async function signInStudent(fullName: string, classCode: string, pin: string) {
  const fakeEmail = `${fullName.toLowerCase().replace(/\s+/g, '.')}.${classCode.toLowerCase()}@bukas.student`;
  const { data, error } = await supabase.auth.signInWithPassword({
    email: fakeEmail,
    password: pin.padEnd(8, '0'),
  });
  if (error) throw new Error('Incorrect PIN or student not found.');
  return data;
}

export async function signOut() {
  await supabase.auth.signOut();
}

// ============ PROFILES ============

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) {
    console.error('getProfile error:', error.message, 'for userId:', userId);
  }
  return data;
}

export async function updateProfile(userId: string, updates: Partial<Profile>) {
  const { error } = await supabase.from('profiles').update(updates).eq('id', userId);
  if (error) throw error;
}

// ============ CLASSES ============

function generateClassCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function createClass(name: string, gradeLevel: number, section: string, teacherId: string, schoolId?: string) {
  const code = generateClassCode();
  const { data, error } = await supabase.from('classes').insert({
    name,
    code,
    grade_level: gradeLevel,
    section,
    teacher_id: teacherId,
    school_id: schoolId || null,
  }).select().single();
  if (error) throw error;
  return data as Class;
}

export async function getTeacherClasses(teacherId: string): Promise<Class[]> {
  const { data } = await supabase
    .from('classes')
    .select('*')
    .eq('teacher_id', teacherId)
    .order('created_at', { ascending: false });
  return data || [];
}

export async function getClassByCode(code: string): Promise<Class | null> {
  const { data } = await supabase
    .from('classes')
    .select('*')
    .eq('code', code.toUpperCase())
    .single();
  return data;
}

export async function getStudentClasses(studentId: string): Promise<Class[]> {
  const { data } = await supabase
    .from('enrollments')
    .select('class_id, classes(*)')
    .eq('student_id', studentId);
  return data?.map((e: any) => e.classes).filter(Boolean) || [];
}

// ============ ENROLLMENTS ============

export async function getClassStudents(classId: string): Promise<Profile[]> {
  const { data } = await supabase
    .from('enrollments')
    .select('student_id, profiles(*)')
    .eq('class_id', classId);
  return data?.map((e: any) => e.profiles).filter(Boolean) || [];
}

export async function getClassStudentCount(classId: string): Promise<number> {
  const { count } = await supabase
    .from('enrollments')
    .select('*', { count: 'exact', head: true })
    .eq('class_id', classId);
  return count || 0;
}

// ============ SUBJECTS ============

export async function getSubjects(gradeLevel: number = 5): Promise<Subject[]> {
  const { data } = await supabase
    .from('subjects')
    .select('*')
    .eq('grade_level', gradeLevel)
    .order('name');
  return data || [];
}

// ============ LESSONS ============

export async function getLessonsForSubject(subjectId: string, classId?: string): Promise<Lesson[]> {
  let query = supabase
    .from('lessons')
    .select('*')
    .eq('subject_id', subjectId)
    .order('order_index');

  if (classId) {
    query = query.or(`class_id.eq.${classId},class_id.is.null`);
  }

  const { data } = await query;
  return data || [];
}

export async function getLesson(lessonId: string): Promise<Lesson | null> {
  const { data } = await supabase.from('lessons').select('*').eq('id', lessonId).single();
  return data;
}

export async function createLesson(lesson: {
  subject_id: string;
  title: string;
  description?: string;
  duration?: string;
  content_json: { heading: string; text: string }[];
  order_index: number;
  created_by: string;
  class_id: string;
}) {
  const { data, error } = await supabase.from('lessons').insert(lesson).select().single();
  if (error) throw error;
  return data as Lesson;
}

// ============ QUIZ QUESTIONS ============

export async function getQuizQuestions(lessonId: string): Promise<QuizQuestion[]> {
  const { data } = await supabase
    .from('quiz_questions')
    .select('*')
    .eq('lesson_id', lessonId)
    .order('order_index');
  return data || [];
}

export async function createQuizQuestions(questions: {
  lesson_id: string;
  question: string;
  options: string[];
  correct_index: number;
  order_index: number;
}[]) {
  const { error } = await supabase.from('quiz_questions').insert(questions);
  if (error) throw error;
}

// ============ PROGRESS ============

export async function getStudentProgress(studentId: string): Promise<Progress[]> {
  const { data } = await supabase
    .from('progress')
    .select('*')
    .eq('student_id', studentId);
  return data || [];
}

export async function markLessonComplete(studentId: string, lessonId: string, timeSpent: number = 0) {
  const { error } = await supabase.from('progress').upsert({
    student_id: studentId,
    lesson_id: lessonId,
    completed_at: new Date().toISOString(),
    time_spent_seconds: timeSpent,
  }, { onConflict: 'student_id,lesson_id' });
  if (error) throw error;
}

// ============ QUIZ ATTEMPTS ============

export async function submitQuizAttempt(attempt: {
  student_id: string;
  lesson_id: string;
  score: number;
  total: number;
  answers_json: any[];
}) {
  const { data, error } = await supabase.from('quiz_attempts').insert(attempt).select().single();
  if (error) throw error;
  return data as QuizAttempt;
}

export async function getStudentAttempts(studentId: string): Promise<QuizAttempt[]> {
  const { data } = await supabase
    .from('quiz_attempts')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });
  return data || [];
}

export async function getStudentAttemptsForLesson(studentId: string, lessonId: string): Promise<QuizAttempt[]> {
  const { data } = await supabase
    .from('quiz_attempts')
    .select('*')
    .eq('student_id', studentId)
    .eq('lesson_id', lessonId)
    .order('created_at', { ascending: false });
  return data || [];
}

export async function getClassAttempts(classId: string): Promise<(QuizAttempt & { profiles: Profile })[]> {
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('student_id')
    .eq('class_id', classId);

  if (!enrollments?.length) return [];

  const studentIds = enrollments.map(e => e.student_id);
  const { data } = await supabase
    .from('quiz_attempts')
    .select('*, profiles(*)')
    .in('student_id', studentIds)
    .order('created_at', { ascending: false });

  return (data || []) as any;
}

// ============ STREAKS ============

export async function getStreak(userId: string): Promise<Streak | null> {
  const { data } = await supabase.from('streaks').select('*').eq('user_id', userId).single();
  return data;
}

export async function updateStreak(userId: string) {
  const today = new Date().toISOString().split('T')[0];
  const { data: existing } = await supabase
    .from('streaks')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (!existing) {
    await supabase.from('streaks').insert({
      user_id: userId,
      current_streak: 1,
      longest_streak: 1,
      last_activity_date: today,
    });
    return;
  }

  if (existing.last_activity_date === today) return; // Already counted today

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  let newStreak: number;
  if (existing.last_activity_date === yesterdayStr) {
    newStreak = existing.current_streak + 1;
  } else {
    newStreak = 1; // Streak broken
  }

  const newLongest = Math.max(newStreak, existing.longest_streak);

  await supabase.from('streaks').update({
    current_streak: newStreak,
    longest_streak: newLongest,
    last_activity_date: today,
    updated_at: new Date().toISOString(),
  }).eq('user_id', userId);
}

// ============ CHAT HISTORY ============

export async function getChatHistory(userId: string, limit: number = 50): Promise<ChatMessage[]> {
  const { data } = await supabase
    .from('chat_history')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(limit);
  return data || [];
}

export async function saveChatMessage(userId: string, role: 'user' | 'bot', content: string) {
  await supabase.from('chat_history').insert({ user_id: userId, role, content });
}

// ============ QR SYNC LOGS ============

export async function saveQrSyncLog(log: {
  student_id: string;
  teacher_id: string;
  class_id: string;
  payload_json: any;
}) {
  const { error } = await supabase.from('qr_sync_logs').insert(log);
  if (error) throw error;
}

// ============ TEACHER DASHBOARD STATS ============

export async function getTeacherDashboardStats(teacherId: string, classId: string) {
  // Student count
  const { count: studentCount } = await supabase
    .from('enrollments')
    .select('*', { count: 'exact', head: true })
    .eq('class_id', classId);

  // Lesson count
  const { count: lessonCount } = await supabase
    .from('lessons')
    .select('*', { count: 'exact', head: true })
    .eq('class_id', classId);

  // Get all attempts for this class
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('student_id')
    .eq('class_id', classId);

  let avgMastery = 0;
  let needHelp = 0;

  if (enrollments?.length) {
    const studentIds = enrollments.map(e => e.student_id);
    const { data: attempts } = await supabase
      .from('quiz_attempts')
      .select('student_id, score, total')
      .in('student_id', studentIds);

    if (attempts?.length) {
      // Group by student and compute average
      const studentScores: Record<string, { total: number; count: number }> = {};
      for (const a of attempts) {
        if (!studentScores[a.student_id]) studentScores[a.student_id] = { total: 0, count: 0 };
        studentScores[a.student_id].total += (a.score / a.total) * 100;
        studentScores[a.student_id].count += 1;
      }

      const averages = Object.values(studentScores).map(s => s.total / s.count);
      avgMastery = Math.round(averages.reduce((a, b) => a + b, 0) / averages.length);
      needHelp = averages.filter(avg => avg < 50).length;
    }
  }

  return {
    studentCount: studentCount || 0,
    lessonCount: lessonCount || 0,
    avgMastery,
    needHelp,
  };
}

export async function getClassStudentStats(classId: string) {
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('student_id, profiles(id, full_name)')
    .eq('class_id', classId);

  if (!enrollments?.length) return [];

  const studentIds = enrollments.map(e => e.student_id);
  const { data: attempts } = await supabase
    .from('quiz_attempts')
    .select('student_id, score, total, lesson_id, lessons(subject_id)')
    .in('student_id', studentIds);

  // Build per-student stats
  const stats = enrollments.map((e: any) => {
    const studentAttempts = attempts?.filter(a => a.student_id === e.student_id) || [];
    const mastery = studentAttempts.length
      ? Math.round(studentAttempts.reduce((sum, a) => sum + (a.score / a.total) * 100, 0) / studentAttempts.length)
      : 0;

    return {
      id: e.student_id,
      name: e.profiles?.full_name || 'Unknown',
      mastery,
      status: mastery >= 80 ? 'excellent' : mastery >= 50 ? 'good' : 'needs-help' as const,
    };
  });

  return stats.sort((a, b) => b.mastery - a.mastery);
}

export async function getClassRecords(classId: string) {
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('student_id, profiles(id, full_name)')
    .eq('class_id', classId);

  if (!enrollments?.length) return [];

  const studentIds = enrollments.map(e => e.student_id);

  // Get all attempts with lesson → subject info
  const { data: attempts } = await supabase
    .from('quiz_attempts')
    .select('student_id, score, total, lesson_id, lessons(subject_id, subjects(name))')
    .in('student_id', studentIds);

  // Get subjects
  const { data: subjects } = await supabase.from('subjects').select('id, name');

  // Build records per student per subject
  const records = enrollments.map((e: any) => {
    const studentAttempts = attempts?.filter(a => a.student_id === e.student_id) || [];

    const subjectScores: Record<string, { total: number; count: number }> = {};
    for (const a of studentAttempts) {
      const subjectName = (a as any).lessons?.subjects?.name || 'Unknown';
      if (!subjectScores[subjectName]) subjectScores[subjectName] = { total: 0, count: 0 };
      subjectScores[subjectName].total += (a.score / a.total) * 100;
      subjectScores[subjectName].count += 1;
    }

    const scores: Record<string, number> = {};
    for (const [name, data] of Object.entries(subjectScores)) {
      scores[name] = Math.round(data.total / data.count);
    }

    const allScores = Object.values(scores);
    const avg = allScores.length ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0;

    return {
      id: e.student_id,
      name: e.profiles?.full_name || 'Unknown',
      scores,
      avg,
    };
  });

  return records.sort((a, b) => b.avg - a.avg);
}
