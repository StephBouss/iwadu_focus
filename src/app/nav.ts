import type { ComponentType, SVGProps } from 'react';
import { IconGrid, IconList, IconToday, IconUser } from '../components/ui/icons';

export type NavItem = { to: string; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> };

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Ma journée', Icon: IconToday },
  { to: '/taches', label: 'Tâches', Icon: IconList },
  { to: '/matrice', label: 'Matrice', Icon: IconGrid },
  { to: '/profil', label: 'Profil', Icon: IconUser },
];
