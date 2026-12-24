/**
 * dsh-bill — 浏览器半边的样式表。
 *
 * 只用宿主已有的 CSS 变量（--dsw-* / --dsh-*），不覆盖宿主的排版；
 * 面板用 CSS 锚点定位（position-anchor / anchor()），不依赖 JS 计算坐标。
 */
export const badgeCss = `
.bill-anchor {
  display: inline-flex;
  flex: 0 0 auto;
  min-width: 0;
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
}
.bill-pill {
  display: inline-flex;
  box-sizing: border-box;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 1px 8px;
  border: none;
  border-radius: var(--dsw-radius-sm);
  background: 0 0;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-variant-numeric: tabular-nums;
  line-height: inherit;
  white-space: nowrap;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
}
.bill-pill svg { flex: none; width: 14px; height: 14px; }
.bill-pill:hover,
.bill-pill[aria-expanded='true'] {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}
.bill-pill:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.bill-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bill-peak { color: var(--dsw-alias-label-warning, #c9801a); }
.bill-sep { color: var(--dsw-alias-separator-primary); margin: 0 6px; }
.bill-panel {
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
  width: max-content;
  min-width: min(300px, calc(100vw - 24px));
  max-width: min(440px, calc(100vw - 24px));
  max-height: calc(100dvh - 12px - max(12px, var(--dsh-frame-overlay-top, 12px)));
  overflow: hidden auto;
  padding: 16px;
  border: 0;
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-specific-menu);
  backdrop-filter: var(--dsw-menu-backdrop-filter);
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter);
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  cursor: default;
  position-area: none;
  top: max(12px, var(--dsh-frame-overlay-top, 12px));
  bottom: max(12px, calc(anchor(top) + 8px));
  left: max(12px, anchor(left));
  right: 12px;
  place-self: end start;
  height: fit-content;
  min-height: 0;
  margin: 0;
  position-try-fallbacks: --dsh-stat-window, --dsh-stat-opposite, --dsh-stat-wide-opposite, --dsh-stat-tall, --dsh-stat-viewport;
}
.bill-title {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 8px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.bill-title-label { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
.bill-title-label svg { flex: none; width: 14px; height: 14px; }
.bill-title-value { font-variant-numeric: tabular-nums; }
.bill-rule { border-top: 0.5px solid var(--dsw-alias-border-l2); margin-bottom: 10px; }
.bill-details {
  display: grid;
  grid-template-columns: minmax(76px, auto) minmax(0, 1fr);
  gap: 6px 16px;
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
}
.bill-details dt,
.bill-details dd { min-width: 0; margin: 0; }
.bill-details dd {
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.bill-turn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  font-variant-numeric: tabular-nums;
  line-height: calc(24px + var(--dsh-content-font-delta, 0px));
  color: inherit;
  white-space: nowrap;
}
.bill-turn-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bill-turn svg {
  flex: none;
  width: calc(15px + var(--dsh-content-font-delta, 0px));
  height: calc(15px + var(--dsh-content-font-delta, 0px));
}

`
