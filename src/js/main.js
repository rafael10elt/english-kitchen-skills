import { initAccordionControls } from './modules/accordion.js';
import { initAreas } from './modules/areas.js';
import { initChecklist } from './modules/checklist.js';
import { initNavigation } from './modules/navigation.js';
import { initQuiz } from './modules/quiz.js';
import { initSearch } from './modules/search.js';
import { initSettings } from './modules/settings.js';
import { initSiteInfo } from './modules/site-info.js';
import { initSpeech } from './modules/speech.js';

document.documentElement.classList.add('js');

initAreas();
initChecklist();
initQuiz();
initSpeech();
initSettings();
initSiteInfo();
initSearch();
initNavigation();
initAccordionControls();
