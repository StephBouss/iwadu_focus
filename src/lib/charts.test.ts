import { describe, expect, it } from 'vitest';
import { barRatio, donutSegments, ringOffset, sparklineAreaPath, sparklineCoords, timeBarLevel } from './charts';

describe('ringOffset', () => {
  it("laisse la part non faite de l'anneau", () => {
    expect(ringOffset(3, 4, 100)).toBeCloseTo(25);
  });
  it('plafonne à un anneau plein', () => {
    expect(ringOffset(5, 4, 100)).toBe(0);
  });
  it('reste vide sans tâche prévue', () => {
    expect(ringOffset(0, 0, 100)).toBe(100);
  });
});

describe('timeBarLevel', () => {
  it('reste normal jusqu’à 85 %', () => {
    expect(timeBarLevel(300, 360)).toBe('ok');
    expect(timeBarLevel(306, 360)).toBe('ok');
  });
  it('passe en attention au-delà de 85 %', () => {
    expect(timeBarLevel(310, 360)).toBe('warning');
    expect(timeBarLevel(360, 360)).toBe('warning');
  });
  it('passe en dépassement au-delà de 100 %', () => {
    expect(timeBarLevel(361, 360)).toBe('over');
  });
  it('gère un temps disponible nul', () => {
    expect(timeBarLevel(0, 0)).toBe('ok');
    expect(timeBarLevel(10, 0)).toBe('over');
  });
});

describe('barRatio', () => {
  it('donne la proportion remplie', () => {
    expect(barRatio(180, 360)).toBe(0.5);
  });
  it('plafonne à 1', () => {
    expect(barRatio(500, 360)).toBe(1);
  });
  it('gère un temps disponible nul', () => {
    expect(barRatio(0, 0)).toBe(0);
    expect(barRatio(10, 0)).toBe(1);
  });
});

describe('donutSegments', () => {
  it('répartit la circonférence dans l’ordre des quadrants et saute les zéros', () => {
    expect(donutSegments({ do: 2, plan: 1, delegate: 1, later: 0 }, 100)).toEqual([
      { quadrant: 'do', length: 50, offset: 0 },
      { quadrant: 'plan', length: 25, offset: 50 },
      { quadrant: 'delegate', length: 25, offset: 75 },
    ]);
  });
  it('ne renvoie rien sans tâche', () => {
    expect(donutSegments({ do: 0, plan: 0, delegate: 0, later: 0 }, 100)).toEqual([]);
  });
});

describe('sparklineCoords', () => {
  it('place les points de gauche à droite, le maximum en haut', () => {
    expect(sparklineCoords([0, 5, 10], 100, 20, 0)).toEqual([
      { x: 0, y: 20 },
      { x: 50, y: 10 },
      { x: 100, y: 0 },
    ]);
  });
  it('garde une ligne en bas quand tout vaut zéro', () => {
    expect(sparklineCoords([0, 0], 100, 20, 0)).toEqual([
      { x: 0, y: 20 },
      { x: 100, y: 20 },
    ]);
  });
  it('centre un point unique', () => {
    expect(sparklineCoords([3], 100, 20, 0)).toEqual([{ x: 50, y: 0 }]);
  });
  it('ne renvoie rien sans valeur', () => {
    expect(sparklineCoords([], 100, 20)).toEqual([]);
  });
});

describe('sparklineAreaPath', () => {
  it("ferme l'aire sous la courbe jusqu'en bas", () => {
    expect(
      sparklineAreaPath(
        [
          { x: 0, y: 20 },
          { x: 50, y: 10 },
          { x: 100, y: 0 },
        ],
        20,
      ),
    ).toBe('M0,20 L50,10 L100,0 L100,20 L0,20 Z');
  });
  it("ne dessine pas d'aire avec moins de deux points", () => {
    expect(sparklineAreaPath([{ x: 50, y: 0 }], 20)).toBe('');
    expect(sparklineAreaPath([], 20)).toBe('');
  });
});
