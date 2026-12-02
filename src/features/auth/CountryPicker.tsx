import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { cx } from '../../lib/cx';
import { countryName, findCountry, searchCountries, sortedCountries } from '../../lib/countries';
import { INPUT_CLASS } from './MagicLinkForm';

function Flag({ iso }: { iso: string }) {
  // alt vide : le nom du pays ou l'indicatif est écrit à côté (Windows n'affiche pas les drapeaux émoji).
  return <img src={`/flags/${iso.toLowerCase()}.svg`} alt="" width={24} height={18} loading="lazy" className="h-[18px] w-6 shrink-0 rounded-sm object-cover" />;
}

type CountryPickerProps = { value: string; onChange: (iso: string) => void };

// Bouton « drapeau + indicatif » qui ouvre une liste en verre avec recherche (motif combobox / listbox).
export function CountryPicker({ value, onChange }: CountryPickerProps) {
  const countries = useMemo(() => sortedCountries(), []);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const baseId = useId();
  const listId = `${baseId}-liste`;
  const titleId = `${baseId}-titre`;
  const optionId = (iso: string) => `${baseId}-${iso}`;

  const results = useMemo(() => searchCountries(countries, query), [countries, query]);
  const current = findCountry(value);
  const activeCountry = results[active];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (open && activeCountry) document.getElementById(optionId(activeCountry.iso))?.scrollIntoView({ block: 'nearest' });
    // optionId ne dépend que de baseId, stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeCountry]);

  function openList() {
    setQuery('');
    setActive(Math.max(0, countries.findIndex((country) => country.iso === value)));
    setOpen(true);
  }

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function choose(iso: string) {
    onChange(iso);
    close();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (activeCountry) choose(activeCountry.iso);
    }
    // Échap : le <dialog> se ferme seul et déclenche onClose.
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-label={`Pays : ${countryName(value)}, indicatif +${current?.dial ?? ''}`}
        onClick={openList}
        className="glass-tile inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl px-3 text-base font-normal tabular-nums text-fg"
      >
        <Flag iso={value} />
        <span>+{current?.dial}</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="glass glass-sheet"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        {open && (
          <div className="flex max-h-[80dvh] flex-col gap-4 p-6">
            <h2 id={titleId} className="text-xl font-semibold">
              Choisir un pays
            </h2>
            <label className="flex flex-col gap-1.5 font-medium">
              Rechercher un pays
              <input
                type="search"
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={activeCountry ? optionId(activeCountry.iso) : undefined}
                autoComplete="off"
                autoFocus
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                onKeyDown={handleKeyDown}
                className={INPUT_CLASS}
              />
            </label>
            {results.length === 0 ? (
              <p className="text-fg-muted">Aucun pays trouvé.</p>
            ) : (
              <ul id={listId} role="listbox" aria-label="Pays" className="-mx-2 min-h-0 flex-1 overflow-y-auto">
                {results.map((country, index) => (
                  <li
                    key={country.iso}
                    id={optionId(country.iso)}
                    role="option"
                    aria-selected={country.iso === value}
                    onClick={() => choose(country.iso)}
                    onMouseMove={() => setActive(index)}
                    className={cx(
                      'flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3',
                      index === active && 'nav-pill',
                      country.iso === value && 'font-semibold',
                    )}
                  >
                    <Flag iso={country.iso} />
                    <span className="min-w-0 flex-1 truncate">{country.name}</span>
                    <span className="tabular-nums text-fg-muted">+{country.dial}</span>
                  </li>
                ))}
              </ul>
            )}
            <Button variant="secondary" onClick={close} className="self-end">
              Fermer
            </Button>
          </div>
        )}
      </dialog>
    </>
  );
}
