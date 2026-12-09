import { useEffect, useMemo, useState } from 'react';

import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import { Skeleton } from '@/components/ui/skeleton';
import { TablePagination } from '@/components/ui/table-pagination';
import { AlertCircle, Car, Plus, Search, X } from 'lucide-react';

import { VehiclesTable } from '@/components/vehicles/VehiclesTable';
import { NewVehicleDialog } from '@/components/vehicles/NewVehicleDialog';
import { EditVehicleDialog } from '@/components/vehicles/EditVehicleDialog';
import { VehicleHistorySheet } from '@/components/vehicles/VehicleHistorySheet';

import { searchVehicles } from '@/api/vehicleApi';
import { usePagination } from '@/lib/usePagination';
import { toast } from 'sonner';

import { normalizePlate } from '@/lib/plates';
import type { VehicleResponse } from '@/types/vehicle';

export function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedTerm, setDebouncedTerm] = useState('');

  const [newVehicleOpen, setNewVehicleOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<VehicleResponse | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const [historyVehicle, setHistoryVehicle] = useState<VehicleResponse | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  async function loadVehicles() {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await searchVehicles('');
      setVehicles(data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo cargar el padrón de vehículos.';
      setLoadError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    void searchVehicles('')
      .then((data) => {
        if (active) setVehicles(data);
      })
      .catch((error) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : 'No se pudo cargar el padrón de vehículos.';
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => setDebouncedTerm(searchTerm), 250);
    return () => window.clearTimeout(handle);
  }, [searchTerm]);

  const filteredVehicles = useMemo(() => {
    const term = debouncedTerm.trim();
    if (!term) return vehicles;
    const normalizedTerm = normalizePlate(term);
    const lowerTerm = term.toLowerCase();
    return vehicles.filter((vehicle) => {
      const plate = normalizePlate(vehicle.licensePlate);
      const model = vehicle.brandModel.toLowerCase();
      const owner = (vehicle.ownerName ?? '').toLowerCase();
      const phone = (vehicle.phone ?? '').toLowerCase();
      return (
        plate.includes(normalizedTerm) ||
        model.includes(lowerTerm) ||
        owner.includes(lowerTerm) ||
        phone.includes(lowerTerm)
      );
    });
  }, [vehicles, debouncedTerm]);

  const { page, pageSize, totalItems, pageItems, setPage, setPageSize } =
    usePagination(filteredVehicles);

  function handleEdit(vehicle: VehicleResponse) {
    setEditingVehicle(vehicle);
    setEditOpen(true);
  }

  function handleHistory(vehicle: VehicleResponse) {
    setHistoryVehicle(vehicle);
    setHistoryOpen(true);
  }

  function handleCreated(vehicle: VehicleResponse) {
    setVehicles((prev) => [vehicle, ...prev]);
  }

  function handleSaved(saved: VehicleResponse) {
    setVehicles((prev) => prev.map((v) => (v.id === saved.id ? saved : v)));
  }

  function clearFilters() {
    setSearchTerm('');
    setDebouncedTerm('');
    setPage(1);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vehículos</h1>
          <p className="text-sm text-muted-foreground">
            Padrón de vehículos e historial de services.
          </p>
        </div>
        <Button onClick={() => setNewVehicleOpen(true)}>
          <Plus data-icon="inline-start" />
          Nuevo Vehículo
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border bg-background p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            <InputGroup>
              <InputGroupAddon align="inline-start">
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                id="vehicle-search"
                value={searchTerm}
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por patente, modelo, dueño o teléfono (ej. AB482YZ, COROLLA)"
              />
              {searchTerm ? (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    aria-label="Limpiar búsqueda"
                    onClick={clearFilters}
                  >
                    <X />
                  </InputGroupButton>
                </InputGroupAddon>
              ) : null}
            </InputGroup>
          </div>
          {searchTerm.trim() ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X data-icon="inline-start" />
              Limpiar filtros
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          La búsqueda normaliza espacios y guiones y convierte la patente a mayúsculas automáticamente.
        </p>
      </div>

      {loadError ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Error al cargar vehículos</AlertTitle>
          <AlertDescription>{loadError}</AlertDescription>
          <AlertAction>
            <Button variant="outline" size="sm" onClick={() => void loadVehicles()}>
              Reintentar
            </Button>
          </AlertAction>
        </Alert>
      ) : loading ? (
        <div className="flex flex-col gap-3 rounded-md border p-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Car />
            </EmptyMedia>
            <EmptyTitle>No hay vehículos registrados</EmptyTitle>
            <EmptyDescription>
              Registrá un vehículo para llevar el historial de services y kilometraje.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => setNewVehicleOpen(true)}>
              <Plus data-icon="inline-start" />
              Nuevo Vehículo
            </Button>
          </EmptyContent>
        </Empty>
      ) : filteredVehicles.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Search />
            </EmptyMedia>
            <EmptyTitle>Sin coincidencias</EmptyTitle>
            <EmptyDescription>
              No encontramos vehículos que coincidan con la búsqueda.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={clearFilters}>
              <X data-icon="inline-start" />
              Limpiar filtros
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col gap-3">
          <VehiclesTable vehicles={pageItems} onEdit={handleEdit} onHistory={handleHistory} />
          <TablePagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      )}

      <NewVehicleDialog
        open={newVehicleOpen}
        onOpenChange={setNewVehicleOpen}
        onCreated={handleCreated}
      />

      <EditVehicleDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        vehicle={editingVehicle}
        onSaved={handleSaved}
      />

      <VehicleHistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        vehicle={historyVehicle}
      />
    </div>
  );
}