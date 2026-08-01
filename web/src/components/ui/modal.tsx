import * as React from "react"

import { cn } from "@/lib/utils"

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./dialog"
import styles from "./modal.module.css"

type ModalProps = Omit<React.ComponentProps<typeof Dialog>, "children" | "onOpenChange"> & {
  children: React.ReactNode
  closeLabel: string
  description?: React.ReactNode
  disabled?: boolean
  footer?: React.ReactNode
  onOpenChange?: (open: boolean) => void
  title: React.ReactNode
}

function Modal({
  children,
  closeLabel,
  description,
  disabled = false,
  footer,
  onOpenChange,
  title,
  ...props
}: ModalProps) {
  const descriptionId = React.useId()
  const restoreFocusRef = React.useRef<HTMLElement | null>(null)

  function handleOpenChange(open: boolean) {
    if (!open && disabled) return
    onOpenChange?.(open)
  }

  return (
    <Dialog {...props} onOpenChange={handleOpenChange}>
      <DialogContent
        variant="modal"
        showCloseButton={false}
        data-disabled={disabled || undefined}
        aria-disabled={disabled || undefined}
        aria-describedby={description ? descriptionId : undefined}
        onOpenAutoFocus={() => {
          restoreFocusRef.current = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null
        }}
        onCloseAutoFocus={(event) => {
          const restoreTarget = restoreFocusRef.current
          if (!restoreTarget) return
          event.preventDefault()
          restoreTarget.focus()
          restoreFocusRef.current = null
        }}
        onEscapeKeyDown={(event) => {
          if (disabled) event.preventDefault()
        }}
        onPointerDownOutside={(event) => {
          if (disabled) event.preventDefault()
        }}
      >
        <DialogHeader variant="modal" className={styles.header}>
          <div data-slot="modal-header-copy">
            <DialogTitle variant="modal" className={styles.title}>{title}</DialogTitle>
            {description ? (
              <DialogDescription variant="modal" className={styles.description} id={descriptionId}>
                {description}
              </DialogDescription>
            ) : null}
          </div>
          <DialogClose asChild>
            <button className={styles.close} type="button" aria-label={closeLabel} disabled={disabled}>
              <span aria-hidden="true">×</span>
            </button>
          </DialogClose>
        </DialogHeader>
        <div data-slot="modal-visual" className={styles.visual}>{children}</div>
        {footer ? <footer data-slot="modal-footer" className={styles.footer}>{footer}</footer> : null}
      </DialogContent>
    </Dialog>
  )
}

export { Modal }
export type { ModalProps }
