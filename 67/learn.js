async function updateWordProgress(wordId, levelName, isCorrect) {

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return;

  // نجيب التقدم الحالي للكلمة
  const { data: existing } = await supabase
    .from("user_word_progress")
    .select("*")
    .eq("user_id", user.id)
    .eq("word_id", wordId)
    .single();

  // إذا ما فيه سجل نسويه أول مرة
  if (!existing) {

    const newData = {
      user_id: user.id,
      word_id: wordId,
      level_name: levelName,
      correct_count: isCorrect ? 1 : 0,
      wrong_count: isCorrect ? 0 : 1,
      correct_streak: isCorrect ? 1 : 0,
      is_mastered: false,
      last_reviewed: new Date()
    };

    await supabase
      .from("user_word_progress")
      .insert([newData]);

    return;
  }

  // القيم الجديدة
  let correctCount = existing.correct_count;
  let wrongCount = existing.wrong_count;
  let streak = existing.correct_streak;
  let mastered = existing.is_mastered;

  if (isCorrect) {

    correctCount++;
    streak++;

    if (streak >= 3) {
      mastered = true;
    }

  } else {

    wrongCount++;
    streak = 0;
    mastered = false;

  }

  // تحديث البيانات
  await supabase
    .from("user_word_progress")
    .update({
      correct_count: correctCount,
      wrong_count: wrongCount,
      correct_streak: streak,
      is_mastered: mastered,
      last_reviewed: new Date(),
      updated_at: new Date()
    })
    .eq("id", existing.id);

}

async function getSmartQuizWords(levelName) {

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return [];

  // نجيب كلمات المستوى
  const { data: words, error: wordsError } = await supabase
    .from("level_words")
    .select("*")
    .eq("level_name", levelName);

  if (wordsError) {
    console.error(wordsError);
    return [];
  }

  // نجيب تقدم المستخدم
  const { data: progress, error: progressError } = await supabase
    .from("user_word_progress")
    .select("*")
    .eq("user_id", user.id)
    .eq("level_name", levelName);

  if (progressError) {
    console.error(progressError);
    return [];
  }

  // نرتب الكلمات حسب الأولوية
  const smartWords = words
    .map(word => {

      const wordProgress = progress.find(p => p.word_id === word.id);

      let priority = 1;

      if (!wordProgress) {
        priority = 5; // كلمة جديدة
      } else if (wordProgress.is_mastered) {
        priority = 0; // متقنة
      } else if (wordProgress.wrong_count > 0) {
        priority = 10 + wordProgress.wrong_count; // كلمات غلط أكثر
      } else {
        priority = 3; // بدأ يتعلمها
      }

      return {
        ...word,
        priority
      };

    })
    .filter(word => word.priority > 0)
    .sort((a, b) => b.priority - a.priority);

  return smartWords.slice(0, 10);
}
let currentQuizWords = [];
let currentQuestionIndex = 0;
let score = 0;

async function startLearningQuiz() {
  const levelName = "A1"; // مؤقتًا، بعدين نجيبه من user_levels

  currentQuizWords = await getSmartQuizWords(levelName);

  if (currentQuizWords.length === 0) {
    alert("No words available for this level.");
    return;
  }

  currentQuestionIndex = 0;
  score = 0;

  showQuestion();
}

function showQuestion() {
  const word = currentQuizWords[currentQuestionIndex];

  document.getElementById("quizWord").textContent = word.english_word;
  document.getElementById("answerInput").value = "";
  document.getElementById("quizProgress").textContent =
    `${currentQuestionIndex + 1} / ${currentQuizWords.length}`;
}
