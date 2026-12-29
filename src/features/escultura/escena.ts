// Puerta única al 3D: todo lo que usa three.js se pide de una vez, y solo cuando hace falta.
export { type EscenaBusto, montarBusto, type Postura } from './busto';
export { type EscenaPeana, montarPeana, type Reparto } from './peana';
export { type EscenaSala, type MedidasSala, montarSala } from '@/features/sala3d/montaje';
