import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertCircle, ChevronDown, ChevronRight, Droplets, PackageCheck } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { OpenOilDrumDialog } from '@/components/oil-drums/OpenOilDrumDialog';
import { OilDrumCard } from '@/components/oil-drums/OilDrumCard';
import { getDailyClosingReport } from '@/api/reportApi';
import { listLowStockProducts, listProducts } from '@/api/productApi';
import { listOpenOilDrums, openOilDrum, closeOilDrum } from '@/api/oilDrumApi';

import type { DailyClosingReportResponse } from '@/types/report';
import type { OilDrumResponse } from '@/types/oilDrum';
import type { ProductResponse } from '@/types/product';
import type { OpenOilDrumRequest } from '@/types/oilDrum';

import { currencyFormatter } from '@/lib/currency';

function todayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function DashboardPage() {
  const [drums, setDrums] = useState<OilDrumResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [lowStock, setLowStock] = useState<ProductResponse[]>([]);
  const [report, setReport] = useState<DailyClosingReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [drumDialogOpen, setDrumDialogOpen] = useState(false);
  const [alertCategory, setAlertCategory] = useState('all');
  const [alertBrand, setAlertBrand] = useState('all');
  const [collapsedAlertCategories, setCollapsedAlertCategories] = useState<Set<string>>(
    () => new Set()
  );
  const navigate = useNavigate();

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [drumsData, lowStockData, reportData] = await Promise.all([
        listOpenOilDrums(),
        listLowStockProducts(),
        getDailyClosingReport(todayIso()),
      ]);
      setDrums(drumsData);
      setLowStock(lowStockData);
      setReport(reportData);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudieron cargar los datos del panel.';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function openDrumDialog() {
    if (products.length === 0) {
      setLoadingProducts(true);
      try {
        setProducts(await listProducts());
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : 'No se pudieron cargar los productos.'
        );
        return;
      } finally {
        setLoadingProducts(false);
      }
    }
    setDrumDialogOpen(true);
  }

  async function handleOpenOilDrum(request: OpenOilDrumRequest) {
    try {
      await openOilDrum(request);
      toast.success('Tambor abierto correctamente.');
      setProducts([]);
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo abrir el tambor.');
      throw error;
    }
  }

  async function handleCloseOilDrum(drum: OilDrumResponse, notes?: string | null) {
    try {
      await closeOilDrum(drum.id, { notes: notes ?? null });
      toast.success('Tambor cerrado correctamente.');
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo cerrar el tambor.');
      throw error;
    }
  }

  const totalOperations =
    (report?.completedSalesCount ?? 0) + (report?.completedServicesCount ?? 0);

  const alertCategories = useMemo(
    () => Array.from(new Set(lowStock.map((product) => product.categoryName))).sort((a, b) => a.localeCompare(b)),
    [lowStock]
  );

  const alertBrands = useMemo(
    () =>
      Array.from(
        new Set(lowStock.map((product) => product.brand).filter((brand): brand is string => !!brand))
      ).sort((a, b) => a.localeCompare(b)),
    [lowStock]
  );

  const filteredAlerts = useMemo(
    () =>
      lowStock.filter((product) => {
        if (alertCategory !== 'all' && product.categoryName !== alertCategory) {
          return false;
        }
        if (alertBrand !== 'all' && product.brand !== alertBrand) {
          return false;
        }
        return true;
      }),
    [lowStock, alertCategory, alertBrand]
  );

  const groupedAlerts = useMemo(() => {
    const groups = new Map<string, ProductResponse[]>();
    for (const product of filteredAlerts) {
      const current = groups.get(product.categoryName) ?? [];
      current.push(product);
      groups.set(product.categoryName, current);
    }
    return Array.from(groups.entries())
      .sort(([categoryA], [categoryB]) => categoryA.localeCompare(categoryB))
      .map(([category, items]) => ({
        category,
        items: [...items].sort((a, b) => {
          const totalA = a.localStock + a.warehouseStock;
          const totalB = b.localStock + b.warehouseStock;
          if ((totalA === 0) !== (totalB === 0)) {
            return totalA === 0 ? -1 : 1;
          }
          return a.name.localeCompare(b.name);
        }),
        outOfStockCount: items.filter(
          (product) => product.localStock + product.warehouseStock === 0
        ).length,
      }));
  }, [filteredAlerts]);

  const hasAlertFilters = alertCategory !== 'all' || alertBrand !== 'all';

  function toggleAlertCategory(category: string) {
    setCollapsedAlertCategories((current) => {
      const next = new Set(current);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Error al cargar el panel</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button type="button" size="sm" variant="outline" onClick={() => void loadData()}>
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Panel y Tambores</h1>
        <p className="text-sm text-muted-foreground">
          Resumen general del mostrador y estado de los tambores de aceite.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Total recaudado hoy</CardDescription>
            <CardTitle className="text-2xl">
              {loading ? <Skeleton className="h-8 w-28" /> : currencyFormatter.format(report?.totalAmount ?? 0)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Operaciones realizadas</CardDescription>
            <CardTitle className="text-2xl">
              {loading ? <Skeleton className="h-8 w-12" /> : totalOperations}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Tambores activos</CardDescription>
            <CardTitle className="text-2xl">
              {loading ? <Skeleton className="h-8 w-12" /> : drums.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Alertas de reposición</CardDescription>
            <CardTitle className="flex items-center gap-2 text-2xl">
              {loading ? <Skeleton className="h-8 w-12" /> : lowStock.length}
              {!loading && lowStock.length > 0 && (
                <Badge variant="destructive">Reponer</Badge>
              )}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Tambores */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Tambores de aceite abiertos</h2>
            <p className="text-sm text-muted-foreground">
              Control visual del nivel disponible de cada tambor.
            </p>
          </div>
          <Button onClick={() => void openDrumDialog()} disabled={loadingProducts}>
            {loadingProducts && <Spinner data-icon="inline-start" />}
            Abrir Tambor Nuevo
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={index}>
                <CardHeader>
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-28" />
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-2 w-full" />
                  <Skeleton className="h-3 w-24" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : drums.length === 0 ? (
          <Empty className="border bg-background">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Droplets />
              </EmptyMedia>
              <EmptyTitle>No hay tambores de aceite abiertos</EmptyTitle>
              <EmptyDescription>
                Abrí un tambor nuevo para comenzar a controlar su nivel disponible.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={() => void openDrumDialog()} disabled={loadingProducts}>
                {loadingProducts && <Spinner data-icon="inline-start" />}
                Abrir un tambor
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {drums.map((drum) => (
              <OilDrumCard
                key={drum.id}
                drum={drum}
                onClose={handleCloseOilDrum}
              />
            ))}
          </div>
        )}
      </div>

      {/* Alertas de stock bajo */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Alertas de stock bajo / sin stock</h2>
            <p className="text-sm text-muted-foreground">
              Productos envasados que alcanzaron su stock mínimo. Los aceites sueltos no se incluyen.
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate('/inventario?lowStock=1')}>
            Ir a Inventario
          </Button>
        </div>

        {loading ? (
          <Card>
            <CardContent className="flex flex-col gap-3 py-6">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </CardContent>
          </Card>
        ) : lowStock.length === 0 ? (
          <Empty className="border bg-background">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <PackageCheck />
              </EmptyMedia>
              <EmptyTitle>Sin alertas de stock</EmptyTitle>
              <EmptyDescription>
                No hay productos envasados por debajo de su stock mínimo en este momento.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <div className="flex flex-col gap-3 rounded-lg border bg-background p-3 sm:flex-row sm:items-center">
              <div className="sm:w-64">
                <Select
                  value={alertCategory}
                  onValueChange={(value) => setAlertCategory(value ?? 'all')}
                  items={[
                    { value: 'all', label: 'Todas las categorías' },
                    ...alertCategories.map((category) => ({ value: category, label: category })),
                  ]}
                >
                  <SelectTrigger className="h-8 w-full">
                    <SelectValue className="truncate" placeholder="Todas las categorías" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">Todas las categorías</SelectItem>
                      {alertCategories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="sm:w-56">
                <Select
                  value={alertBrand}
                  onValueChange={(value) => setAlertBrand(value ?? 'all')}
                  items={[
                    { value: 'all', label: 'Todas las marcas' },
                    ...alertBrands.map((brand) => ({ value: brand, label: brand })),
                  ]}
                >
                  <SelectTrigger className="h-8 w-full">
                    <SelectValue className="truncate" placeholder="Todas las marcas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">Todas las marcas</SelectItem>
                      {alertBrands.map((brand) => (
                        <SelectItem key={brand} value={brand}>
                          {brand}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              {hasAlertFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAlertCategory('all');
                    setAlertBrand('all');
                  }}
                >
                  Limpiar filtros
                </Button>
              )}
            </div>

            {groupedAlerts.length === 0 ? (
              <Card>
                <CardContent className="py-6 text-center text-sm text-muted-foreground">
                  No hay alertas con los filtros seleccionados.
                </CardContent>
              </Card>
            ) : (
              <div className="flex flex-col gap-3">
                {groupedAlerts.map((group) => {
                  const collapsed = collapsedAlertCategories.has(group.category);
                  return (
                    <Collapsible
                      key={group.category}
                      open={!collapsed}
                      onOpenChange={() => toggleAlertCategory(group.category)}
                    >
                      <Card className="gap-0 py-0">
                        <CollapsibleTrigger
                          render={
                            <button
                              type="button"
                              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                            />
                          }
                        >
                          <span className="flex items-center gap-2">
                            {collapsed ? (
                              <ChevronRight className="size-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="size-4 text-muted-foreground" />
                            )}
                            <span className="font-semibold">{group.category}</span>
                            <Badge variant="outline">{group.items.length}</Badge>
                          </span>
                          {group.outOfStockCount > 0 && (
                            <span className="text-xs text-muted-foreground">
                              {group.outOfStockCount} sin stock
                            </span>
                          )}
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Código</TableHead>
                              <TableHead>Producto</TableHead>
                              <TableHead>Marca</TableHead>
                              <TableHead className="text-right">Mostrador</TableHead>
                              <TableHead className="text-right">Depósito</TableHead>
                              <TableHead>Estado</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {group.items.map((product) => {
                              const outOfStock =
                                product.localStock + product.warehouseStock === 0;
                              return (
                                <TableRow key={product.id}>
                                  <TableCell className="font-medium">
                                    {product.code ?? '-'}
                                  </TableCell>
                                  <TableCell>{product.name}</TableCell>
                                  <TableCell className="text-muted-foreground">
                                    {product.brand ?? '-'}
                                  </TableCell>
                                  <TableCell className="text-right tabular-nums">
                                    {product.localStock}
                                  </TableCell>
                                  <TableCell className="text-right tabular-nums">
                                    {product.warehouseStock}
                                  </TableCell>
                                  <TableCell>
                                    {outOfStock ? (
                                      <Badge variant="destructive">Sin Stock</Badge>
                                    ) : (
                                      <Badge className="bg-warning text-warning-foreground hover:bg-warning">
                                        Stock Bajo
                                      </Badge>
                                    )}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                        </CollapsibleContent>
                      </Card>
                    </Collapsible>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      <OpenOilDrumDialog
        open={drumDialogOpen}
        onOpenChange={setDrumDialogOpen}
        products={products}
        onCreate={handleOpenOilDrum}
      />
    </div>
  );
}