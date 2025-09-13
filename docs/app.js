// A1Z26 Trainer — no build, Tailwind CDN
// See SPEC.md for detailed behavior and UI design.

(() => {
  const ALPHABET = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
  const RANGES = {
    AG: [0, 6], // A..G (7)
    HN: [7, 13], // H..N (7)
    OU: [14, 20], // O..U (7)
    VZ: [21, 25], // V..Z (5)
    AZ: [0, 25], // A..Z (26)
  };

  // Elements
  const tabTable = document.getElementById('tab-table');
  const tabQuiz = document.getElementById('tab-quiz');
  const viewTable = document.getElementById('view-table');
  const viewQuiz = document.getElementById('view-quiz');

  // Table view
  const tableGrid = document.getElementById('table-grid');

  // Quiz view — setup
  const quizSetup = document.getElementById('quiz-setup');
  const quizRunning = document.getElementById('quiz-running');
  const quizResult = document.getElementById('quiz-result');
  const quizRangeButtons = Array.from(document.querySelectorAll('#quiz-range .q-range'));
  const azPrimaryBtn = document.getElementById('q-range-az');
  const dirN2A = document.getElementById('dir-n2a');
  const dirA2N = document.getElementById('dir-a2n');
  const questionCountWrap = document.getElementById('questionCountWrap');
  const questionCountInput = document.getElementById('questionCount');
  const startBtn = document.getElementById('start');

  // Quiz view — running
  const progressText = document.getElementById('progressText');
  const progressBar = document.getElementById('progressBar');
  const promptEl = document.getElementById('prompt');
  const answerForm = document.getElementById('answerForm');
  const answerInput = document.getElementById('answerInput');
  const feedbackEl = document.getElementById('feedback');

  // Quiz view — result
  const resultScore = document.getElementById('result-score');
  const resultTime = document.getElementById('result-time');
  const resultTable = document.getElementById('result-table');
  const retryBtn = document.getElementById('retry');
  const backToSetupBtn = document.getElementById('backToSetup');

  // State
  const state = {
    view: 'table',
    rangeKey: 'AZ',
    direction: 'N2A',
    questionCount: 10, // AZ only
    queue: [], // {prompt, answer}
    i: 0,
    startedAt: 0,
    finishedAt: 0,
    results: [], // {prompt, expected, user, correct, tStart, tEnd}
  };

  // Helpers
  function letterToNumber(ch) {
    const c = String(ch || '').toUpperCase();
    const code = c.charCodeAt(0) - 64; // 'A' -> 1
    return code >= 1 && code <= 26 ? code : NaN;
  }

  function numberToLetter(n) {
    const num = Number(n);
    if (num >= 1 && num <= 26) return String.fromCharCode(64 + num);
    return '';
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function pickUnique(array, n) {
    const copy = array.slice();
    shuffle(copy);
    return copy.slice(0, Math.min(n, copy.length));
  }

  // View switching
  function resetQuizToSetup() {
    state.queue = [];
    state.i = 0;
    state.results = [];
    state.startedAt = 0;
    state.finishedAt = 0;
    if (feedbackEl) feedbackEl.textContent = '';
    quizRunning.classList.add('hidden');
    quizResult.classList.add('hidden');
    quizSetup.classList.remove('hidden');
    configureAnswerInput();
  }

  function setView(view) {
    state.view = view;
    const tableActive = view === 'table';
    viewTable.classList.toggle('hidden', !tableActive);
    viewQuiz.classList.toggle('hidden', tableActive);
    tabTable.setAttribute('aria-selected', tableActive ? 'true' : 'false');
    tabQuiz.setAttribute('aria-selected', !tableActive ? 'true' : 'false');
    if (!tableActive) {
      // switching to quiz resets it to setup
      resetQuizToSetup();
    }
  }

  tabTable?.addEventListener('click', () => setView('table'));
  tabQuiz?.addEventListener('click', () => setView('quiz'));

  // Build table grid
  function renderTableGrid() {
    tableGrid.innerHTML = '';
    ALPHABET.forEach((ch, idx) => {
      const card = document.createElement('div');
      card.className = 'rounded-lg border bg-white p-3 text-center hover:shadow-sm';
      card.dataset.index = String(idx);
      card.innerHTML = `
        <div class="text-xl font-semibold">${ch}</div>
        <div class="text-slate-500">${idx + 1}</div>
      `;
      tableGrid.appendChild(card);
    });
  }

  // Quiz setup interactions
  function updateQuestionCountEnable() {
    const az = state.rangeKey === 'AZ';
    questionCountInput.disabled = !az;
  }

  function updateRangeActiveUI() {
    // AZ primary
    if (azPrimaryBtn) azPrimaryBtn.setAttribute('data-active', state.rangeKey === 'AZ' ? 'true' : 'false');
    // chips
    quizRangeButtons.forEach((b) => b.setAttribute('data-active', b.dataset.range === state.rangeKey ? 'true' : 'false'));
  }

  quizRangeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.rangeKey = btn.dataset.range;
      updateRangeActiveUI();
      updateQuestionCountEnable();
      configureAnswerInput();
    });
  });

  azPrimaryBtn?.addEventListener('click', () => {
    state.rangeKey = 'AZ';
    updateRangeActiveUI();
    updateQuestionCountEnable();
    configureAnswerInput();
  });

  dirN2A?.addEventListener('change', () => {
    if (dirN2A.checked) state.direction = 'N2A';
    configureAnswerInput();
  });
  dirA2N?.addEventListener('change', () => {
    if (dirA2N.checked) state.direction = 'A2N';
    configureAnswerInput();
  });

  questionCountInput?.addEventListener('input', () => {
    let v = parseInt(questionCountInput.value, 10);
    if (Number.isNaN(v)) v = 10;
    state.questionCount = clamp(v, 1, 26);
    questionCountInput.value = String(state.questionCount);
  });

  // Answer input configuration based on direction
  function rangeLabelLetters() {
    const [s, e] = RANGES[state.rangeKey];
    return `${ALPHABET[s]}-${ALPHABET[e]}`;
  }

  function rangeLabelNumbers() {
    const [s, e] = RANGES[state.rangeKey];
    return `${s + 1}-${e + 1}`;
  }

  function configureAnswerInput() {
    if (state.direction === 'A2N') {
      // expecting number 1..26
      answerInput.type = 'number';
      answerInput.min = '1';
      answerInput.max = '26';
      answerInput.maxLength = 2;
      answerInput.value = '';
      answerInput.placeholder = rangeLabelNumbers();
      answerInput.inputMode = 'numeric';
    } else {
      // expecting letter A..Z
      answerInput.type = 'text';
      answerInput.removeAttribute('min');
      answerInput.removeAttribute('max');
      answerInput.maxLength = 1;
      answerInput.value = '';
      answerInput.placeholder = rangeLabelLetters();
      answerInput.inputMode = 'latin';
    }
  }

  // Input sanitization and UPPERCASE for N2A letter answers
  answerInput?.addEventListener('input', () => {
    if (state.direction === 'N2A') {
      const v = answerInput.value.replace(/[^a-zA-Z]/g, '').slice(0, 1).toUpperCase();
      answerInput.value = v;
    } else {
      const v = answerInput.value.replace(/\D/g, '').slice(0, 2);
      answerInput.value = v;
    }
  });

  // Build questions
  function buildQuestions(rangeKey, direction, countAZ) {
    const [s, e] = RANGES[rangeKey];
    const pool = ALPHABET.slice(s, e + 1);
    const targets = rangeKey === 'AZ' ? pickUnique(pool, countAZ) : pool.slice();
    const q = targets.map((t) => {
      if (direction === 'N2A') {
        return { prompt: String(letterToNumber(t)), answer: t };
      } else {
        return { prompt: t, answer: String(letterToNumber(t)) };
      }
    });
    return shuffle(q);
  }

  // Start quiz
  startBtn?.addEventListener('click', () => {
    // read direction and count
    state.direction = dirA2N.checked ? 'A2N' : 'N2A';
    if (state.rangeKey === 'AZ') {
      let v = parseInt(questionCountInput.value, 10);
      if (Number.isNaN(v)) v = 10;
      state.questionCount = clamp(v, 1, 26);
      questionCountInput.value = String(state.questionCount);
    }

    state.queue = buildQuestions(state.rangeKey, state.direction, state.questionCount);
    state.i = 0;
    state.results = [];
    state.startedAt = Date.now();
    state.finishedAt = 0;

    quizSetup.classList.add('hidden');
    quizResult.classList.add('hidden');
    quizRunning.classList.remove('hidden');

    configureAnswerInput();
    renderCurrentQuestion();
    answerInput.focus();
  });

  function renderCurrentQuestion() {
    const total = state.queue.length;
    const idx = state.i;
    progressText.textContent = `${idx + 1}/${total}`;
    const pct = Math.round((idx / total) * 100);
    progressBar.style.width = `${pct}%`;
    promptEl.textContent = state.queue[idx]?.prompt ?? '–';
    feedbackEl.textContent = '';
    answerInput.value = '';
  }

  function finishQuiz() {
    state.finishedAt = Date.now();

    const total = state.queue.length;
    const correctCount = state.results.filter((r) => r.correct).length;
    resultScore.textContent = `${correctCount}/${total}`;
    const secs = ((state.finishedAt - state.startedAt) / 1000).toFixed(1);
    resultTime.textContent = `${secs}s`;

    // render single horizontal result table (one column per question)
    if (resultTable) {
      resultTable.innerHTML = '';

      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      const corner = document.createElement('th');
      corner.className = 'px-3 py-2 text-left text-slate-600 border-b';
      corner.textContent = '';
      headRow.appendChild(corner);
      state.results.forEach((_, i) => {
        const th = document.createElement('th');
        th.className = 'px-3 py-2 text-center font-semibold border-b';
        th.textContent = String(i + 1);
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);

      const tbody = document.createElement('tbody');
      const rows = [
        { label: 'Question', values: state.results.map(r => r.prompt) },
        { label: 'Your Answer', values: state.results.map(r => r.user) },
        { label: 'Correct Answer', values: state.results.map(r => r.expected) },
        { label: 'Result', values: state.results.map(r => r.correct) },
      ];

      rows.forEach(row => {
        const tr = document.createElement('tr');
        const th = document.createElement('th');
        th.className = 'px-3 py-2 text-left whitespace-nowrap text-slate-700 border-b';
        th.textContent = row.label;
        tr.appendChild(th);
        row.values.forEach((val, i) => {
          const td = document.createElement('td');
          const isResult = row.label === 'Result';
          td.className = 'px-3 py-2 text-center border-b';
          if (isResult) {
            const ok = Boolean(val);
            const src = ok
              ? 'https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/2705.svg' // white heavy check mark (green)
              : 'https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/274c.svg'; // cross mark (red)
            td.innerHTML = `<img src="${src}" alt="${ok ? 'Correct' : 'Incorrect'}" class="inline-block w-5 h-5" loading="lazy">`;
          } else {
            td.textContent = String(val);
          }
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });

      resultTable.appendChild(thead);
      resultTable.appendChild(tbody);
    }

    quizRunning.classList.add('hidden');
    quizResult.classList.remove('hidden');
  }

  // Handle answer submit
  answerForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const idx = state.i;
    const q = state.queue[idx];
    if (!q) return;

    let raw = answerInput.value.trim();
    if (!raw) return; // do not skip on empty

    let normalized;
    if (state.direction === 'N2A') {
      // expect letter
      normalized = String(raw).toUpperCase();
      // validate A-Z
      if (!/^[A-Z]$/.test(normalized)) {
        feedbackEl.textContent = 'Enter a single letter A–Z';
        return;
      }
    } else {
      // expect number 1..26
      const n = parseInt(raw, 10);
      if (!Number.isFinite(n) || n < 1 || n > 26) {
        feedbackEl.textContent = 'Enter a number from 1 to 26';
        return;
      }
      normalized = String(n);
    }

    const expected = q.answer;
    const correct = normalized === expected;
    const now = Date.now();
    state.results.push({
      prompt: q.prompt,
      expected,
      user: normalized,
      correct,
      tStart: now, // per-question timing kept simple
      tEnd: now,
    });

    if (correct) {
      feedbackEl.className = 'min-h-[1.5rem] text-center text-sm text-green-600';
      feedbackEl.textContent = 'Correct!';
    } else {
      feedbackEl.className = 'min-h-[1.5rem] text-center text-sm text-red-600';
      feedbackEl.textContent = `Incorrect. The correct answer is ${expected}`;
    }

    const delay = correct ? 600 : 1100;
    setTimeout(() => {
      state.i += 1;
      if (state.i >= state.queue.length) {
        finishQuiz();
      } else {
        renderCurrentQuestion();
        answerInput.focus();
      }
    }, delay);
  });

  // Result actions
  retryBtn?.addEventListener('click', () => {
    // rebuild with same settings
    state.queue = buildQuestions(state.rangeKey, state.direction, state.questionCount);
    state.i = 0;
    state.results = [];
    state.startedAt = Date.now();
    state.finishedAt = 0;
    quizResult.classList.add('hidden');
    quizRunning.classList.remove('hidden');
    configureAnswerInput();
    renderCurrentQuestion();
    answerInput.focus();
  });

  backToSetupBtn?.addEventListener('click', () => {
    quizResult.classList.add('hidden');
    quizSetup.classList.remove('hidden');
  });

  // Init
  function init() {
    renderTableGrid();
    // Default to AZ visibly and in state
    state.rangeKey = 'AZ';
    updateRangeActiveUI();
    updateQuestionCountEnable();
    configureAnswerInput();
  }

  init();
})();
