declare module 'react-dom' {
  import type { ReactNode, ReactPortal } from 'react'

  export function createPortal(children: ReactNode, container: Element | DocumentFragment, key?: string | null): ReactPortal
}

declare module '@deepseek-ai/dsh-client-ui-primitives' {
  // DSH 0.2.2-rc.5 起这里只剩「点击外部关闭」这一个 hook：
  // 面板定位改用 CSS 锚点定位（anchor-name / position-anchor），不再有 useAnchoredPosition。
  import type { RefObject } from 'react'

  export function useDismissOnOutsidePointer(
    anchorRef: RefObject<HTMLElement>,
    open: boolean,
    setOpen: (open: boolean) => void,
    panelRef?: RefObject<HTMLElement>,
  ): void
}
