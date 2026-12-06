import { readJSON, writeJSON } from '../utils/storage.js';

const levels = ['beginner', 'intermediate', 'advanced'];
const levelNames = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
const areas = {
  electrical: {
    title: 'Electrical Maintenance',
    subtitle: 'Manutenção Técnica Elétrica',
    intro:
      'English for maintenance teams: describe a fault, work safely, and report what you found. Always follow site procedures and local electrical safety rules.',
    lessons: [
      {
        title: 'Tools and equipment',
        words: [
          ['multimeter', 'multímetro'],
          ['voltage tester', 'testador de tensão'],
          ['insulated screwdriver', 'chave de fenda isolada'],
          ['wire stripper', 'alicate desencapador'],
          ['cable', 'cabo elétrico'],
          ['circuit breaker', 'disjuntor'],
          ['fuse', 'fusível'],
          ['distribution board', 'quadro de distribuição'],
        ],
      },
      {
        title: 'Fault finding and checks',
        words: [
          ['power supply', 'alimentação elétrica'],
          ['live wire', 'fio energizado'],
          ['earth wire', 'fio terra'],
          ['short circuit', 'curto-circuito'],
          ['loose connection', 'conexão frouxa'],
          ['overload', 'sobrecarga'],
          ['voltage', 'tensão'],
          ['continuity test', 'teste de continuidade'],
        ],
      },
      {
        title: 'Safety and maintenance',
        words: [
          ['isolate the supply', 'isolar a alimentação'],
          ['protective equipment', 'equipamento de proteção'],
          ['warning sign', 'sinal de aviso'],
          ['inspection', 'inspeção'],
          ['preventive maintenance', 'manutenção preventiva'],
          ['work order', 'ordem de serviço'],
          ['lockout and tagout', 'bloqueio e etiquetagem'],
          ['out of service', 'fora de serviço'],
        ],
      },
      {
        title: 'Useful phrases',
        phrases: [
          ['The circuit is isolated.', 'O circuito está isolado.'],
          ['This breaker keeps tripping.', 'Este disjuntor continua desarmando.'],
          ['I found a loose connection in the panel.', 'Encontrei uma conexão frouxa no quadro.'],
          ['The equipment is safe to use now.', 'O equipamento está seguro para uso agora.'],
          [
            'Please keep clear while I test the circuit.',
            'Por favor, mantenha distância enquanto testo o circuito.',
          ],
          [
            'I have logged the fault and the parts we need.',
            'Registrei a falha e as peças necessárias.',
          ],
        ],
      },
    ],
    dialogues: {
      Technician: [
        ['Supervisor', 'The lighting circuit is down in the east corridor.'],
        ['Technician', 'I will isolate the circuit and check the distribution board.'],
        ['Supervisor', 'Please put up a warning sign before you start.'],
        ['Technician', 'Understood. I will record the fault and update the work order.'],
      ],
      Supervisor: [
        ['Technician', 'The lighting circuit is down in the east corridor.'],
        ['Supervisor', 'Is the area safe, and has the supply been isolated?'],
        ['Technician', 'Yes. I have isolated it and put up a warning sign.'],
        ['Supervisor', 'Thank you. Record the cause and parts required in the work order.'],
      ],
    },
  },
  healthcare: {
    title: 'HealthCare',
    subtitle: 'Assistência e cuidados de saúde',
    intro:
      'Practical English for respectful care, daily routines and clear handovers. Follow your role, workplace policies and the care plan.',
    lessons: [
      {
        title: 'People and places',
        words: [
          ['patient', 'paciente'],
          ['resident', 'residente'],
          ['care assistant', 'cuidador(a)'],
          ['nurse', 'enfermeiro(a)'],
          ['ward', 'enfermaria'],
          ['care plan', 'plano de cuidados'],
          ['appointment', 'consulta'],
          ['family member', 'familiar'],
        ],
      },
      {
        title: 'Daily care and comfort',
        words: [
          ['mobility', 'mobilidade'],
          ['walking frame', 'andador'],
          ['wheelchair', 'cadeira de rodas'],
          ['call bell', 'campainha de chamada'],
          ['meal assistance', 'auxílio na alimentação'],
          ['personal care', 'higiene e cuidados pessoais'],
          ['pain relief', 'alívio da dor'],
          ['make comfortable', 'deixar confortável'],
        ],
      },
      {
        title: 'Observations and handover',
        words: [
          ['temperature', 'temperatura'],
          ['blood pressure', 'pressão arterial'],
          ['pulse', 'pulso'],
          ['breathing', 'respiração'],
          ['symptom', 'sintoma'],
          ['record', 'registrar'],
          ['handover', 'passagem de turno'],
          ['urgent', 'urgente'],
        ],
      },
      {
        title: 'Useful phrases',
        phrases: [
          ['How are you feeling today?', 'Como você está se sentindo hoje?'],
          ['Would you like me to help you sit up?', 'Quer que eu ajude você a se sentar?'],
          [
            'Please use the call bell if you need help.',
            'Por favor, use a campainha se precisar de ajuda.',
          ],
          ['Are you feeling any pain?', 'Você está sentindo alguma dor?'],
          ['I will let the nurse know straight away.', 'Vou avisar o enfermeiro imediatamente.'],
          ['The patient ate half of their lunch.', 'O paciente comeu metade do almoço.'],
        ],
      },
    ],
    dialogues: {
      'Care assistant': [
        ['Care assistant', 'Good morning, Maria. How are you feeling today?'],
        ['Patient', 'I feel a little uncomfortable when I stand.'],
        [
          'Care assistant',
          'Thank you for telling me. Would you like help with your walking frame?',
        ],
        ['Patient', 'Yes, please.'],
        ['Care assistant', 'I will stay with you and let the nurse know about the discomfort.'],
      ],
      Nurse: [
        ['Care assistant', 'Maria felt uncomfortable when standing and needed her walking frame.'],
        ['Nurse', 'Did she report any pain or other symptoms?'],
        ['Care assistant', 'She said she felt uncomfortable. I stayed with her and recorded it.'],
        ['Nurse', 'Thank you. I will assess her and update the care plan if needed.'],
      ],
    },
  },
};

function makeWord([english, portuguese], key, level, index, learned) {
  const item = document.createElement('li');
  item.className = 'word';
  const id = `${key}-${english}`;
  item.dataset.level = level;
  const text = document.createElement('div');
  text.className = 'text';
  const en = document.createElement('span');
  en.className = 'en';
  en.textContent = english;
  const pt = document.createElement('span');
  pt.className = 'pt';
  pt.lang = 'pt';
  pt.textContent = portuguese;
  text.append(en, pt);
  const actions = document.createElement('div');
  actions.className = 'area-word-actions';
  const checkLabel = document.createElement('label');
  checkLabel.className = 'area-learn';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.dataset.learn = id;
  checkbox.checked = learned.has(id);
  checkLabel.append(checkbox, document.createTextNode('Aprendi'));
  const speak = document.createElement('button');
  speak.className = 'speak';
  speak.type = 'button';
  speak.dataset.say = english;
  speak.setAttribute('aria-label', `Hear ${english}`);
  actions.append(checkLabel, speak);
  item.append(text, actions);
  item.dataset.index = String(index);
  return item;
}

function makePhrase([english, portuguese], level) {
  const item = document.createElement('article');
  item.className = 'phrase';
  item.dataset.level = level;
  const text = document.createElement('div');
  text.className = 'phrase__text';
  const en = document.createElement('span');
  en.className = 'en';
  en.textContent = english;
  const pt = document.createElement('span');
  pt.className = 'pt';
  pt.lang = 'pt';
  pt.textContent = portuguese;
  text.append(en, pt);
  const button = document.createElement('button');
  button.className = 'speak';
  button.type = 'button';
  button.dataset.say = english;
  button.setAttribute('aria-label', `Hear ${english}`);
  item.append(text, button);
  return item;
}

function progressState(key) {
  const value = readJSON(`areas.${key}.learned.v1`, []);
  return new Set(Array.isArray(value) ? value : []);
}

function renderArea(key, root) {
  const area = areas[key];
  const learned = progressState(key);
  const heading = document.createElement('div');
  heading.className = 'area-heading';
  heading.innerHTML =
    '<button class="btn btn--ghost" type="button" data-back>← Todas as áreas</button><p class="eyebrow eyebrow--dark">Trilha de inglês profissional</p><h2></h2><p class="area-heading__pt" lang="pt"></p><p class="area-heading__intro"></p><label class="area-filter">Buscar nesta trilha<input type="search" placeholder="Ex.: multimeter, patient…" autocomplete="off"></label>';
  heading.querySelector('h2').textContent = area.title;
  heading.querySelector('.area-heading__pt').textContent = area.subtitle;
  heading.querySelector('.area-heading__intro').textContent = area.intro;
  root.replaceChildren(heading);

  const progress = document.createElement('section');
  progress.className = 'area-progress';
  progress.innerHTML =
    '<div><strong>Meu progresso</strong><span data-progress-copy></span></div><div class="progress" role="progressbar" aria-label="Palavras aprendidas"><div class="progress__bar" data-progress-bar></div></div><button class="btn btn--ghost" type="button" data-reset-progress>Limpar progresso</button>';
  root.append(progress);
  const wordCount = area.lessons.reduce((sum, lesson) => sum + (lesson.words?.length ?? 0), 0);
  const progressCopy = progress.querySelector('[data-progress-copy]');
  const progressBar = progress.querySelector('[data-progress-bar]');
  const updateProgress = () => {
    const count = learned.size;
    progressCopy.textContent = `${count} de ${wordCount} palavras marcadas como aprendidas`;
    progressBar.style.width = `${wordCount ? (count / wordCount) * 100 : 0}%`;
    progress.querySelector('[role=progressbar]').setAttribute('aria-valuenow', String(count));
    progress.querySelector('[role=progressbar]').setAttribute('aria-valuemax', String(wordCount));
    progress.querySelector('[data-reset-progress]').disabled = count === 0;
  };
  updateProgress();
  root.addEventListener('change', (event) => {
    if (!event.target.matches('[data-learn]')) return;
    const { dataset, checked } = event.target;
    if (checked) learned.add(dataset.learn);
    else learned.delete(dataset.learn);
    writeJSON(`areas.${key}.learned.v1`, [...learned]);
    updateProgress();
  });
  progress.querySelector('[data-reset-progress]').addEventListener('click', () => {
    learned.clear();
    root.querySelectorAll('[data-learn]').forEach((input) => {
      input.checked = false;
    });
    writeJSON(`areas.${key}.learned.v1`, []);
    updateProgress();
  });

  const levelBar = document.createElement('div');
  levelBar.className = 'area-levels';
  levelBar.innerHTML =
    '<strong>Nível:</strong><span>O quiz e o vocabulário acompanham o nível selecionado.</span>';
  levels.forEach((level) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = `${key}-level`;
    radio.value = level;
    radio.checked = level === 'beginner';
    label.append(radio, document.createTextNode(levelNames[level]));
    levelBar.append(label);
  });
  root.append(levelBar);
  const lessonNodes = [];
  area.lessons.forEach((lesson, lessonIndex) => {
    const section = document.createElement('section');
    section.className = 'lesson';
    section.id = `area-${key}-${lessonIndex + 1}`;
    const details = document.createElement('details');
    details.open = lessonIndex === 0;
    const summary = document.createElement('summary');
    summary.className = 'lesson__summary';
    summary.innerHTML = `<span class="num" aria-hidden="true">${String(lessonIndex + 1).padStart(2, '0')}</span><h3 class="sumtitle"><span class="sumtitle__en"></span><span class="sumtitle__pt" lang="pt">Estude vocabulário e frases do ambiente de trabalho</span></h3><span class="arrow" aria-hidden="true"></span>`;
    summary.querySelector('.sumtitle__en').textContent = lesson.title;
    const content = document.createElement('div');
    content.className = 'content';
    if (lesson.words) {
      const list = document.createElement('ul');
      list.className = 'grid';
      lesson.words.forEach((word, index) =>
        list.append(
          makeWord(word, key, levels[Math.min(2, Math.floor(index / 3))], index, learned),
        ),
      );
      content.append(list);
    }
    if (lesson.phrases) {
      const list = document.createElement('div');
      list.className = 'phrase-list';
      lesson.phrases.forEach((phrase, index) =>
        list.append(makePhrase(phrase, levels[Math.min(2, Math.floor(index / 2))])),
      );
      content.append(list);
    }
    details.append(summary, content);
    section.append(details);
    root.append(section);
    lessonNodes.push(section);
  });

  const levelChange = () => {
    const selected = root.querySelector(`input[name="${key}-level"]:checked`).value;
    const max = levels.indexOf(selected);
    root.querySelectorAll('[data-level]').forEach((item) => {
      item.hidden = levels.indexOf(item.dataset.level) > max;
    });
    lessonNodes.forEach((section) => {
      section.hidden = !section.querySelector('[data-level]:not([hidden])');
    });
    quizInfo.textContent = `Quiz ${levelNames[selected]} • melhor resultado: ${readBest(key, selected)}`;
  };
  levelBar.addEventListener('change', levelChange);

  const dialogue = document.createElement('section');
  dialogue.className = 'area-dialogue';
  dialogue.id = 'area-speaking';
  dialogue.innerHTML =
    '<div class="area-dialogue__head"><div><p class="eyebrow eyebrow--dark">Speaking practice</p><h3>Prática de diálogo por função</h3></div><label>Seu papel<select data-role></select></label></div><div class="area-dialogue__lines" data-dialogue-lines></div>';
  const roleSelect = dialogue.querySelector('[data-role]');
  Object.keys(area.dialogues).forEach((role) => {
    const option = document.createElement('option');
    option.value = role;
    option.textContent = role;
    roleSelect.append(option);
  });
  const drawDialogue = () => {
    const lines = dialogue.querySelector('[data-dialogue-lines]');
    lines.replaceChildren();
    area.dialogues[roleSelect.value].forEach(([speaker, text]) => {
      const row = document.createElement('p');
      row.className = 'dialogue-line';
      const name = document.createElement('strong');
      name.textContent = speaker === roleSelect.value ? 'Você' : speaker;
      const words = document.createElement('span');
      words.textContent = text;
      const speak = document.createElement('button');
      speak.className = 'speak';
      speak.type = 'button';
      speak.dataset.say = text;
      speak.setAttribute('aria-label', `Hear ${text}`);
      row.append(name, words, speak);
      lines.append(row);
    });
  };
  roleSelect.addEventListener('change', drawDialogue);
  drawDialogue();
  root.append(dialogue);

  const quiz = document.createElement('section');
  quiz.className = 'area-quiz';
  quiz.innerHTML =
    '<div class="area-quiz__head"><div><p class="eyebrow eyebrow--dark">Quick practice</p><h3>Quiz da trilha</h3><p data-quiz-info></p></div><button class="btn btn--primary" type="button" data-start-quiz>Começar quiz</button></div><div class="area-quiz__body" data-quiz-body hidden></div>';
  const quizInfo = quiz.querySelector('[data-quiz-info]');
  const body = quiz.querySelector('[data-quiz-body]');
  let quizRound = [],
    quizIndex = 0,
    score = 0;
  const questionsFor = (level) =>
    area.lessons
      .flatMap((lesson) =>
        (lesson.words ?? []).map(([en, pt], index) => ({
          level: levels[Math.min(2, Math.floor(index / 3))],
          prompt: `What does “${en}” mean?`,
          answer: pt,
          choices: [
            pt,
            ...(lesson.words ?? [])
              .filter((_, i) => i !== index)
              .slice(0, 3)
              .map((word) => word[1]),
          ],
        })),
      )
      .filter((q) => levels.indexOf(q.level) <= levels.indexOf(level));
  const readBest = (areaKey, level) => {
    const scores = readJSON(`areas.${areaKey}.quiz-best.v1`, {});
    return scores[level] ? `${scores[level].score}/${scores[level].total}` : '—';
  };
  const renderQuestion = () => {
    const question = quizRound[quizIndex];
    body.replaceChildren();
    if (!question) {
      const result = document.createElement('p');
      result.className = 'area-quiz__result';
      result.textContent = `Você acertou ${score} de ${quizRound.length}.`;
      body.append(result);
      const again = document.createElement('button');
      again.className = 'btn btn--primary';
      again.type = 'button';
      again.textContent = 'Tentar novamente';
      again.addEventListener('click', startQuiz);
      body.append(again);
      const scores = readJSON(`areas.${key}.quiz-best.v1`, {});
      if (
        !scores[levelBar.querySelector('input:checked').value] ||
        score > scores[levelBar.querySelector('input:checked').value].score
      ) {
        const level = levelBar.querySelector('input:checked').value;
        scores[level] = { score, total: quizRound.length };
        writeJSON(`areas.${key}.quiz-best.v1`, scores);
      }
      quizInfo.textContent = `Quiz ${levelNames[levelBar.querySelector('input:checked').value]} • melhor resultado: ${readBest(key, levelBar.querySelector('input:checked').value)}`;
      return;
    }
    const title = document.createElement('p');
    title.className = 'area-quiz__question';
    title.textContent = `${quizIndex + 1}/${quizRound.length} — ${question.prompt}`;
    body.append(title);
    [...new Set(question.choices)]
      .slice(0, 4)
      .sort(() => Math.random() - 0.5)
      .forEach((choice) => {
        const button = document.createElement('button');
        button.className = 'option';
        button.type = 'button';
        button.textContent = choice;
        button.addEventListener('click', () => {
          const isCorrect = choice === question.answer;
          if (isCorrect) score += 1;
          body.querySelectorAll('button.option').forEach((option) => {
            option.disabled = true;
            if (option.textContent === question.answer) option.classList.add('correct');
          });
          if (!isCorrect) button.classList.add('wrong');
          const next = document.createElement('button');
          next.className = 'btn btn--primary';
          next.type = 'button';
          next.textContent =
            quizIndex === quizRound.length - 1 ? 'Ver resultado' : 'Próxima pergunta';
          next.addEventListener('click', () => {
            quizIndex += 1;
            renderQuestion();
          });
          body.append(next);
        });
        body.append(button);
      });
  };
  function startQuiz() {
    const selected = levelBar.querySelector('input:checked').value;
    const bank = questionsFor(selected).sort(() => Math.random() - 0.5);
    quizRound = bank.slice(0, Math.min(5, bank.length));
    quizIndex = 0;
    score = 0;
    body.hidden = false;
    renderQuestion();
  }
  quiz.querySelector('[data-start-quiz]').addEventListener('click', startQuiz);
  root.append(quiz);
  levelChange();
}

export function initAreas() {
  const picker = document.getElementById('area-picker');
  const kitchen = document.getElementById('kitchen-study');
  const view = document.getElementById('area-study');
  const nav = document.getElementById('section-nav');
  const navShell = nav?.closest('.nav-shell');
  const settings = document.getElementById('settings-screen');
  if (!picker || !kitchen || !view || !nav || !settings) return;
  if (navShell) navShell.hidden = true;
  let settingsReturn = 'picker';
  let settingsScrollY = 0;
  function showPicker() {
    settings.hidden = true;
    document.body.classList.remove('settings-open');
    picker.hidden = false;
    kitchen.hidden = true;
    view.hidden = true;
    nav.replaceChildren();
    nav.classList.remove('nav--wrap');
    if (navShell) navShell.hidden = true;
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('page-title')?.focus({ preventScroll: true });
  }
  function openArea(key) {
    if (key !== 'kitchen' && !areas[key]) key = 'kitchen';
    if (settings.hidden === false) {
      settings.hidden = true;
      document.body.classList.remove('settings-open');
    }
    picker.hidden = true;
    if (navShell) navShell.hidden = false;
    if (key === 'kitchen') {
      nav.classList.remove('nav--wrap');
      kitchen.hidden = false;
      view.hidden = true;
      nav.innerHTML =
        '<a class="nav__link" data-nav-link href="#s1">01 Utensils</a><a class="nav__link" data-nav-link href="#s2">02 Equipment</a><a class="nav__link" data-nav-link href="#s3">03 Verbs</a><a class="nav__link" data-nav-link href="#s4">04 Ingredients</a><a class="nav__link" data-nav-link href="#s5">05 Hygiene</a><a class="nav__link" data-nav-link href="#s6">06 Phrases</a><a class="nav__link" data-nav-link href="#s7">07 Chef instructions</a><a class="nav__link" data-nav-link href="#s8">08 Quantities</a><a class="nav__link" data-nav-link href="#s9">09 Dialogue</a><a class="nav__link" data-nav-link href="#s10">10 Essentials</a><a class="nav__link" data-nav-link href="#quiz">Quiz</a><button class="nav__link" type="button" data-area-home>⌂ Home</button><button class="nav__link" type="button" data-settings-open>⚙ Settings</button>';
      return;
    }
    kitchen.hidden = true;
    view.hidden = false;
    renderArea(key, view);
    nav.replaceChildren();
    nav.classList.add('nav--wrap');
    areas[key].lessons.forEach((lesson, index) => {
      const link = document.createElement('a');
      link.className = 'nav__link';
      link.href = `#area-${key}-${index + 1}`;
      link.textContent = lesson.title;
      nav.append(link);
    });
    const home = document.createElement('button');
    home.className = 'nav__link';
    home.type = 'button';
    home.dataset.areaHome = '';
    home.textContent = '⌂ Home';
    nav.append(home);
    const settingsButton = document.createElement('button');
    settingsButton.className = 'nav__link';
    settingsButton.type = 'button';
    settingsButton.dataset.settingsOpen = '';
    settingsButton.textContent = '⚙ Settings';
    nav.append(settingsButton);
  }
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const areaButton = event.target.closest('[data-area]');
    if (areaButton) {
      openArea(areaButton.dataset.area);
      return;
    }
    if (event.target.closest('[data-home], [data-area-home], [data-back]')) {
      showPicker();
      return;
    }
    if (event.target.closest('[data-settings-open]') && settings.hidden) {
      settingsReturn = !picker.hidden ? 'picker' : !kitchen.hidden ? 'kitchen' : 'area';
      settingsScrollY = window.scrollY;
      picker.hidden = true;
      kitchen.hidden = true;
      view.hidden = true;
      settings.hidden = false;
      document.body.classList.add('settings-open');
      if (navShell) navShell.hidden = true;
      settings.scrollIntoView({ behavior: 'smooth', block: 'start' });
      settings.querySelector('#settings-title')?.focus({ preventScroll: true });
      return;
    }
    if (event.target.closest('[data-settings-close]')) {
      settings.hidden = true;
      document.body.classList.remove('settings-open');
      picker.hidden = settingsReturn !== 'picker';
      kitchen.hidden = settingsReturn !== 'kitchen';
      view.hidden = settingsReturn !== 'area';
      if (navShell) navShell.hidden = settingsReturn === 'picker';
      document.querySelector('[data-settings-open]')?.focus({ preventScroll: true });
      window.scrollTo({ top: settingsScrollY, behavior: 'auto' });
      return;
    }
  });
  view.addEventListener('input', (event) => {
    if (!event.target.matches('.area-filter input')) return;
    const query = event.target.value.trim().toLocaleLowerCase();
    view.querySelectorAll('.lesson').forEach((section) => {
      const match = section.textContent.toLocaleLowerCase().includes(query);
      section.hidden = !match;
      if (query && match) section.querySelector('details').open = true;
    });
  });
}
