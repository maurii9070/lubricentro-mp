import { useEffect, useState } from 'react';
import { normalizePlate } from '@/lib/plates';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';

import { updateVehicle } from '@/api/vehicleApi';
import { toast } from 'sonner';

import type { VehicleRequest, VehicleResponse } from '@/types/vehicle';

interface EditVehicleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: VehicleResponse | null;
  onSaved: (vehicle: VehicleResponse) => void;
}

export function EditVehicleDialog({ open, onOpenChange, vehicle, onSaved }: EditVehicleDialogProps) {
  const [licensePlate, setLicensePlate] = useState('');
  const [brandModel, setBrandModel] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !vehicle) return;
    setLicensePlate(vehicle.licensePlate);
    setBrandModel(vehicle.brandModel);
    setOwnerName(vehicle.ownerName ?? '');
    setPhone(vehicle.phone ?? '');
  }, [open, vehicle]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!vehicle) return;
    if (!licensePlate.trim() || !brandModel.trim()) {
      return;
    }
    setSubmitting(true);
    try {
      const request: VehicleRequest = {
        licensePlate: normalizePlate(licensePlate),
        brandModel: brandModel.trim(),
        ownerName: ownerName.trim() || null,
        phone: phone.trim() || null,
      };
      const saved = await updateVehicle(vehicle.id, request);
      toast.success('Vehículo actualizado correctamente.');
      onSaved(saved);
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar el vehículo.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar vehículo</DialogTitle>
          <DialogDescription>
            Actualizá los datos del vehículo seleccionado.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="edit-vehicle-plate">Patente *</FieldLabel>
              <Input
                id="edit-vehicle-plate"
                value={licensePlate}
                onChange={(event) => setLicensePlate(normalizePlate(event.target.value))}
                placeholder="Ej. ABC123"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="edit-vehicle-model">Marca y modelo *</FieldLabel>
              <Input
                id="edit-vehicle-model"
                value={brandModel}
                onChange={(event) => setBrandModel(event.target.value)}
                placeholder="Ej. Ford Ranger 2.2"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="edit-vehicle-owner">Dueño (opcional)</FieldLabel>
              <Input
                id="edit-vehicle-owner"
                value={ownerName}
                onChange={(event) => setOwnerName(event.target.value)}
                placeholder="Nombre del propietario"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="edit-vehicle-phone">Teléfono (opcional)</FieldLabel>
              <Input
                id="edit-vehicle-phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Teléfono de contacto"
              />
            </Field>
          </FieldGroup>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={submitting || !licensePlate.trim() || !brandModel.trim()}
            >
              {submitting ? <Spinner data-icon="inline-start" /> : null}
              {submitting ? 'Guardando...' : 'Guardar cambios'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}