// Barrel dei tipi dell'app.
// REGOLA (salvata in AGENT_INSTRUCTIONS.md, vale per sempre): tutte le interfacce
// vivono in src/types/ divise per area logica e hanno SEMPRE il prefisso I
// (es. IMyInterface). I componenti importano i tipi da qui ('@/types').
export * from './financial';
export * from './portfolio';
export * from './journal';
export * from './history';
export * from './api';
export * from './store';
export * from './charts';
export * from './components';
export * from './i18n';
