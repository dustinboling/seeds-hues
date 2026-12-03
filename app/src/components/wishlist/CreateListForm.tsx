/**
 * The one create form (SPEC §6.2, C-8): identical in the picker's footer,
 * the index block, and the no-lists state. Name rules validated
 * identically client-side (required, trimmed, 1–60); duplicates and caps
 * map from the server's 409 codes (the server is the arbiter — no
 * client-side pre-check, so the two can never diverge). Input is never
 * cleared on failure.
 */
import { useState, type FormEvent, type RefObject } from "react";
import { FieldErrorLine, syncFilledClass } from "../ui/field-states";
import { C8_EMPTY, C8_LABEL, C8_OVER_LIMIT, C8_SUBMIT, C19_CAP_LISTS, C19_CREATE_FAILED } from "./copy";
import { createList } from "./api";
import { duplicateLineFor, isSessionExpired, validateListName } from "./lib";
import type { WishlistList } from "./types";

export function CreateListForm({
  idPrefix,
  lists,
  onCreated,
  onSessionExpired,
  inputRef,
}: {
  /** DOM id prefix (the form can share a page with rename's field). */
  idPrefix: string;
  /** Known lists, for naming the existing list behind a duplicate refusal. */
  lists: ReadonlyArray<{ id: number; name: string }>;
  onCreated: (list: WishlistList) => void;
  onSessionExpired?: () => void;
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const fieldId = `${idPrefix}-name`;
  const errorId = `${idPrefix}-name-error`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const checked = validateListName(value);
    if (!checked.ok) {
      setError(checked.error);
      document.getElementById(fieldId)?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    const r = await createList(checked.name);
    setBusy(false);
    if (r.ok) {
      setValue("");
      setError(null);
      onCreated(r.data);
      return;
    }
    if (isSessionExpired(r.status)) {
      onSessionExpired?.();
      return;
    }
    if (r.code === "duplicate_list_name") setError(duplicateLineFor(lists, checked.name));
    else if (r.code === "list_limit_reached") setError(C19_CAP_LISTS);
    else if (r.code === "validation_error") setError(checked.name === "" ? C8_EMPTY : C8_OVER_LIMIT);
    else setError(C19_CREATE_FAILED);
    document.getElementById(fieldId)?.focus();
  }

  return (
    <form onSubmit={submit} aria-busy={busy || undefined}>
      <label htmlFor={fieldId} className="form-label">
        {C8_LABEL}
      </label>
      <div className="form-row">
        <input
          id={fieldId}
          ref={inputRef}
          name="name"
          type="text"
          autoComplete="off"
          // Past the 60-name limit on purpose: the C-8 over-limit line must be reachable.
          maxLength={80}
          value={value}
          disabled={busy}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onBlur={syncFilledClass}
          onChange={(e) => {
            setValue(e.target.value);
            syncFilledClass(e);
          }}
          className="field"
        />
        <button type="submit" className="btn btn-secondary" disabled={busy}>
          {C8_SUBMIT}
        </button>
      </div>
      {error ? <FieldErrorLine id={errorId} message={error} /> : null}
    </form>
  );
}
