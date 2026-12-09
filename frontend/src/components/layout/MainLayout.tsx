import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Car,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Wallet,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { usePosStore } from '@/store/usePosStore';

const APP_NAME = 'Lubricentro MP';

const navigationItems = [
  { to: '/', label: 'Panel y Tambores', icon: LayoutDashboard, end: true },
  { to: '/mostrador', label: 'Mostrador / Ventas', icon: ShoppingCart },
  { to: '/inventario', label: 'Inventario', icon: Package },
  { to: '/vehiculos', label: 'Vehículos', icon: Car },
  { to: '/cierre-caja', label: 'Cierre de Caja', icon: Wallet },
];

const routeTitles: Record<string, string> = {
  '/': 'Panel y Tambores',
  '/mostrador': 'Mostrador / Ventas',
  '/inventario': 'Inventario',
  '/vehiculos': 'Vehículos',
  '/cierre-caja': 'Cierre de Caja',
};

export function MainLayout() {
  const currentShift = useAppStore((state) => state.currentShift);
  const setCurrentShift = useAppStore((state) => state.setCurrentShift);
  const pendingItemsCount = usePosStore((state) => state.items.length);
  const location = useLocation();

  useEffect(() => {
    const pageTitle = routeTitles[location.pathname];
    document.title = pageTitle ? `${pageTitle} | ${APP_NAME}` : APP_NAME;
  }, [location.pathname]);

  return (
    <div className="flex min-h-dvh flex-col bg-muted/30 md:flex-row print:bg-white">
      <aside className="flex w-full shrink-0 flex-col gap-3 border-b bg-background p-3 md:sticky md:top-0 md:h-dvh md:w-64 md:gap-4 md:border-b-0 md:border-r md:p-4 print:hidden">
        <div className="flex items-center justify-between gap-2 md:justify-start">
          <div className="flex items-center gap-2">
            <BarChart3 className="size-5 text-primary md:size-6" />
            <span className="text-base font-semibold tracking-tight md:text-lg">
              Lubricentro MP
            </span>
          </div>
          <span className="text-xs font-medium text-muted-foreground md:hidden">
            {currentShift === 'MORNING' ? 'Mañana' : 'Tarde'}
          </span>
        </div>

        <div className="flex flex-col gap-1.5 md:gap-2">
          <span className="hidden text-xs font-medium uppercase text-muted-foreground md:inline">
            Turno activo
          </span>
          <ToggleGroup
            value={[currentShift]}
            onValueChange={(values) => {
              const next = values[0];
              if (next === 'MORNING' || next === 'AFTERNOON') {
                setCurrentShift(next);
              }
            }}
            variant="outline"
            size="sm"
            className="w-full"
          >
            <ToggleGroupItem value="MORNING" className="flex-1">
              Turno Mañana
            </ToggleGroupItem>
            <ToggleGroupItem value="AFTERNOON" className="flex-1">
              Turno Tarde
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        <Separator className="hidden md:block" />

        <nav className="flex flex-row gap-1 overflow-x-auto pb-0.5 md:flex-col md:overflow-x-visible md:pb-0">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const showPendingBadge = item.to === '/mostrador' && pendingItemsCount > 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex shrink-0 items-center justify-between gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors md:py-2',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5 md:gap-3">
                      <Icon className="size-4 shrink-0" />
                      <span className="whitespace-nowrap">{item.label}</span>
                    </span>
                    {showPendingBadge && (
                      <Badge
                        variant={isActive ? 'secondary' : 'default'}
                        className="ml-1 tabular-nums"
                      >
                        {pendingItemsCount}
                      </Badge>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 overflow-auto p-4 md:p-6 print:overflow-visible print:p-0">
        <Outlet />
      </main>
    </div>
  );
}
