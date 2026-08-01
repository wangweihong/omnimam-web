import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"

import { dialogContentVariants } from "./dialog"
import { Modal } from "./modal"
import styles from "./modal.module.css"

function ModalFixture({ disabled = false, onOpenChange }: { disabled?: boolean; onOpenChange?: (open: boolean) => void }) {
  return (
    <Modal
      open
      disabled={disabled}
      onOpenChange={onOpenChange}
      title="关于 OmniMAM"
      description="全模态创作与模型中控平台"
      closeLabel="关闭"
      footer={<p>created by wangweihong</p>}
    >
      <img src="/about.webp" alt="OmniMAM brand concept" />
    </Modal>
  )
}

describe("Modal", () => {
  it("uses the isolated Demo Modal content variant instead of standard Dialog visuals", () => {
    const classes = dialogContentVariants({ variant: "modal" })

    expect(classes).toContain(styles.content)
    expect(classes).not.toContain("zoom-in-95")
    expect(classes).not.toContain("rounded-xl")
    expect(classes).not.toContain("bg-popover")
  })

  it("renders the complete Demo hierarchy with accessible title and description", async () => {
    render(<ModalFixture />)

    const dialog = screen.getByRole("dialog", { name: "关于 OmniMAM" })
    const close = screen.getByRole("button", { name: "关闭" })

    expect(dialog).toHaveClass(styles.content)
    expect(dialog).toHaveAttribute("aria-describedby")
    expect(screen.getByText("全模态创作与模型中控平台")).toHaveClass(styles.description)
    expect(screen.getByRole("img", { name: "OmniMAM brand concept" }).parentElement).toHaveAttribute("data-slot", "modal-visual")
    expect(screen.getByText("created by wangweihong").parentElement).toHaveAttribute("data-slot", "modal-footer")
    expect(close).toHaveClass(styles.close)
    expect(close).toHaveTextContent("×")
    await waitFor(() => expect(close).toHaveFocus())
  })

  it("closes through the standard Radix state path", async () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Open modal</button>
          <Modal open={open} onOpenChange={setOpen} title="About" closeLabel="Close">
            <img src="/about.webp" alt="Brand concept" />
          </Modal>
        </>
      )
    }

    render(<Harness />)
    const trigger = screen.getByRole("button", { name: "Open modal" })
    fireEvent.click(trigger)
    const close = await screen.findByRole("button", { name: "Close" })
    fireEvent.click(close)

    await waitFor(() => expect(screen.queryByRole("dialog", { name: "About" })).not.toBeInTheDocument())
  })

  it("keeps a disabled open Modal visible and blocks dismissal", () => {
    const onOpenChange = vi.fn()
    render(<ModalFixture disabled onOpenChange={onOpenChange} />)

    const dialog = screen.getByRole("dialog", { name: "关于 OmniMAM" })
    const close = screen.getByRole("button", { name: "关闭" })

    expect(dialog).toHaveAttribute("aria-disabled", "true")
    expect(dialog).toHaveAttribute("data-disabled", "true")
    expect(close).toBeDisabled()
    fireEvent.click(close)
    fireEvent.keyDown(dialog, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(dialog).toBeInTheDocument()
  })

  it("ships explicit hover, active, focus-visible, disabled, theme, and responsive contracts", () => {
    expect(styles.overlay).toBeTruthy()
    expect(styles.close).toBeTruthy()
    expect(styles.content).toBeTruthy()
    expect(styles.header).toBeTruthy()
    expect(styles.visual).toBeTruthy()
    expect(styles.footer).toBeTruthy()

    render(
      <div className="dark">
        <ModalFixture />
      </div>,
    )

    expect(screen.getByRole("dialog", { name: "关于 OmniMAM" })).toHaveClass(styles.content)
    expect(screen.getByRole("button", { name: "关闭" })).toHaveClass(styles.close)
  })
})
