"use client";

import { InlineActivity } from "@/app/components/Loading";
import { useState } from "react";
import { X } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createBoardSchema, type CreateBoardForm } from "../validators";
import { useBoardStore } from "../store/useBoardStore";
import { BOARD_COLORS } from "../constants";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateBoardDialog({ isOpen, onClose }: Props) {
  const createBoard = useBoardStore((s) => s.createBoard);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateBoardForm>({
    resolver: zodResolver(createBoardSchema),
    defaultValues: { name: "", color: BOARD_COLORS[0].value },
  });

  const selectedColor = useWatch({ control, name: "color" });

  const onSubmit = async (data: CreateBoardForm) => {
    setIsSubmitting(true);
    try {
      await createBoard(data);
      reset();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-board-title"
    >
      {/* Backdrop */}
      <button
        aria-label="Close dialog"
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
        onClick={handleClose}
        type="button"
      />

      {/* Panel */}
      <div className="relative z-10 w-full max-w-md animate-dialog-in max-h-[90dvh] overflow-y-auto rounded-[28px] border border-border bg-card p-6 shadow-[0_32px_80px_rgba(15,23,42,0.18)]">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="create-board-title" className="text-lg font-semibold text-foreground">
              Create board
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Give your board a name and a color.
            </p>
          </div>
          <button
            aria-label="Close"
            className="grid size-11 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
            onClick={handleClose}
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
          {/* Board Name */}
          <div>
            <label
              htmlFor="board-name"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Board name
            </label>
            <input
              id="board-name"
              {...register("name")}
              autoFocus
              maxLength={50}
              placeholder="e.g. Product Roadmap"
              className="h-11 w-full rounded-2xl border border-border bg-background px-3 text-sm text-foreground outline-none ring-inset transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>
            )}
          </div>

          {/* Color Picker */}
          <div>
            <p className="mb-2 text-sm font-medium text-foreground">Board color</p>
            <div className="flex flex-wrap gap-2.5">
              {BOARD_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  aria-label={c.label}
                  className="h-8 w-8 rounded-full transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor: c.value,
                    boxShadow:
                      selectedColor === c.value
                        ? `0 0 0 3px white, 0 0 0 5px ${c.value}`
                        : "none",
                    transform: selectedColor === c.value ? "scale(1.15)" : "scale(1)",
                  }}
                  onClick={() => setValue("color", c.value)}
                />
              ))}
            </div>

            {/* Hidden input for form registration */}
            <input type="hidden" {...register("color")} />

            {/* Preview swatch */}
            <div className="mt-3 flex items-center gap-2">
              <span
                className="h-5 w-5 rounded-full"
                style={{ backgroundColor: selectedColor }}
              />
              <span className="text-xs text-muted-foreground">
                Selected:{" "}
                {BOARD_COLORS.find((c) => c.value === selectedColor)?.label ?? "Custom"}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="h-11 rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground transition hover:bg-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:bg-primary/90 disabled:opacity-60"
            >
              {isSubmitting ? <InlineActivity label="Creating" /> : "Create board"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
