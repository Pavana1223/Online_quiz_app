// ---------- State ----------
let state = {
  index: 0,
  score: 0,
  questions: [] // load this with your quiz data (from data/sample-quiz.json or API)
};

const DEFAULT_TIME_PER_Q = 20; // fallback
let timerInterval = null;
let remainingSeconds = 0;

// ---------- UI refs ----------
const qEl = document.getElementById('question');
const optionsEl = document.getElementById('options');
const nextBtn = document.getElementById('nextBtn');
const timerEl = document.getElementById('timer');
const progressEl = document.getElementById('progress');
const statusEl = document.getElementById('status'); // aria-live

// ---------- Helpers (if not already present) ----------
function decodeHtml(html) {
  const txt = document.createElement('textarea');
  txt.innerHTML = html;
  return txt.value;
}
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// normalize/case-insensitive compare
function normalize(s){ return String(s || '').trim().toLowerCase(); }
function isSameAnswer(a,b){ return normalize(a) === normalize(b); }

// ---------- 6.2 renderQuestion ----------
function renderQuestion(questionObj) {
  // Update progress
  progressEl.textContent = `Question ${state.index + 1} / ${state.questions.length}`;

  // show question
  qEl.textContent = decodeHtml(questionObj.question);

  // clear previous options
  optionsEl.innerHTML = '';

  // create shuffled answers
  const answers = shuffle([questionObj.correct_answer, ...questionObj.incorrect_answers]);

  answers.forEach(ans => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn';
    btn.textContent = decodeHtml(ans);
    btn.dataset.value = ans; // for robust comparison
    btn.addEventListener('click', () => handleAnswerClick(ans, questionObj.correct_answer, btn));
    optionsEl.appendChild(btn);
  });

  // start timer for this question
  startTimer(questionObj.time_limit || DEFAULT_TIME_PER_Q);

  // disable Next until selection/time-up
  nextBtn.disabled = true;
}

// ---------- 6.3 handleAnswerClick ----------
function handleAnswerClick(selected, correct, btn) {
  // stop the timer
  clearInterval(timerInterval);

  // disable all options to prevent more clicks
  document.querySelectorAll('.option-btn').forEach(b => { b.disabled = true; b.classList.add('disabled'); });

  // check answer
  if (isSameAnswer(selected, correct)) {
    btn.classList.add('correct');
    state.score++;
    announce('Correct');
  } else {
    btn.classList.add('wrong');
    // highlight correct button
    const all = Array.from(document.querySelectorAll('.option-btn'));
    const correctBtn = all.find(b => isSameAnswer(b.textContent, correct));
    if (correctBtn) correctBtn.classList.add('correct');
    announce('Incorrect. Correct answer: ' + decodeHtml(correct));
  }

  // enable next button
  nextBtn.disabled = false;

  // optionally record the answer in state.answers for review
  state.answers = state.answers || [];
  state.answers.push({
    questionId: state.questions[state.index].id || state.index,
    selected,
    isCorrect: isSameAnswer(selected, correct),
    timeTaken: (state.questions[state.index].time_limit || DEFAULT_TIME_PER_Q) - remainingSeconds
  });
}

// ---------- 7.1 startTimer ----------
function startTimer(seconds) {
  // ensure no previous interval
  clearInterval(timerInterval);
  remainingSeconds = seconds;
  updateTimerUI(remainingSeconds);

  timerInterval = setInterval(() => {
    remainingSeconds--;
    updateTimerUI(remainingSeconds);
    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      onTimeUp();
    }
  }, 1000);
}

// ---------- 7.2 updateTimerUI ----------
function updateTimerUI(sec) {
  timerEl.textContent = `00:${String(Math.max(0, sec)).padStart(2, '0')}`;
  // (optional) update progress bar or class if time low
  if (sec <= 5) timerEl.classList.add('time-low');
  else timerEl.classList.remove('time-low');
}

// ---------- 7.3 onTimeUp ----------
function onTimeUp() {
  // disable options
  document.querySelectorAll('.option-btn').forEach(b => b.disabled = true);

  // highlight correct option
  const q = state.questions[state.index];
  const all = Array.from(document.querySelectorAll('.option-btn'));
  const correctBtn = all.find(b => isSameAnswer(b.textContent, q.correct_answer));
  if (correctBtn) correctBtn.classList.add('correct');

  // record as unanswered/wrong
  state.answers = state.answers || [];
  state.answers.push({
    questionId: q.id || state.index,
    selected: null,
    isCorrect: false,
    timeTaken: q.time_limit || DEFAULT_TIME_PER_Q
  });

  announce('Time is up');
  nextBtn.disabled = false;
}

// ---------- 8.1 updateScoreUI ----------
function updateScoreUI() {
  // update progress or a score label (if you have one)
  // here we update progress text to include score (optional)
  progressEl.textContent = `Question ${state.index + 1} / ${state.questions.length}  —  Score: ${state.score}`;
}

// ---------- 8.2 showToast (simple) ----------
function showToast(msg) {
  // quick placeholder (replace with styled toast later)
  // you could create a small toast element instead of alert
  // alert(msg);
  // better: write to aria-live region for screen readers
  announce(msg);
}

// announcement helper -> aria-live region
function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

// ---------- Next button wiring ----------
nextBtn.addEventListener('click', () => {
  // update score UI first
  updateScoreUI();

  // move to next or finish
  if (state.index < state.questions.length - 1) {
    state.index += 1;
    renderQuestion(state.questions[state.index]);
  } else {
    // quiz finished — show results
    clearInterval(timerInterval);
    showResults();
  }
});

// ---------- Example showResults (simple) ----------
function showResults() {
  // simple alert for now; replace with a result screen/modal
  alert(`Quiz finished! Score: ${state.score} / ${state.questions.length}`);
  // you can implement a full results view and persist attempt here
}

// ---------- Initialization example ----------
async function startQuizWithLocalData(path = 'data/sample-quiz.json') {
  const resp = await fetch(path);
  const questions = await resp.json();
  state.questions = questions;
  state.index = 0;
  state.score = 0;
  state.answers = [];
  renderQuestion(state.questions[0]);
}

// call startQuizWithLocalData() after DOM loaded or use your existing loader
// window.addEventListener('load', () => startQuizWithLocalData());
