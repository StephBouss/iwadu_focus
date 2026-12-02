import { is } from 'drizzle-orm';
import { PgTable, getTableConfig } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import * as schema from './schema';

const tables = Object.values(schema).filter((value: unknown): value is PgTable => is(value, PgTable));
const configs = tables.map((table) => getTableConfig(table));
const byName = new Map(configs.map((config) => [config.name, config]));

const EXPECTED_TABLES = [
  'teams', 'profiles', 'sector_templates', 'categories', 'member_skills', 'clients', 'services',
  'tasks', 'task_events', 'ai_usage', 'feedback', 'invitations',
  'calendar_connections', 'calendar_events', 'meeting_reports', 'arbitrations', 'daily_briefs', 'monthly_reports',
];

describe('schéma de la base', () => {
  it('contient exactement les 18 tables prévues', () => {
    expect([...byName.keys()].sort()).toEqual([...EXPECTED_TABLES].sort());
  });

  it('met team_id sur chaque table métier', () => {
    for (const config of configs) {
      if (config.name === 'teams' || config.name === 'sector_templates') continue;
      expect(config.columns.map((column) => column.name), config.name).toContain('team_id');
    }
  });

  it('identifie les lignes par un uuid généré', () => {
    for (const config of configs) {
      if (config.name === 'member_skills') continue;
      const id = config.columns.find((column) => column.name === 'id');
      expect(id?.getSQLType(), config.name).toBe('uuid');
      expect(id?.hasDefault, config.name).toBe(true);
    }
  });

  it('limite quadrant, statut, source et rôle aux valeurs connues', () => {
    expect(byName.get('tasks')?.checks.map((check) => check.name).sort()).toEqual(
      ['tasks_price_fcfa_check', 'tasks_quadrant_check', 'tasks_source_check', 'tasks_status_check'],
    );
    expect(byName.get('profiles')?.checks.map((check) => check.name)).toEqual(['profiles_role_check']);
    expect(byName.get('invitations')?.checks.map((check) => check.name)).toEqual(['invitations_role_check']);
  });

  it('garde les valeurs par défaut du cahier des charges', () => {
    const teams = byName.get('teams');
    const profiles = byName.get('profiles');
    const defaultOf = (columns: { name: string; default: unknown }[] | undefined, name: string) =>
      columns?.find((column) => column.name === name)?.default;
    expect(defaultOf(teams?.columns, 'timezone')).toBe('Africa/Libreville');
    expect(defaultOf(teams?.columns, 'currency')).toBe('XAF');
    expect(defaultOf(profiles?.columns, 'work_minutes_per_day')).toBe(480);
    expect(defaultOf(profiles?.columns, 'buffer_minutes_per_day')).toBe(120);
    expect(defaultOf(profiles?.columns, 'is_super_admin')).toBe(false);
  });
});
