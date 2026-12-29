import { start } from './start.js';

/* Test triggers (README, "Test states"). An ordinary visit never loads this file. */
const wanted = new URLSearchParams(location.search).get('state');
start(wanted ? (await import('./test-states.js')).testState(wanted) : null);
