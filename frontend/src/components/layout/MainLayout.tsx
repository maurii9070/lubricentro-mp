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

import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useAppStore } from '@/store/useAppStore';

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
  const location = useLocation();

  useEffect(() => {
    const pageTitle = routeTitles[location.pathname];
    document.title = pageTitle ? `${pageTitle} | ${APP_NAME}` : APP_NAME;
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-muted/30 md:flex-row print:bg-white">
      <aside className="flex w-full flex-col gap-4 border-b bg-background p-4 md:w-64 md:border-b-0 md:border-r print:hidden">
        <div className="flex items-center gap-2">
          <BarChart3 className="size-6 text-primary" />
          <span className="text-lg font-semibold tracking-tight">Lubricentro MP</span>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium uppercase text-muted-foreground">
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

        <Separator />

        <nav className="flex flex-row gap-1 overflow-x-auto md:flex-col">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`
                }
              >
                <Icon className="size-4 shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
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
