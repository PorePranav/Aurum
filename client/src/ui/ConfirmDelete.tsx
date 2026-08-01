import type { ReactNode } from 'react';

type ConfirmDeleteProps = {
  resourceName: string;
  onDeleteHandler: () => void;
  onCloseModal?: () => void;
  disabled?: boolean;
  children?: ReactNode;
};

export default function ConfirmDelete({
  resourceName,
  onDeleteHandler,
  onCloseModal,
  disabled = false,
}: ConfirmDeleteProps) {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <h2
          className="
            text-3xl
            font-semibold
            tracking-wide
            text-primary
          "
        >
          Delete {resourceName}
        </h2>

        <p
          className="
            text-sm
            leading-7
            text-muted
          "
        >
          Are you sure you want to permanently delete this {resourceName}?
          <br />
          This action cannot be undone.
        </p>
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-4">
        <button
          type="button"
          disabled={disabled}
          onClick={onCloseModal}
          className="
            rounded-2xl
            border
            border-border
            bg-elevated
            px-5
            py-3
            font-medium
            text-muted
            transition-all
            hover:border-accent/40
            hover:text-primary
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={onDeleteHandler}
          className="
            rounded-2xl
            bg-red-500
            px-6
            py-3
            text-base
            font-semibold
            transition-all
            hover:bg-red-400
            disabled:cursor-not-allowed
            disabled:opacity-60
          "
        >
          {disabled ? 'Deleting...' : `Delete ${resourceName}`}
        </button>
      </div>
    </div>
  );
}
