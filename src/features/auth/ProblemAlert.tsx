import { Link } from 'react-router';

export type Problem = { message: string; link?: { to: string; label: string } };

// Erreur générale du formulaire (réseau, compte existant…), avec un lien d'action éventuel.
export function ProblemAlert({ problem }: { problem: Problem }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-2 rounded-2xl bg-danger px-4 py-3 text-white">
      <span>{problem.message}</span>
      {problem.link && (
        <Link to={problem.link.to} className="inline-flex min-h-11 items-center font-semibold underline">
          {problem.link.label}
        </Link>
      )}
    </div>
  );
}
