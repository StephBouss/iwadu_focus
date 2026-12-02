import { sql, type SQL } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
  type PgColumn,
} from 'drizzle-orm/pg-core';
import { SECTOR_CODES } from '../lib/sectors.js';
import { NAME_MAX_LENGTH } from '../lib/signup.js';
import { QUADRANTS, ROLES, TASK_SOURCES, TASK_STATUSES } from '../lib/types.js';

// Tables de la section 6 du PRD. Les droits et la RLS sont dans drizzle/0001_security.sql.

const id = () => uuid('id').primaryKey().defaultRandom();
const timestampTz = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => timestampTz('created_at').notNull().defaultNow();
const teamRef = () => uuid('team_id').notNull().references(() => teams.id, { onDelete: 'cascade' });

function oneOf(column: PgColumn, values: readonly string[]): SQL {
  return sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(', '))})`;
}

export const teams = pgTable('teams', {
  id: id(),
  name: text('name').notNull(),
  timezone: text('timezone').notNull().default('Africa/Libreville'),
  currency: text('currency').notNull().default('XAF'),
  valueModuleOn: boolean('value_module_on').notNull().default(false),
  createdAt: createdAt(),
});

export const profiles = pgTable(
  'profiles',
  {
    id: id(),
    // Identifiant Neon Auth (claim `sub` du jeton). Pas de clé étrangère vers le schéma géré neon_auth.
    userId: text('user_id').notNull().unique(),
    teamId: uuid('team_id').references(() => teams.id, { onDelete: 'set null' }),
    role: text('role').notNull().default('member'),
    fullName: text('full_name'),
    phone: text('phone'),
    jobTitle: text('job_title'),
    sector: text('sector'),
    worksWithTeam: boolean('works_with_team').notNull().default(false),
    workMinutesPerDay: integer('work_minutes_per_day').notNull().default(480),
    bufferMinutesPerDay: integer('buffer_minutes_per_day').notNull().default(120),
    quickMode: boolean('quick_mode').notNull().default(false),
    isSuperAdmin: boolean('is_super_admin').notNull().default(false),
    onboardedAt: timestampTz('onboarded_at'),
    createdAt: createdAt(),
  },
  (table) => [check('profiles_role_check', oneOf(table.role, ROLES)), index('profiles_team_id_idx').on(table.teamId)],
);

export const sectorTemplates = pgTable('sector_templates', {
  id: id(),
  sector: text('sector').notNull(),
  jobTitle: text('job_title'),
  categories: jsonb('categories').notNull().default(sql`'[]'::jsonb`),
  vocabulary: jsonb('vocabulary').notNull().default(sql`'{}'::jsonb`),
  valueModuleOn: boolean('value_module_on').notNull().default(false),
});

export const categories = pgTable(
  'categories',
  {
    id: id(),
    teamId: teamRef(),
    name: text('name').notNull(),
    color: text('color').notNull(),
    archived: boolean('archived').notNull().default(false),
    createdAt: createdAt(),
  },
  (table) => [index('categories_team_id_idx').on(table.teamId)],
);

export const memberSkills = pgTable(
  'member_skills',
  {
    profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
    teamId: teamRef(),
  },
  (table) => [primaryKey({ columns: [table.profileId, table.categoryId] })],
);

export const clients = pgTable(
  'clients',
  {
    id: id(),
    teamId: teamRef(),
    name: text('name').notNull(),
    contact: text('contact'),
    createdAt: createdAt(),
  },
  (table) => [index('clients_team_id_idx').on(table.teamId)],
);

export const services = pgTable(
  'services',
  {
    id: id(),
    teamId: teamRef(),
    name: text('name').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    defaultPriceFcfa: integer('default_price_fcfa'),
    defaultMinutes: integer('default_minutes'),
    createdAt: createdAt(),
  },
  (table) => [index('services_team_id_idx').on(table.teamId)],
);

export const tasks = pgTable(
  'tasks',
  {
    id: id(),
    teamId: teamRef(),
    parentTaskId: uuid('parent_task_id').references((): AnyPgColumn => tasks.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    clientId: uuid('client_id').references(() => clients.id, { onDelete: 'set null' }),
    serviceId: uuid('service_id').references(() => services.id, { onDelete: 'set null' }),
    priceFcfa: integer('price_fcfa'),
    urgent: boolean('urgent').notNull().default(false),
    important: boolean('important').notNull().default(false),
    quadrant: text('quadrant').notNull(),
    priorityAnswers: jsonb('priority_answers'),
    priorityReason: text('priority_reason'),
    priorityOverridden: boolean('priority_overridden').notNull().default(false),
    status: text('status').notNull().default('todo'),
    createdBy: uuid('created_by').notNull().references(() => profiles.id),
    assigneeId: uuid('assignee_id').references(() => profiles.id, { onDelete: 'set null' }),
    delegateSuggested: boolean('delegate_suggested').notNull().default(false),
    dueAt: timestampTz('due_at'),
    proposedDeliveryAt: timestampTz('proposed_delivery_at'),
    estimatedMinutes: integer('estimated_minutes'),
    startedAt: timestampTz('started_at'),
    completedAt: timestampTz('completed_at'),
    validatedAt: timestampTz('validated_at'),
    validatedBy: uuid('validated_by').references(() => profiles.id, { onDelete: 'set null' }),
    source: text('source').notNull().default('manual'),
    createdAt: createdAt(),
    updatedAt: timestampTz('updated_at').notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (table) => [
    check('tasks_quadrant_check', oneOf(table.quadrant, QUADRANTS)),
    check('tasks_status_check', oneOf(table.status, TASK_STATUSES)),
    check('tasks_source_check', oneOf(table.source, TASK_SOURCES)),
    check('tasks_price_fcfa_check', sql`${table.priceFcfa} is null or ${table.priceFcfa} >= 0`),
    index('tasks_team_id_idx').on(table.teamId),
    index('tasks_assignee_id_idx').on(table.assigneeId),
  ],
);

export const taskEvents = pgTable(
  'task_events',
  {
    id: id(),
    taskId: uuid('task_id').notNull().references(() => tasks.id, { onDelete: 'cascade' }),
    teamId: teamRef(),
    type: text('type').notNull(),
    payload: jsonb('payload').notNull().default(sql`'{}'::jsonb`),
    actorId: uuid('actor_id').references(() => profiles.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (table) => [index('task_events_task_id_idx').on(table.taskId)],
);

export const aiUsage = pgTable(
  'ai_usage',
  {
    id: id(),
    profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
    teamId: uuid('team_id').references(() => teams.id, { onDelete: 'set null' }),
    feature: text('feature').notNull(),
    model: text('model').notNull(),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    audioSeconds: integer('audio_seconds').notNull().default(0),
    costUsd: numeric('cost_usd', { precision: 10, scale: 6 }).notNull().default('0'),
    createdAt: createdAt(),
  },
  (table) => [index('ai_usage_profile_id_created_at_idx').on(table.profileId, table.createdAt)],
);

export const feedback = pgTable('feedback', {
  id: id(),
  profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  teamId: uuid('team_id').references(() => teams.id, { onDelete: 'set null' }),
  route: text('route').notNull(),
  message: text('message').notNull(),
  createdAt: createdAt(),
});

export const invitations = pgTable(
  'invitations',
  {
    id: id(),
    email: text('email').notNull(),
    teamId: teamRef(),
    role: text('role').notNull().default('member'),
    invitedBy: uuid('invited_by').references(() => profiles.id, { onDelete: 'set null' }),
    acceptedAt: timestampTz('accepted_at'),
    createdAt: createdAt(),
  },
  (table) => [check('invitations_role_check', oneOf(table.role, ROLES))],
);

// Création de compte : informations gardées entre l'envoi du lien magique et le premier /api/me (24 h au plus).
// Aucun accès direct pour iwadu_app : seulement save_pending_signup() et claim_pending_signup() (0002).
export const pendingSignups = pgTable(
  'pending_signups',
  {
    email: text('email').primaryKey(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    phone: text('phone').notNull(),
    sector: text('sector').notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    check('pending_signups_email_check', sql`${table.email} = lower(${table.email}) and position('@' in ${table.email}) > 1`),
    check('pending_signups_first_name_check', sql`char_length(${table.firstName}) between 1 and ${sql.raw(String(NAME_MAX_LENGTH))}`),
    check('pending_signups_last_name_check', sql`char_length(${table.lastName}) between 1 and ${sql.raw(String(NAME_MAX_LENGTH))}`),
    check('pending_signups_phone_check', sql`${table.phone} ~ '^\\+[1-9][0-9]{4,14}$'`),
    check('pending_signups_sector_check', oneOf(table.sector, SECTOR_CODES)),
  ],
);

// Tables créées vides pour la suite (structure seulement).
const futureTable = (name: string) => pgTable(name, { id: id(), teamId: teamRef(), createdAt: createdAt() });

export const calendarConnections = futureTable('calendar_connections');
export const calendarEvents = futureTable('calendar_events');
export const meetingReports = futureTable('meeting_reports');
export const arbitrations = futureTable('arbitrations');
export const dailyBriefs = futureTable('daily_briefs');
export const monthlyReports = futureTable('monthly_reports');
