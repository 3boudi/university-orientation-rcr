import {
  ArrowRight,
  Check as CheckIcon,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { SVGProps } from 'react';

export type IconName = 'arrow' | 'check' | 'close' | 'search';

const ICONS: Record<IconName, LucideIcon> = {
  arrow: ArrowRight,
  check: CheckIcon,
  close: X,
  search: Search,
};

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'stroke'> & {
  name: IconName;
  size?: number;
  stroke?: number;
};

export function Icon({ name, size = 16, stroke = 1.8, ...props }: IconProps) {
  const Glyph = ICONS[name];
  return <Glyph aria-hidden="true" size={size} strokeWidth={stroke} {...props} />;
}
