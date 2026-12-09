import { useEffect, useState } from 'react';
import { normalizePlate } from '@/lib/plates';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';

import { createVehicle } from '@/api/vehicleApi';
import { toast } from 'sonner';

import type { VehicleResponse } from '@/types/vehicle';

interface NewVehicleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPlate?: string;
  onCreated: (vehicle: VehicleResponse) => void;
}

export function NewVehicleDialog({
  open,
  onOpenChange,
  initialPlate = '',
  onCreated,
}: NewVehicleDialogProps) {
  const [licensePlate, setLicensePlate] = useState(initialPlate);
  const [brandModel, setBrandModel] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setLicensePlate(normalizePlate(initialPlate));
    }
  }, [open, initialPlate]);

  async function handleSubmit() {
    if (!licensePlate.trim() || !brandModel.trim()) {
      return;
    }
    setSubmitting(true);
    try {
      const vehicle = await createVehicle({
        licensePlate: normalizePlate(licensePlate),
        brandModel: brandModel.trim(),
        ownerName: ownerName.trim() || null,
        phone: phone.trim() || null,
      });
      toast.success('Vehículo registrado correctamente.');
      onCreated(vehicle);
      setLicensePlate('');
      setBrandModel('');
      setOwnerName('');
      setPhone('');
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo registrar el vehículo.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nuevo vehículo</DialogTitle>
          <DialogDescription>
            Ingresá la patente y el modelo. El dueño y teléfono son opcionales.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
          className="flex flex-col gap-4"
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="new-vehicle-plate">Patente *</FieldLabel>
              <Input
                id="new-vehicle-plate"
                value={licensePlate}
                onChange={(event) => setLicensePlate(normalizePlate(event.target.value))}
                placeholder="Ej. ABC123"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="new-vehicle-model">Marca y modelo *</FieldLabel>
              <Input
                id="new-vehicle-model"
                value={brandModel}
                onChange={(event) => setBrandModel(event.target.value)}
                placeholder="Ej. Ford Ranger 2.2"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="new-vehicle-owner">Dueño (opcional)</FieldLabel>
              <Input
                id="new-vehicle-owner"
                value={ownerName}
                onChange={(event) => setOwnerName(event.target.value)}
                placeholder="Nombre del propietario"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="new-vehicle-phone">Teléfono (opcional)</FieldLabel>
              <Input
                id="new-vehicle-phone"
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
              {submitting ? 'Guardando...' : 'Guardar vehículo'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}