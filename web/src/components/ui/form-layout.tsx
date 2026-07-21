import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useTranslation } from "react-i18next"

function FormSection({
  title,
  description,
  className,
  children,
}: React.PropsWithChildren<{
  title?: React.ReactNode
  description?: React.ReactNode
  className?: string
}>) {
  return (
    <Card size="sm" className={className}>
      {title || description ? (
        <CardHeader>
          {title ? <CardTitle>{title}</CardTitle> : null}
          {description ? <CardDescription>{description}</CardDescription> : null}
        </CardHeader>
      ) : null}
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function FormGrid({ className, children }: React.PropsWithChildren<{ className?: string }>) {
  return <div className={cn("grid gap-3 sm:grid-cols-2", className)}>{children}</div>
}

function FormGridItem({
  fullWidth = false,
  span,
  className,
  children,
}: React.PropsWithChildren<{ fullWidth?: boolean; span?: "full"; className?: string }>) {
  return <div className={cn((fullWidth || span === "full") && "sm:col-span-2", className)}>{children}</div>
}

function MoreSettings({
  configuredCount = 0,
  defaultOpen = false,
  forceOpen = false,
  className,
  children,
}: React.PropsWithChildren<{
  configuredCount?: number
  defaultOpen?: boolean
  forceOpen?: boolean
  className?: string
}>) {
  const { t } = useTranslation("common")
  const [open, setOpen] = React.useState(defaultOpen)
  const contentId = React.useId()

  React.useEffect(() => {
    if (forceOpen) setOpen(true)
  }, [forceOpen])

  return (
    <Card size="sm" className={cn("overflow-visible", className)}>
      <Button
        type="button"
        variant="ghost"
        className="h-auto w-full justify-between rounded-none px-3 py-3 font-normal"
        aria-controls={contentId}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="grid gap-0.5 text-left">
          <span className="text-sm font-medium">{t("form.moreSettings")}</span>
          <span className="text-xs text-muted-foreground">
            {configuredCount > 0 ? t("form.configured", { count: configuredCount }) : t("form.defaults")}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </Button>
      <CardContent id={contentId} className={cn("border-t pt-3", !open && "hidden")}>{children}</CardContent>
    </Card>
  )
}

export { FormGrid, FormGridItem, FormSection, MoreSettings }
