checkUser();

async function checkUser() {
  const { data } = await supabaseClient.auth.getSession();

  if (!data.session) {
    window.location.href = "login.html";
  }
}

async function logout() {
  await supabaseClient.auth.signOut();
  window.location.href = "login.html";
}

function saveData() {
  localStorage.setItem("words", JSON.stringify(words));
  localStorage.setItem("stats", JSON.stringify(stats));
}

function showSection(id) {
  document.querySelectorAll(".section").forEach(section => {
    section.classList.remove("active");
  });

  document.getElementById(id).classList.add("active");

  updateCategories();
  displayWords();
  updateHome();
}

document
  .getElementById("englishWord")
  .addEventListener("blur", translateWord);

async function translateWord() {
  let english = document
    .getElementById("englishWord")
    .value
    .trim()
    .toLowerCase();

  let arabicInput = document.getElementById("arabicMeaning");

  if (english === "") return;

  arabicInput.value = "جاري الترجمة...";

  try {
    let response = await fetch(
      `https://api.mymemory.translated.net/get?q=${english}&langpair=en|ar`
    );

    let data = await response.json();

    let translated = data.responseData.translatedText;

    translated = translated.replace(/[A-Za-z]/g, "");
    translated = translated.replace(/[^\u0600-\u06FF\s]/g, "");

    arabicInput.value = translated.trim();

  } catch (error) {
    arabicInput.value = "";
    alert("فشل الترجمة");
  }
}

function addWord() {
  let english = document.getElementById("englishWord").value.trim();
  let arabic = document.getElementById("arabicMeaning").value.trim();
  let category = document.getElementById("category").value;
  let newCategory = document.getElementById("newCategory").value.trim();

  if (newCategory !== "") {
    category = newCategory;
  }

  if (english === "" || arabic === "") {
    alert("Please enter a word");
    return;
  }

  words.push({
    english,
    arabic,
    category,
    mistakes: 0
  });

  updateStreak();
  saveData();

  document.getElementById("englishWord").value = "";
  document.getElementById("arabicMeaning").value = "";
  document.getElementById("newCategory").value = "";

  updateCategories();
  updateHome();
  displayWords();

  alert("Word Added!");
}

function displayWords() {
  let list = document.getElementById("wordsList");

  if (!list) return;

  let search = document.getElementById("searchInput")?.value.toLowerCase() || "";

  list.innerHTML = "";

  let filteredWords = words.filter(word =>
    word.english.toLowerCase().includes(search) ||
    word.arabic.includes(search)
  );

  if (filteredWords.length === 0) {
    list.innerHTML = "<p class='empty'>No words found</p>";
    return;
  }

  filteredWords.forEach(word => {
    let index = words.indexOf(word);

    let box = document.createElement("div");

    box.className = "word-box";

    box.innerHTML = `
      <div>
        <strong>${word.english}</strong>
        <br>
        ${word.arabic}
      </div>

      <button class="danger-btn" onclick="deleteWord(${index})">
        Delete
      </button>
    `;

    list.appendChild(box);
  });
}

function deleteWord(index) {
  words.splice(index, 1);

  saveData();

  displayWords();
  updateHome();
}

function updateCategories() {
  let categorySelect = document.getElementById("category");
  let quizCategory = document.getElementById("quizCategory");

  let defaultCategories = [
    "Daily Words",
    "University",
    "Travel",
    "Technology"
  ];

  let customCategories = words.map(word => word.category);

  let allCategories = [
    ...new Set([
      ...defaultCategories,
      ...customCategories
    ])
  ];

  categorySelect.innerHTML = "";
  quizCategory.innerHTML = "";

  allCategories.forEach(category => {
    categorySelect.innerHTML += `
      <option value="${category}">
        ${category}
      </option>
    `;

    quizCategory.innerHTML += `
      <option value="${category}">
        ${category}
      </option>
    `;
  });

  quizCategory.innerHTML =
    `<option value="All">All Words</option>` +
    quizCategory.innerHTML;
}

function startQuiz() {
  let selectedCategory = document.getElementById("quizCategory").value;

  selectedQuizType = document.getElementById("quizType").value;

  let quizWords =
    selectedCategory === "All"
      ? words
      : words.filter(word => word.category === selectedCategory);

  if (quizWords.length < 1) {
    alert("Add words first");
    return;
  }

  currentQuestion = 0;
  quizScore = 0;

  currentQuizWords = smartShuffle([...quizWords]).slice(0, 5);

  showQuestion();
}

function smartShuffle(list) {
  let weightedList = [];

  list.forEach(word => {
    weightedList.push(word);

    let mistakes = word.mistakes || 0;

    for (let i = 0; i < mistakes; i++) {
      weightedList.push(word);
    }
  });

  let shuffled = shuffle(weightedList);
  let unique = [];

  shuffled.forEach(word => {
    if (!unique.includes(word)) {
      unique.push(word);
    }
  });

  return unique;
}

function showQuestion() {
  let quizBox = document.getElementById("quizBox");

  if (currentQuestion >= currentQuizWords.length) {
    stats.lastScore = `${quizScore} / ${currentQuizWords.length}`;

    saveData();
    updateHome();

    quizBox.innerHTML = `
      <h2>Quiz Finished</h2>

      <p class="quiz-question">
        Your Score:
        ${quizScore} /
        ${currentQuizWords.length}
      </p>

      <button class="main-btn" onclick="startQuiz()">
        Try Again
      </button>
    `;

    return;
  }

  let question = currentQuizWords[currentQuestion];

  if (selectedQuizType === "typing") {
    showTypingQuestion(question);
  } else if (selectedQuizType === "en-ar") {
    showChoicesQuestion(
      question.english,
      question.arabic,
      "arabic"
    );
  } else {
    showChoicesQuestion(
      question.arabic,
      question.english,
      "english"
    );
  }
}

function showChoicesQuestion(questionTitle, correctAnswer, type) {
  let quizBox = document.getElementById("quizBox");

  let options = [correctAnswer];

  let wrongOptions = words
    .filter(word =>
      type === "arabic"
        ? word.arabic !== correctAnswer
        : word.english !== correctAnswer
    )
    .map(word =>
      type === "arabic"
        ? word.arabic
        : word.english
    );

  wrongOptions = [...new Set(wrongOptions)];

  while (options.length < 3 && wrongOptions.length > 0) {
    let randomIndex = Math.floor(Math.random() * wrongOptions.length);

    options.push(wrongOptions[randomIndex]);

    wrongOptions.splice(randomIndex, 1);
  }

  options = shuffle(options);

  quizBox.innerHTML = `
    <p>
      Question ${currentQuestion + 1}
      of ${currentQuizWords.length}
    </p>

    <div class="quiz-question">
      ${questionTitle}
    </div>
  `;

  options.forEach(option => {
    let btn = document.createElement("button");

    btn.className = "option";

    btn.textContent = option;

    btn.onclick = function () {
      if (option === correctAnswer) {
        btn.classList.add("correct");
        stats.correct++;
        quizScore++;
      } else {
        btn.classList.add("wrong");
        stats.wrong++;

        let question = currentQuizWords[currentQuestion];
        question.mistakes++;
      }

      saveData();

      currentQuestion++;

      setTimeout(() => {
        showQuestion();
      }, 1000);
    };

    quizBox.appendChild(btn);
  });
}

function showTypingQuestion(question) {
  let quizBox = document.getElementById("quizBox");

  quizBox.innerHTML = `
    <p>
      Question ${currentQuestion + 1}
      of ${currentQuizWords.length}
    </p>

    <div class="quiz-question">
      Write the English word for:
      <br><br>
      "${question.arabic}"
    </div>

    <input type="text" id="typingAnswer" placeholder="Type the word">

    <button class="main-btn" onclick="checkTypingAnswer()">
      Submit
    </button>
  `;
}

function checkTypingAnswer() {
  let input = document
    .getElementById("typingAnswer")
    .value
    .trim()
    .toLowerCase();

  let question = currentQuizWords[currentQuestion];

  let correct = question.english.toLowerCase();

  if (input === correct) {
    quizScore++;
    stats.correct++;
  } else {
    stats.wrong++;
    question.mistakes++;
  }

  saveData();

  currentQuestion++;

  setTimeout(() => {
    showQuestion();
  }, 1000);
}

function updateHome() {
  let categories = [...new Set(words.map(word => word.category))];

  document.getElementById("homeTotalWords").textContent = words.length;
  document.getElementById("homeTotalCategories").textContent = categories.length;
  document.getElementById("homeLastScore").textContent = stats.lastScore;
  document.getElementById("homeStreak").textContent = stats.streak + " 🔥";
}

function updateStreak() {
  let today = new Date().toDateString();

  if (stats.lastVisit === "") {
    stats.streak = 1;
  } else {
    let last = new Date(stats.lastVisit);
    let now = new Date(today);

    let diff = (now - last) / (1000 * 60 * 60 * 24);

    if (diff === 1) {
      stats.streak++;
    } else if (diff > 1) {
      stats.streak = 1;
    }
  }

  stats.lastVisit = today;

  saveData();
}

function shuffle(array) {
  return array.sort(() => Math.random() - 0.5);
}

updateCategories();
updateHome();
displayWords();