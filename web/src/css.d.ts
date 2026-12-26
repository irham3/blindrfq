import "react";

declare module "react" {
  /** Custom properties set from components, such as the filled part of a slider. */
  interface CSSProperties {
    [property: `--${string}`]: string | number | undefined;
  }
}
