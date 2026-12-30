import historias from '../../content/historias.json';
import type { Historia } from './tipos';

/** Lo que sabe don Víctor. Para ampliarla basta con añadir historias a `content/historias.json`. */
export const HISTORIAS = historias as Historia[];
