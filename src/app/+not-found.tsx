import { Redirect } from 'expo-router';

/** Cualquier dirección desconocida lleva a la sala de entrada. */
export default function NoEncontrada() {
  return <Redirect href="/" />;
}
