import { useEffect, useState } from 'react';
import { History, Plus, Search, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';

import { searchVehicles } from '@/api/vehicleApi';
import { NewVehicleDialog } from '@/components/vehicles/NewVehicleDialog';
import { VehicleHistorySheet } from '@/components/vehicles/VehicleHistorySheet';

import type { VehicleResponse } from '@/types/vehicle';

interface VehicleServicePanelProps {
  selectedVehicle: VehicleResponse | null;
  onSelectVehicle: (vehicle: VehicleResponse | null) => void;
  onClearVehicle: () => void;
  mileage: number | null;
  onMileageChange: (value: number | null) => void;
  technicalNotes: string;
  onTechnicalNotesChange: (value: string) => void;
}

export function VehicleServicePanel({
  selectedVehicle,
  onSelectVehicle,
  onClearVehicle,
  mileage,
  onMileageChange,
  technicalNotes,
  onTechnicalNotesChange,
}: VehicleServicePanelProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<VehicleResponse[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [newVehicleOpen, setNewVehicleOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      setSearchError(null);
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const data = await searchVehicles(trimmed);
        if (active) {
          setResults(data);
        }
      } catch (error) {
        if (active) {
          setResults([]);
          setSearchError(
            error instanceof Error ? error.message : 'No se pudieron buscar vehículos.'
          );
        }
      } finally {
        if (active) {
          setSearching(false);
        }
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchTerm]);

  function handleSelect(vehicle: VehicleResponse) {
    onSelectVehicle(vehicle);
    setOpen(false);
    setSearchTerm('');
  }

  function handleClearVehicle() {
    onClearVehicle();
    setSearchTerm('');
  }

  function handleOpenCreateWithTerm() {
    setOpen(false);
    setNewVehicleOpen(true);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Datos del vehículo / service</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">

      <div className="flex flex-col gap-2">
        <Label>Vehículo</Label>
        <div className="flex flex-wrap gap-2">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="w-full min-w-0 justify-start truncate text-left font-normal sm:min-w-48 sm:flex-1"
                >
                  <Search data-icon="inline-start" />
                  {selectedVehicle
                    ? `${selectedVehicle.licensePlate} — ${selectedVehicle.brandModel}`
                    : 'Buscar por patente, modelo o dueño...'}
                </Button>
              }
            />
            <PopoverContent className="w-96 max-w-full p-0" align="start">
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Patente, modelo o dueño..."
                  value={searchTerm}
                  onValueChange={setSearchTerm}
                />
                <CommandList>
                  {searchTerm.trim().length < 2 && (
                    <div className="p-3 text-center text-sm text-muted-foreground">
                      Escribí al menos 2 caracteres para buscar.
                    </div>
                  )}
                  {searching && (
                    <div className="p-3 text-center text-sm text-muted-foreground">
                      Buscando vehículos...
                    </div>
                  )}
                  {!searching && searchError && (
                    <div className="p-3 text-center text-sm text-destructive">
                      {searchError}
                    </div>
                  )}
                  {!searching &&
                    !searchError &&
                    searchTerm.trim().length >= 2 &&
                    results.length === 0 && (
                      <div className="flex flex-col items-center gap-2 p-3 text-center text-sm text-muted-foreground">
                        <span>No se encontraron vehículos.</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleOpenCreateWithTerm}
                        >
                          <Plus data-icon="inline-start" />
                          Crear vehículo &ldquo;{searchTerm.trim().toUpperCase()}&rdquo;
                        </Button>
                      </div>
                    )}
                  {!searching && !searchError && results.length > 0 && (
                    <CommandGroup heading="Vehículos">
                      {results.map((vehicle) => (
                        <CommandItem
                          key={vehicle.id}
                          value={`${vehicle.id}-${vehicle.licensePlate}`}
                          onSelect={() => handleSelect(vehicle)}
                          className="flex items-center justify-between gap-2"
                        >
                          <div className="flex flex-col">
                            <span className="font-medium">{vehicle.licensePlate}</span>
                            <span className="text-xs text-muted-foreground">
                              {vehicle.brandModel}
                              {vehicle.ownerName ? ` · ${vehicle.ownerName}` : ''}
                            </span>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          <Button type="button" onClick={() => setNewVehicleOpen(true)}>
            <Plus data-icon="inline-start" />
            Nuevo Vehículo
          </Button>
        </div>
      </div>

      {selectedVehicle && (
        <div className="flex items-start justify-between gap-2 rounded-md bg-muted/50 p-3 text-sm">
          <div className="flex flex-col gap-0.5">
            <p className="font-medium">{selectedVehicle.licensePlate}</p>
            <p className="text-muted-foreground">{selectedVehicle.brandModel}</p>
            {selectedVehicle.ownerName && (
              <p className="text-muted-foreground">Dueño: {selectedVehicle.ownerName}</p>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setHistoryOpen(true)}
            >
              <History data-icon="inline-start" />
              Ver historial
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handleClearVehicle}
              aria-label="Quitar vehículo"
              title="Quitar vehículo"
            >
              <X />
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="vehicle-mileage">Kilometraje actual</Label>
        <Input
          id="vehicle-mileage"
          type="number"
          min={0}
          step="1"
          value={mileage ?? ''}
          onChange={(event) =>
            onMileageChange(event.target.value === '' ? null : Number(event.target.value))
          }
          placeholder="Ej. 180000"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="vehicle-notes">Observaciones técnicas / próximo service</Label>
        <Textarea
          id="vehicle-notes"
          value={technicalNotes}
          onChange={(event) => onTechnicalNotesChange(event.target.value)}
          placeholder='Ej. "Próximo cambio a los 185.000 km"'
          rows={3}
        />
      </div>

      <NewVehicleDialog
        open={newVehicleOpen}
        onOpenChange={setNewVehicleOpen}
        initialPlate={searchTerm}
        onCreated={(vehicle) => {
          onSelectVehicle(vehicle);
          setSearchTerm('');
        }}
      />

      <VehicleHistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        vehicle={selectedVehicle}
      />
      </CardContent>
    </Card>
  );
}
