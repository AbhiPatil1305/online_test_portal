// api.js — All services now backed by Supabase
import { supabase } from './supabase';

// ============================================================
// Auth Service
// ============================================================
export const authService = {
  getSession: async () => {
    const { data } = await supabase.auth.getSession();
    return { session: data.session };
  },

  logout: async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  },
};

// ============================================================
// Students Service
// ============================================================
export const studentsService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'student')
      .order('created_at', { ascending: false });
    return { data: data || [], error };
  },

  getById: async (id) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();
    return { data, error };
  },

  update: async (id, updates) => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    return { data, error };
  },

  delete: async (id) => {
    // Deletes auth user — cascades to profile via FK
    const { error } = await supabase.auth.admin.deleteUser(id);
    return { error };
  },
};

// ============================================================
// Tests Service
// ============================================================
export const testsService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('tests')
      .select('*')
      .order('created_at', { ascending: false });
    return { data: data || [], error };
  },

  getById: async (id) => {
    const { data, error } = await supabase
      .from('tests')
      .select('*')
      .eq('id', id)
      .single();
    return { data, error };
  },

  create: async (testData) => {
    const { data: { session } } = await supabase.auth.getSession();
    
    // 1. Map camelCase fields to database columns and exclude extra frontend keys
    const testPayload = {
      title: testData.title,
      description: testData.description || null,
      instructions: Array.isArray(testData.instructions) 
        ? testData.instructions 
        : (testData.instructions ? [testData.instructions] : []),
      subject: testData.subject || 'General',
      date: testData.date || new Date().toISOString().split('T')[0],
      duration: parseInt(testData.duration) || 60,
      total_marks: parseInt(testData.totalMarks || testData.total_marks) || 100,
      passing_marks: parseInt(testData.passingMarks || testData.passing_marks) || 40,
      negative_marking: parseFloat(testData.negativeMarking || testData.negative_marking) || 0,
      start_time: testData.startTime || testData.start_time || null,
      end_time: testData.endTime || testData.end_time || null,
      status: testData.status || 'draft',
      questions_count: parseInt(testData.questionsCount || testData.questions_count) || 0,
      attempted_by: 0,
      is_paid: testData.isPaid || testData.is_paid || false,
      price: parseFloat(testData.price) || 0,
      payment_qr_url: testData.paymentQrUrl || testData.payment_qr_url || null,
      upi_address: testData.upiAddress || testData.upi_address || null,
      created_by: session?.user?.id,
    };

    // 2. Insert into tests table
    const { data: test, error: testError } = await supabase
      .from('tests')
      .insert(testPayload)
      .select()
      .single();

    if (testError || !test) {
      return { data: null, error: testError?.message || 'Failed to create test.' };
    }

    // 3. If questions are provided, save them
    if (testData.questions && testData.questions.length > 0) {
      try {
        for (let i = 0; i < testData.questions.length; i++) {
          const q = testData.questions[i];
          // Insert or link existing question
          let questionId;
          // If the question already has a real UUID (not a temporary id), reuse it
          if (q.id && !q.id.startsWith('q_')) {
            questionId = q.id;
          } else {
            const { data: question, error: qError } = await supabase
              .from('question_bank')
              .insert({
                subject: q.subject || 'General',
                lesson: q.lesson || '',
                type: q.type || 'MCQ',
                question_text: q.question_text,
                options: q.options,
                correct_indices: q.correct_indices,
                marks: q.marks || 4,
                solution_text: q.solution_text || '',
              })
              .select()
              .single();

            if (qError || !question) {
              console.error('Error inserting question:', qError);
              continue;
            }
            questionId = question.id;
          }

          // Link in test_questions
          await supabase
            .from('test_questions')
            .insert({
              test_id: test.id,
              question_id: questionId,
              order_index: i,
              marks: q.marks || 4,
            });
        }
      } catch (err) {
        console.error('Error adding test questions:', err);
      }
    }

    return { data: test, error: null };
  },

  update: async (id, updates) => {
    // Map camelCase from frontend to snake_case for DB
    const dbUpdates = {};
    if (updates.title          !== undefined) dbUpdates.title           = updates.title;
    if (updates.description    !== undefined) dbUpdates.description     = updates.description;
    if (updates.instructions   !== undefined) {
      dbUpdates.instructions = Array.isArray(updates.instructions)
        ? updates.instructions
        : (updates.instructions ? [updates.instructions] : []);
    }
    if (updates.subject        !== undefined) dbUpdates.subject         = updates.subject;
    if (updates.date           !== undefined) dbUpdates.date            = updates.date;
    if (updates.duration       !== undefined) dbUpdates.duration        = updates.duration;
    if (updates.totalMarks     !== undefined) dbUpdates.total_marks     = updates.totalMarks;
    if (updates.passingMarks   !== undefined) dbUpdates.passing_marks   = updates.passingMarks;
    if (updates.negativeMarking!== undefined) dbUpdates.negative_marking= updates.negativeMarking;
    if (updates.startTime      !== undefined) dbUpdates.start_time      = updates.startTime;
    if (updates.endTime        !== undefined) dbUpdates.end_time        = updates.endTime;
    if (updates.status         !== undefined) dbUpdates.status          = updates.status;
    if (updates.isPaid         !== undefined) dbUpdates.is_paid         = updates.isPaid;
    if (updates.price          !== undefined) dbUpdates.price           = updates.price;
    if (updates.paymentQrUrl   !== undefined) dbUpdates.payment_qr_url  = updates.paymentQrUrl;
    if (updates.upiAddress     !== undefined) dbUpdates.upi_address     = updates.upiAddress;
    if (updates.questionsCount !== undefined) dbUpdates.questions_count = updates.questionsCount;

    const { data: test, error: testError } = await supabase
      .from('tests')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single();

    if (testError || !test) {
      return { data: null, error: testError?.message || 'Failed to update test.' };
    }

    // If questions are provided on update, sync them
    if (updates.questions) {
      try {
        // 1. Delete existing links
        await supabase.from('test_questions').delete().eq('test_id', id);

        // 2. Insert updated/new questions
        for (let i = 0; i < updates.questions.length; i++) {
          const q = updates.questions[i];

          // Check if it's an existing question in the bank, or insert a new one
          let questionId = q.id && !q.id.startsWith('q_') ? q.id : null;

          if (!questionId) {
            const { data: newQ } = await supabase
              .from('question_bank')
              .insert({
                subject: q.subject || 'General',
                lesson: q.lesson || '',
                type: q.type || 'MCQ',
                question_text: q.question_text,
                options: q.options,
                correct_indices: q.correct_indices,
                marks: q.marks || 4,
                solution_text: q.solution_text || '',
              })
              .select()
              .single();
            if (newQ) questionId = newQ.id;
          } else {
            // Update existing question
            await supabase
              .from('question_bank')
              .update({
                question_text: q.question_text,
                options: q.options,
                correct_indices: q.correct_indices,
                lesson: q.lesson || '',
              })
              .eq('id', questionId);
          }

          if (questionId) {
            await supabase
              .from('test_questions')
              .insert({
                test_id: id,
                question_id: questionId,
                order_index: i,
                marks: q.marks || 4,
              });
          }
        }
      } catch (err) {
        console.error('Error syncing questions on update:', err);
      }
    }

    return { data: test, error: null };
  },

  delete: async (id) => {
    console.log('Attempting to delete test with ID:', id);
    try {
      // 1. Delete linked test_questions first (FK constraint)
      const { error: tqError } = await supabase
        .from('test_questions')
        .delete()
        .eq('test_id', id);
      if (tqError) {
        console.error('Error deleting test_questions:', tqError);
        return { error: tqError };
      }
      console.log('test_questions deleted');

      // 2. Delete related test_attempts
      const { error: taError } = await supabase
        .from('test_attempts')
        .delete()
        .eq('test_id', id);
      if (taError) {
        console.error('Error deleting test_attempts:', taError);
        return { error: taError };
      }
      console.log('test_attempts deleted');

      // 3. Finally delete the test itself
      const { error: testError } = await supabase
        .from('tests')
        .delete()
        .eq('id', id);
      if (testError) {
        console.error('Error deleting test:', testError);
        return { error: testError };
      }
      console.log('Test deleted successfully from DB');
      return { error: null };
    } catch (err) {
      console.error('Unexpected error deleting test:', err);
      return { error: { message: err.message } };
    }
  },
};

// ============================================================
// Payment Transactions Service
// ============================================================
export const paymentService = {
  getTransactions: async () => {
    const { data, error } = await supabase
      .from('payment_transactions')
      .select(`
        *,
        student:profiles!payment_transactions_student_id_fkey(name, email, usn),
        test:tests!payment_transactions_test_id_fkey(title, price)
      `)
      .order('submitted_at', { ascending: false });

    // Flatten for backward compatibility with existing UI
    const flattened = (data || []).map(tx => ({
      id:            tx.id,
      studentId:     tx.student_id,
      studentName:   tx.student?.name || 'Unknown',
      testId:        tx.test_id,
      testTitle:     tx.test?.title   || 'Unknown Test',
      amount:        tx.amount,
      transactionId: tx.transaction_ref,
      receiptImage:  tx.receipt_image,
      status:        tx.status,
      timestamp:     tx.submitted_at,
    }));

    return { data: flattened, error };
  },

  submitTransaction: async (studentId, studentName, testId, testTitle, amount, transactionId, receiptImage) => {
    const { data, error } = await supabase
      .from('payment_transactions')
      .upsert({
        student_id:      studentId,
        test_id:         testId,
        amount,
        transaction_ref: transactionId,
        receipt_image:   receiptImage || null,
        status:          'pending',
        submitted_at:    new Date().toISOString(),
      }, { onConflict: 'student_id,test_id' })
      .select()
      .single();

    if (data) {
      return {
        data: {
          id:            data.id,
          studentId:     data.student_id,
          studentName,
          testId:        data.test_id,
          testTitle,
          amount:        data.amount,
          transactionId: data.transaction_ref,
          status:        data.status,
          timestamp:     data.submitted_at,
        },
        error,
      };
    }
    return { data: null, error };
  },

  approveTransaction: async (txId) => {
    const { data: { session } } = await supabase.auth.getSession();

    // 1. Mark transaction approved
    const { data: tx, error: txErr } = await supabase
      .from('payment_transactions')
      .update({
        status:      'approved',
        reviewed_by: session?.user?.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', txId)
      .select()
      .single();

    if (txErr || !tx) return { data: null, error: txErr };

    // 2. Grant access
    await supabase
      .from('test_access')
      .upsert({
        student_id: tx.student_id,
        test_id:    tx.test_id,
        granted_by: session?.user?.id,
        granted_at: new Date().toISOString(),
      }, { onConflict: 'student_id,test_id' });

    return { data: tx, error: null };
  },

  rejectTransaction: async (txId, reason = '') => {
    const { data: { session } } = await supabase.auth.getSession();

    const { data: tx, error } = await supabase
      .from('payment_transactions')
      .update({
        status:           'rejected',
        reviewed_by:      session?.user?.id,
        reviewed_at:      new Date().toISOString(),
        rejection_reason: reason,
      })
      .eq('id', txId)
      .select()
      .single();

    return { data: tx, error };
  },

  checkAccess: async (studentId, testId) => {
    // First check if test is paid
    const { data: test } = await supabase
      .from('tests')
      .select('is_paid')
      .eq('id', testId)
      .single();

    if (!test || !test.is_paid) return true; // free test

    // Check test_access table
    const { data: access } = await supabase
      .from('test_access')
      .select('id')
      .eq('student_id', studentId)
      .eq('test_id', testId)
      .maybeSingle();

    return !!access;
  },
};

// ============================================================
// Results Service
// ============================================================
export const resultsService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('test_attempts')
      .select(`
        *,
        student:profiles!test_attempts_student_id_fkey(name, usn),
        test:tests!test_attempts_test_id_fkey(title, total_marks)
      `)
      .eq('status', 'evaluated')
      .order('submitted_at', { ascending: false });

    const flattened = (data || []).map(r => ({
      id:          r.id,
      studentName: r.student?.name    || 'Unknown',
      studentId:   r.student_id,
      testName:    r.test?.title      || 'Unknown Test',
      testId:      r.test_id,
      score:       r.score,
      totalMarks:  r.total_marks,
      percentage:  r.percentage,
      timeTaken:   r.time_taken_secs ? `${Math.floor(r.time_taken_secs / 60)} min` : '—',
      rank:        r.rank,
      submittedAt: r.submitted_at,
      status:      r.result_status,
    }));

    return { data: flattened, error };
  },

  getByTestId: async (testId) => {
    const { data, error } = await supabase
      .from('test_attempts')
      .select(`
        *,
        student:profiles!test_attempts_student_id_fkey(name, usn)
      `)
      .eq('test_id', testId)
      .eq('status', 'evaluated')
      .order('rank', { ascending: true });
    return { data: data || [], error };
  },

  getByStudentId: async (studentId) => {
    const { data, error } = await supabase
      .from('test_attempts')
      .select(`
        *,
        test:tests!test_attempts_test_id_fkey(title, total_marks, passing_marks, subject, date)
      `)
      .eq('student_id', studentId)
      .eq('status', 'evaluated')
      .order('submitted_at', { ascending: false });
    return { data: data || [], error };
  },

  getAttemptDetails: async (attemptId) => {
    // 1. Fetch attempt and associated test info
    const { data: attempt, error: attemptErr } = await supabase
      .from('test_attempts')
      .select(`
        *,
        test:tests!test_attempts_test_id_fkey(title, total_marks, passing_marks)
      `)
      .eq('id', attemptId)
      .single();

    if (attemptErr || !attempt) {
      return { error: attemptErr || new Error('Attempt not found') };
    }

    // 2. Fetch responses for this attempt
    const { data: responses, error: respErr } = await supabase
      .from('test_responses')
      .select(`
        *,
        question:question_bank(question_text, options, correct_indices)
      `)
      .eq('attempt_id', attemptId);

    if (respErr) {
      return { error: respErr };
    }

    // Map responses to match the detailed result format in the UI
    const details = (responses || []).map((r, index) => {
      const q = r.question;
      const selectLetters = (r.selected_indices || []).map(idx => String.fromCharCode(65 + idx)).join(', ') || 'Unanswered';
      const correctLetters = (q?.correct_indices || []).map(idx => String.fromCharCode(65 + idx)).join(', ') || 'None';
      
      return {
        qNum: index + 1,
        text: q?.question_text || 'Deleted Question',
        selected: selectLetters,
        correct: correctLetters,
        marks: r.marks_awarded,
        status: r.is_correct ? 'correct' : 'incorrect',
      };
    });

    const resultDetails = {
      id: attempt.id,
      testName: attempt.test?.title || 'Unknown Test',
      date: new Date(attempt.submitted_at).toLocaleDateString('en-IN'),
      score: attempt.score,
      totalMarks: attempt.total_marks,
      percentage: attempt.percentage,
      rank: attempt.rank || '-',
      timeTaken: attempt.time_taken_secs ? `${Math.floor(attempt.time_taken_secs / 60)} min` : '—',
      status: attempt.result_status || 'failed',
      details
    };

    return { data: resultDetails, error: null };
  },

  submitAttempt: async (attemptId, answers, timeTakenSecs, isAuto = false) => {
    // 1. Fetch attempt + questions to grade
    const { data: attempt } = await supabase
      .from('test_attempts')
      .select('test_id')
      .eq('id', attemptId)
      .single();

    if (!attempt) return { error: 'Attempt not found' };

    const { data: testQuestions } = await supabase
      .from('test_questions')
      .select('question_id, marks, question_bank(correct_indices, marks)')
      .eq('test_id', attempt.test_id);

    const { data: testInfo } = await supabase
      .from('tests')
      .select('total_marks, passing_marks, negative_marking')
      .eq('id', attempt.test_id)
      .single();

    // 2. Grade each response
    let totalScore = 0;
    const responses = [];

    for (const tq of (testQuestions || [])) {
      const qId        = tq.question_id;
      const qMarks     = tq.marks ?? tq.question_bank?.marks ?? 4;
      const correct    = tq.question_bank?.correct_indices || [];
      const selected   = answers[qId] || [];

      const isCorrect = JSON.stringify([...correct].sort()) === JSON.stringify([...selected].sort());
      let marksAwarded = 0;

      if (selected.length > 0) {
        marksAwarded = isCorrect
          ? qMarks
          : -(testInfo?.negative_marking || 0);
      }

      totalScore += marksAwarded;

      responses.push({
        attempt_id:       attemptId,
        question_id:      qId,
        selected_indices: selected,
        is_correct:       isCorrect,
        marks_awarded:    marksAwarded,
      });
    }

    // 3. Upsert all responses
    if (responses.length > 0) {
      await supabase.from('test_responses').upsert(responses, { onConflict: 'attempt_id,question_id' });
    }

    const totalPossible = testInfo?.total_marks || 100;
    const percentage    = Math.round((totalScore / totalPossible) * 100 * 100) / 100;
    const resultStatus  = totalScore >= (testInfo?.passing_marks || 40) ? 'passed' : 'failed';

    // 4. Update attempt record
    const { data: updatedAttempt, error } = await supabase
      .from('test_attempts')
      .update({
        submitted_at:    new Date().toISOString(),
        is_auto_submit:  isAuto,
        time_taken_secs: timeTakenSecs,
        score:           Math.max(0, totalScore),
        total_marks:     totalPossible,
        percentage,
        status:          'evaluated',
        result_status:   resultStatus,
      })
      .eq('id', attemptId)
      .select()
      .single();

    return { data: updatedAttempt, error };
  },
};

// ============================================================
// Leaderboard Service
// ============================================================
export const leaderboardService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('leaderboard')   // computed view
      .select('*')
      .order('rank', { ascending: true });

    const mapped = (data || []).map(entry => ({
      id: entry.student_id,
      studentName: entry.student_name || 'Unknown',
      college: entry.college || '',
      testsGiven: entry.tests_given || 0,
      marks: entry.total_score || 0,
      totalPossible: entry.total_possible_marks || 0,
      percentage: parseFloat(entry.percentage) || 0,
      rank: entry.rank || 0,
    }));

    return { data: mapped, error };
  },

  // Test-wise leaderboard: fetch all evaluated attempts for a specific test
  getByTest: async (testId) => {
    const { data, error } = await supabase
      .from('test_attempts')
      .select(`
        id, score, total_marks, percentage, time_taken_secs, submitted_at, result_status,
        student:profiles!test_attempts_student_id_fkey(id, name, college)
      `)
      .eq('test_id', testId)
      .eq('status', 'evaluated')
      .order('score', { ascending: false });

    if (error) return { data: [], error };

    const mapped = (data || []).map((entry, idx) => ({
      id: entry.id,
      rank: idx + 1,
      studentName: entry.student?.name || 'Unknown',
      college: entry.student?.college || '',
      marks: entry.score || 0,
      totalMarks: entry.total_marks || 0,
      percentage: parseFloat(entry.percentage) || 0,
      timeTaken: entry.time_taken_secs || 0,
      resultStatus: entry.result_status || 'unknown',
      submittedAt: entry.submitted_at,
    }));

    return { data: mapped, error: null };
  },
};

// ============================================================
// Announcements Service
// ============================================================
export const announcementsService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('announcements')
      .select(`*, author:profiles!announcements_author_id_fkey(name)`)
      .order('published_at', { ascending: false });

    const mapped = (data || []).map(a => ({
      id:          a.id,
      title:       a.title,
      message:     a.message,
      publishedAt: a.published_at,
      author:      a.author?.name || 'Admin',
      isPinned:    a.is_pinned,
    }));
    return { data: mapped, error };
  },

  create: async (announcementData) => {
    const { data: { session } } = await supabase.auth.getSession();
    const { data, error } = await supabase
      .from('announcements')
      .insert({
        author_id:    session?.user?.id,
        title:        announcementData.title,
        message:      announcementData.message,
        is_pinned:    announcementData.isPinned || false,
        published_at: new Date().toISOString(),
      })
      .select()
      .single();
    return { data, error };
  },

  delete: async (id) => {
    const { error } = await supabase
      .from('announcements')
      .delete()
      .eq('id', id);
    return { error };
  },
};

// ============================================================
// Dashboard Service
// ============================================================
export const dashboardService = {
  getStats: async () => {
    const [studentsRes, testsRes, attemptsRes] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact' }).eq('role', 'student').eq('status', 'active'),
      supabase.from('tests').select('id, status', { count: 'exact' }),
      supabase.from('test_attempts').select('score, total_marks, submitted_at').eq('status', 'evaluated'),
    ]);

    const totalStudents  = studentsRes.count || 0;
    const allTests       = testsRes.data || [];
    const activeTests    = allTests.filter(t => t.status === 'active').length;
    const testsCompleted = allTests.filter(t => t.status === 'completed').length;
    const attempts       = attemptsRes.data || [];

    const today = new Date().toISOString().split('T')[0];
    const todayAttempts = attempts.filter(a => a.submitted_at?.startsWith(today)).length;

    const avgScore = attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => {
          return sum + (a.total_marks > 0 ? (a.score / a.total_marks) * 100 : 0);
        }, 0) / attempts.length * 10) / 10
      : 0;

    // Get topper
    const { data: topperData } = await supabase
      .from('test_attempts')
      .select(`
        percentage,
        student:profiles!test_attempts_student_id_fkey(name),
        test:tests!test_attempts_test_id_fkey(title)
      `)
      .eq('status', 'evaluated')
      .order('percentage', { ascending: false })
      .limit(1)
      .maybeSingle();

    const todayTopper = topperData ? {
      name: topperData.student?.name || 'Unknown',
      score: topperData.percentage,
      test: topperData.test?.title || 'Unknown Test'
    } : { name: 'None', score: 0, test: 'No attempts yet' };

    return {
      data: {
        totalStudents,
        activeTests,
        testsCompleted,
        todayAttempts,
        averageScore: avgScore,
        todayTopper,
      },
      error: null,
    };
  },

  getRecentActivities: async () => {
    const { data: recentAttempts } = await supabase
      .from('test_attempts')
      .select(`
        submitted_at, percentage,
        student:profiles!test_attempts_student_id_fkey(name),
        test:tests!test_attempts_test_id_fkey(title)
      `)
      .eq('status', 'evaluated')
      .order('submitted_at', { ascending: false })
      .limit(8);

    const activities = (recentAttempts || []).map((a, i) => ({
      id:      String(i + 1),
      type:    'test_completed',
      message: `${a.student?.name} scored ${a.percentage}% in ${a.test?.title}`,
      time:    timeAgo(a.submitted_at),
      icon:    'trophy',
    }));

    return { data: activities, error: null };
  },
};

// ============================================================
// Question Bank Service
// ============================================================
export const questionBankService = {
  deleteQuestion: async (id) => {
    console.log('Deleting question with ID:', id);
    const { error } = await supabase.from('question_bank').delete().eq('id', id);
    return { error };
  },
  getQuestions: async (subject, lesson) => {
    let query = supabase.from('question_bank').select('*').order('created_at', { ascending: false });
    if (subject) query = query.eq('subject', subject);
    if (lesson)  query = query.eq('lesson', lesson);

    const { data, error } = await query;

    // Map snake_case → camelCase for UI compatibility
    const mapped = (data || []).map(q => ({
      id:             q.id,
      subject:        q.subject,
      lesson:         q.lesson,
      type:           q.type,
      question_text:  q.question_text,
      options:        q.options,
      correct_indices:q.correct_indices,
      marks:          q.marks,
      has_diagram:    q.has_diagram,
      diagram_url:    q.diagram_url,
      solution_text:  q.solution_text,
      exam_tag:       q.exam_tag,
      source:         q.source,
    }));

    return { data: mapped, error };
  },

  addQuestion: async (questionData) => {
    const { data: { session } } = await supabase.auth.getSession();
    const { data, error } = await supabase
      .from('question_bank')
      .insert({
        created_by:      session?.user?.id,
        subject:         questionData.subject,
        lesson:          questionData.lesson,
        type:            questionData.type || 'MCQ',
        question_text:   questionData.question_text,
        options:         questionData.options,
        correct_indices: questionData.correct_indices,
        marks:           questionData.marks || 4,
        has_diagram:     questionData.has_diagram || false,
        diagram_url:     questionData.diagram_url || null,
        solution_text:   questionData.solution_text || null,
        exam_tag:        questionData.exam_tag || null,
        source:          questionData.source || 'manual',
      })
      .select()
      .single();
    return { data, error };
  },

  addBulk: async (questionsArray) => {
    const { data: { session } } = await supabase.auth.getSession();
    const rows = questionsArray.map(q => ({
      created_by:      session?.user?.id,
      subject:         q.subject,
      lesson:          q.lesson,
      type:            q.type || 'MCQ',
      question_text:   q.question_text,
      options:         q.options,
      correct_indices: q.correct_indices,
      marks:           q.marks || 4,
      has_diagram:     q.has_diagram || false,
      diagram_url:     q.diagram_url || null,
      solution_text:   q.solution_text || null,
      exam_tag:        q.exam_tag || null,
      source:          q.source || 'gemini_ai',
    }));

    const { data, error } = await supabase.from('question_bank').insert(rows).select();
    return { data, error };
  },

  deleteQuestion: async (id) => {
    const { error } = await supabase.from('question_bank').delete().eq('id', id);
    return { error };
  },
};

// ============================================================
// Test Attempt Service (start / save progress / submit)
// ============================================================
export const attemptService = {
  startAttempt: async (studentId, testId) => {
    const { data, error } = await supabase
      .from('test_attempts')
      .upsert({
        student_id:  studentId,
        test_id:     testId,
        started_at:  new Date().toISOString(),
        status:      'in_progress',
      }, { onConflict: 'student_id,test_id' })
      .select()
      .single();
    return { data, error };
  },

  getAttempt: async (studentId, testId) => {
    const { data, error } = await supabase
      .from('test_attempts')
      .select('*')
      .eq('student_id', studentId)
      .eq('test_id', testId)
      .maybeSingle();
    return { data, error };
  },

  saveResponse: async (attemptId, questionId, selectedIndices, isMarkedReview = false) => {
    const { data, error } = await supabase
      .from('test_responses')
      .upsert({
        attempt_id:       attemptId,
        question_id:      questionId,
        selected_indices: selectedIndices,
        is_marked_review: isMarkedReview,
        answered_at:      new Date().toISOString(),
      }, { onConflict: 'attempt_id,question_id' })
      .select()
      .single();
    return { data, error };
  },

  getTestQuestions: async (testId) => {
    const { data, error } = await supabase
      .from('test_questions')
      .select(`
        id,
        order_index,
        marks,
        question:question_bank(
          id,
          question_text,
          options,
          correct_indices,
          type,
          marks,
          solution_text,
          diagram_url,
          has_diagram,
          subject
        )
      `)
      .eq('test_id', testId)
      .order('order_index', { ascending: true });

    if (error) return { data: null, error };

    const mapped = (data || []).map(tq => {
      const q = tq.question;
      return {
        id:             q?.id || tq.id,
        type:           q?.type || 'MCQ',
        questionText:   q?.question_text || '',
        options:        q?.options || [],
        correctIndices: q?.correct_indices || [],
        marks:          tq.marks ?? q?.marks ?? 4,
        topic:          q?.subject || '',
        diagramUrl:     q?.diagram_url || null,
        hasDiagram:     q?.has_diagram || false,
        solutionText:   q?.solution_text || null,
      };
    });

    return { data: mapped, error: null };
  },

  getAttemptResponses: async (attemptId) => {
    const { data, error } = await supabase
      .from('test_responses')
      .select('*')
      .eq('attempt_id', attemptId);
    return { data: data || [], error };
  },
};

// ============================================================
// Student Stats Service
// ============================================================
export const studentStatsService = {
  getStats: async (studentId) => {
    // 1. Fetch attempts by this student
    const [attemptsRes, testsRes, leaderboardRes] = await Promise.all([
      supabase
        .from('test_attempts')
        .select('percentage, score, status')
        .eq('student_id', studentId)
        .eq('status', 'evaluated'),
      supabase
        .from('tests')
        .select('id')
        .eq('status', 'active'),
      supabase
        .from('leaderboard')
        .select('rank')
        .eq('id', studentId)
        .maybeSingle()
    ]);

    const attempts = attemptsRes.data || [];
    const testsAttempted = attempts.length;
    
    let highestScore = 0;
    let totalPercent = 0;
    attempts.forEach(a => {
      if (a.percentage > highestScore) highestScore = a.percentage;
      totalPercent += a.percentage;
    });

    const avgScore = testsAttempted > 0 ? Math.round(totalPercent / testsAttempted) : 0;
    const currentRank = leaderboardRes.data?.rank ? `#${leaderboardRes.data.rank}` : 'N/A';
    const activeTestsCount = testsRes.data?.length || 0;

    // 2. Fetch recent activity (completed tests, announcements)
    const [recentAttemptsRes, announcementsRes] = await Promise.all([
      supabase
        .from('test_attempts')
        .select(`
          id,
          percentage,
          score,
          total_marks,
          result_status,
          submitted_at,
          test:tests!test_attempts_test_id_fkey(title)
        `)
        .eq('student_id', studentId)
        .eq('status', 'evaluated')
        .order('submitted_at', { ascending: false })
        .limit(3),
      supabase
        .from('announcements')
        .select('id, title, published_at')
        .order('published_at', { ascending: false })
        .limit(2)
    ]);

    const recentActivity = [];

    // Add completed test attempts
    (recentAttemptsRes.data || []).forEach(a => {
      recentActivity.push({
        id: `attempt-${a.id}`,
        type: 'test_completed',
        title: a.test?.title || 'Unknown Test',
        subtitle: `Score: ${a.score}/${a.total_marks} (${a.percentage}%) • ${a.result_status || 'passed'}`,
        time: timeAgo(a.submitted_at),
        icon: 'checkmark-circle',
        iconColor: '#10B981' // colors.success
      });
    });

    // Add recent announcements
    (announcementsRes.data || []).forEach(a => {
      recentActivity.push({
        id: `announcement-${a.id}`,
        type: 'announcement',
        title: a.title,
        subtitle: 'Published by Admin',
        time: timeAgo(a.published_at),
        icon: 'megaphone',
        iconColor: '#6C63FF' // colors.primary
      });
    });

    // Sort combined activities by time (optional, let's keep attempts first then announcements)
    return {
      data: {
        stats: {
          testsAttempted,
          highestScore: `${highestScore}%`,
          avgScore: `${avgScore}%`,
          currentRank,
          activeTestsCount,
        },
        recentActivity
      },
      error: null
    };
  }
};

// ============================================================
// Utility: timeAgo
// ============================================================
function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days  = Math.floor(hours / 24);
  if (days  > 0) return `${days} day${days  > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  return `${mins} min ago`;
}
