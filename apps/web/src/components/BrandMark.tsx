/**
 * [INPUT]: 无外部运行依赖，通过 CSS 变量 --accent、--ember 与 --ink-muted 自适应暗夜天文台与档案纸双主题
 * [OUTPUT]: 导出 BrandMark 延时叠影切片（Time-Lapse Frames）内联 SVG 品牌徽标组件与 BrandMarkProps 类型
 * [POS]: apps/web/src/components 的全站唯一品牌图形标识，供 SiteShell 顶栏字标锁合与页脚复用
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

export interface BrandMarkProps {
  readonly className?: string | undefined;
  readonly size?: number | undefined;
  readonly decorative?: boolean | undefined;
  readonly title?: string | undefined;
}

/**
 * Three diagonally stepped specimen frames (Time-Lapse Frames):
 * back archival slate -> middle sunset ember -> front frontier gold aperture.
 * Built on an even-integer 32x32 grid so 16x16 downscales stay pixel-aligned.
 */
export function BrandMark({
  className,
  size = 24,
  decorative = true,
  title = "Modelapse",
}: BrandMarkProps) {
  const accessibilityProps = decorative
    ? ({ "aria-hidden": true } as const)
    : ({ role: "img", "aria-label": title } as const);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      focusable="false"
      {...(className ? { className } : {})}
      {...accessibilityProps}
    >
      {/* Frame 1 (Back / Archival era): cool muted slate */}
      <path
        d="M 3 14 H 5 A 1 1 0 0 1 6 15 V 25 A 1 1 0 0 0 7 26 H 17 A 1 1 0 0 1 18 27 V 29 A 1 1 0 0 1 17 30 H 4 A 2 2 0 0 1 2 28 V 15 A 1 1 0 0 1 3 14 Z"
        fill="var(--ink-muted, #949ba8)"
        fillOpacity={0.62}
      />
      {/* Frame 2 (Middle / Sunset transition): warm ember copper */}
      <path
        d="M 9 8 H 11 A 1 1 0 0 1 12 9 V 19 A 1 1 0 0 0 13 20 H 23 A 1 1 0 0 1 24 21 V 23 A 1 1 0 0 1 23 24 H 10 A 2 2 0 0 1 8 22 V 9 A 1 1 0 0 1 9 8 Z"
        fill="var(--ember, #e5897a)"
      />
      {/* Frame 3 (Front / Frontier specimen aperture): burnished gold */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 16 2 H 28 A 2 2 0 0 1 30 4 V 16 A 2 2 0 0 1 28 18 H 16 A 2 2 0 0 1 14 16 V 4 A 2 2 0 0 1 16 2 Z M 19 6 A 1 1 0 0 0 18 7 V 13 A 1 1 0 0 0 19 14 H 25 A 1 1 0 0 0 26 13 V 7 A 1 1 0 0 0 25 6 H 19 Z"
        fill="var(--accent, #e8b048)"
      />
    </svg>
  );
}
