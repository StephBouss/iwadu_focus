import { describe, expect, it } from 'vitest';
import { formatDuration, formatFcfa } from './format';

const NB = ' ';

describe('formatFcfa', () => {
  it('sépare les milliers avec une espace insécable', () => {
    expect(formatFcfa(25000)).toBe(`25${NB}000${NB}FCFA`);
  });
  it('gère les millions', () => {
    expect(formatFcfa(1250000)).toBe(`1${NB}250${NB}000${NB}FCFA`);
  });
  it('ne sépare pas les petits montants', () => {
    expect(formatFcfa(999)).toBe(`999${NB}FCFA`);
    expect(formatFcfa(0)).toBe(`0${NB}FCFA`);
  });
  it('arrondit au franc entier', () => {
    expect(formatFcfa(1234.6)).toBe(`1${NB}235${NB}FCFA`);
  });
  it('garde le signe des montants négatifs', () => {
    expect(formatFcfa(-5000)).toBe(`-5${NB}000${NB}FCFA`);
  });
});

describe('formatDuration', () => {
  it('affiche les minutes seules sous une heure', () => {
    expect(formatDuration(45)).toBe(`45${NB}min`);
    expect(formatDuration(0)).toBe(`0${NB}min`);
  });
  it('affiche les heures pleines sans minutes', () => {
    expect(formatDuration(60)).toBe(`1${NB}h`);
  });
  it('affiche heures et minutes sur deux chiffres', () => {
    expect(formatDuration(390)).toBe(`6${NB}h${NB}30`);
    expect(formatDuration(125)).toBe(`2${NB}h${NB}05`);
  });
  it('ramène les valeurs négatives à zéro', () => {
    expect(formatDuration(-10)).toBe(`0${NB}min`);
  });
});
