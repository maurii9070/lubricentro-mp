import { useNavigate } from 'react-router-dom';
import { History, Pencil, Wrench } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePosStore } from '@/store/usePosStore';
import type { VehicleResponse } from '@/types/vehicle';

interface VehiclesTableProps {
  vehicles: VehicleResponse[];
  onEdit: (vehicle: VehicleResponse) => void;
  onHistory: (vehicle: VehicleResponse) => void;
}

export function VehiclesTable({ vehicles, onEdit, onHistory }: VehiclesTableProps) {
  const navigate = useNavigate();
  const setOperationType = usePosStore((state) => state.setOperationType);
  const setSelectedVehicle = usePosStore((state) => state.setSelectedVehicle);

  const handleNewService = (vehicle: VehicleResponse) => {
    setOperationType('SERVICE');
    setSelectedVehicle(vehicle);
    navigate('/mostrador');
  };

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Patente</TableHead>
            <TableHead>Vehículo / Modelo</TableHead>
            <TableHead>Dueño / Contacto</TableHead>
            <TableHead>Teléfono</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {vehicles.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                Sin vehículos para mostrar.
              </TableCell>
            </TableRow>
          ) : (
            vehicles.map((vehicle) => (
              <TableRow key={vehicle.id}>
                <TableCell>
                  <Badge className="font-mono text-sm tracking-wide">
                    {vehicle.licensePlate}
                  </Badge>
                </TableCell>
                <TableCell className="font-medium">{vehicle.brandModel}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {vehicle.ownerName ?? '-'}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {vehicle.phone ?? '-'}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => onEdit(vehicle)}>
                      <Pencil data-icon="inline-start" />
                      Editar
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onHistory(vehicle)}>
                      <History data-icon="inline-start" />
                      Ver Historial
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleNewService(vehicle)}>
                      <Wrench data-icon="inline-start" />
                      Nuevo service
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}