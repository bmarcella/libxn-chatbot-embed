// Config nue (pas d'import 'vitest/config' : le binaire est emprunté à un paquet voisin si absent).
export default { test: { globals: false, environment: 'node', include: ['src/**/*.spec.ts'] } };
