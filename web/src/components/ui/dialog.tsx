import * as React from "react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import modalStyles from "./modal.module.css"

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

const DialogTrigger = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Trigger>
>(function DialogTrigger(props, ref) {
  return <DialogPrimitive.Trigger ref={ref} data-slot="dialog-trigger" {...props} />
})

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

const DialogClose = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Close>
>(function DialogClose(props, ref) {
  return <DialogPrimitive.Close ref={ref} data-slot="dialog-close" {...props} />
})

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay> & { variant?: "default" | "modal" }
>(function DialogOverlay({
  className,
  variant = "default",
  ...props
}, ref) {
  return (
    <DialogPrimitive.Overlay
      ref={ref}
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate",
        variant === "modal"
          ? modalStyles.overlay
          : "z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
})

const standardDialogContentClassName = "top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"

const dialogContentVariants = cva(
  "fixed outline-none",
  {
    variants: {
      variant: {
        default: standardDialogContentClassName,
        panel: cn(standardDialogContentClassName, "max-h-[85vh] overflow-y-auto sm:max-w-[768px]"),
        drawer: "top-[72px] right-[18px] bottom-auto left-auto z-50 grid h-[min(680px,calc(100vh-88px))] w-[420px] max-w-[calc(100vw-24px)] translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-xl bg-[var(--notification-drawer-background)] p-0 text-sm text-[var(--notification-foreground)] shadow-[var(--shadow-notification-drawer)] ring-1 ring-[var(--notification-border-strong)] duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 sm:max-w-none max-[720px]:top-[70px] max-[720px]:right-2 max-[720px]:h-[calc(100vh-78px)] max-[720px]:w-[calc(100vw-16px)] max-[720px]:max-w-none",
        modal: modalStyles.content,
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function DialogContent({
  className,
  children,
  showCloseButton = true,
  variant = "default",
  overlayClassName,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
  variant?: VariantProps<typeof dialogContentVariants>["variant"]
  overlayClassName?: string
}) {
  const { t } = useTranslation("common")
  return (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} variant={variant === "modal" ? "modal" : "default"} />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-variant={variant}
        className={cn(dialogContentVariants({ variant, className }))}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="dialog-close" asChild>
            <Button
              variant="ghost"
              className="absolute top-2 right-2"
              size="icon-sm"
            >
              <XIcon
              />
              <span className="sr-only">{t("actions.close")}</span>
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, orientation = "vertical", variant = "default", ...props }: React.ComponentProps<"div"> & { orientation?: "vertical" | "horizontal"; variant?: "default" | "modal" }) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(variant === "default" && "flex gap-2", variant === "default" && (orientation === "vertical" ? "flex-col" : "flex-row"), className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  const { t } = useTranslation("common")
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">{t("actions.close")}</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title> & { variant?: "default" | "modal" }) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        variant === "default" && "text-base leading-none font-medium",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description> & { variant?: "default" | "modal" }) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        variant === "default" && "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  dialogContentVariants,
}
