import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Copy, Trash2 } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { CartItemsTable } from '@/components/pos/CartItemsTable';
import { CopyServiceDialog } from '@/components/pos/CopyServiceDialog';
import { PaymentSummaryCard } from '@/components/pos/PaymentSummaryCard';
import { ReviewSaleDialog } from '@/components/pos/ReviewSaleDialog';
import { ProductSearchBox } from '@/components/pos/ProductSearchBox';
import { ReceiptDialog } from '@/components/pos/ReceiptDialog';
import { VehicleServicePanel } from '@/components/pos/VehicleServicePanel';
import { listOpenOilDrums } from '@/api/oilDrumApi';
import { createSale } from '@/api/saleApi';
import { isLooseOilCategory } from '@/constants/categories';
import { useAppStore } from '@/store/useAppStore';
import {
  calculateChargedTotal,
  calculateCreditSurcharge,
  hasCreditPayment,
  usePosStore,
} from '@/store/usePosStore';
import { toast } from 'sonner';

import type { PriceType } from '@/types/common';
import type { OilDrumResponse } from '@/types/oilDrum';
import type { ProductResponse } from '@/types/product';
import type { SaleResponse } from '@/types/sale';

export function PosPage() {
  const operationType = usePosStore((state) => state.operationType);
  const operationDate = usePosStore((state) => state.operationDate);
  const items = usePosStore((state) => state.items);
  const selectedVehicle = usePosStore((state) => state.selectedVehicle);
  const mileage = usePosStore((state) => state.mileage);
  const technicalNotes = usePosStore((state) => state.technicalNotes);
  const baseTotal = usePosStore((state) => state.baseTotal);
  const isTotalOverridden = usePosStore((state) => state.isTotalOverridden);
  const applyCreditSurcharge = usePosStore((state) => state.applyCreditSurcharge);
  const payments = usePosStore((state) => state.payments);

  const setOperationType = usePosStore((state) => state.setOperationType);
  const setOperationDate = usePosStore((state) => state.setOperationDate);
  const addItem = usePosStore((state) => state.addItem);
  const removeItem = usePosStore((state) => state.removeItem);
  const updateItemQuantity = usePosStore((state) => state.updateItemQuantity);
  const updateItemUnitPrice = usePosStore((state) => state.updateItemUnitPrice);
  const setSelectedVehicle = usePosStore((state) => state.setSelectedVehicle);
  const clearVehicle = usePosStore((state) => state.clearVehicle);
  const setMileage = usePosStore((state) => state.setMileage);
  const setTechnicalNotes = usePosStore((state) => state.setTechnicalNotes);
  const setBaseTotal = usePosStore((state) => state.setBaseTotal);
  const resetBaseTotal = usePosStore((state) => state.resetBaseTotal);
  const setApplyCreditSurcharge = usePosStore((state) => state.setApplyCreditSurcharge);
  const addPayment = usePosStore((state) => state.addPayment);
  const removePayment = usePosStore((state) => state.removePayment);
  const updatePayment = usePosStore((state) => state.updatePayment);
  const completeBalance = usePosStore((state) => state.completeBalance);
  const resetPos = usePosStore((state) => state.resetPos);

  const currentShift = useAppStore((state) => state.currentShift);

  const [openDrums, setOpenDrums] = useState<OilDrumResponse[]>([]);
  const [drumsError, setDrumsError] = useState<string | null>(null);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [copyServiceOpen, setCopyServiceOpen] = useState(false);
  const [receiptSale, setReceiptSale] = useState<SaleResponse | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const loadOpenDrums = useCallback(async () => {
    setDrumsError(null);
    try {
      const drums = await listOpenOilDrums();
      setOpenDrums(drums);
    } catch (error) {
      setDrumsError(
        error instanceof Error
          ? error.message
          : 'No se pudieron cargar los tambores abiertos.'
      );
    }
  }, []);

  useEffect(() => {
    void loadOpenDrums();
  }, [loadOpenDrums]);

  const openDrumsByProduct = useMemo(() => {
    const map = new Map<number, number>();
    for (const drum of openDrums) {
      map.set(drum.productId, (map.get(drum.productId) ?? 0) + drum.remainingLiters);
    }
    return map;
  }, [openDrums]);

  const subtotal = useMemo(
    () => items.reduce((accumulator, item) => accumulator + item.quantity * item.unitPrice, 0),
    [items]
  );

  const creditPaymentPresent = useMemo(() => hasCreditPayment(payments), [payments]);

  const surchargeAmount = useMemo(
    () => calculateCreditSurcharge(baseTotal, payments, applyCreditSurcharge),
    [baseTotal, payments, applyCreditSurcharge]
  );

  const chargedTotal = useMemo(
    () => calculateChargedTotal(baseTotal, payments, applyCreditSurcharge),
    [baseTotal, payments, applyCreditSurcharge]
  );

  function handleAddProduct(product: ProductResponse) {
    const isDrumOil = isLooseOilCategory(product.categoryName);
    const priceType: PriceType =
      isDrumOil && operationType === 'SERVICE' && product.servicePrice != null
        ? 'SERVICE'
        : 'PARTICULAR';
    const unitPrice =
      priceType === 'SERVICE' && product.servicePrice != null
        ? product.servicePrice
        : product.listPrice;
    addItem({
      productId: product.id,
      description: product.code ? `${product.code} - ${product.name}` : product.name,
      categoryName: product.categoryName,
      productName: product.name,
      isDrumOil,
      drumRemainingLiters: isDrumOil ? (openDrumsByProduct.get(product.id) ?? null) : null,
      quantity: 1,
      unitPrice,
      isManual: false,
      priceType,
      particularPrice: product.listPrice,
      servicePrice: product.servicePrice,
      isPriceOverridden: false,
    });
  }

  function handleAddManualItem(description: string, unitPrice: number) {
    addItem({
      productId: null,
      description,
      categoryName: null,
      productName: description,
      isDrumOil: false,
      drumRemainingLiters: null,
      quantity: 1,
      unitPrice,
      isManual: true,
      priceType: null,
      particularPrice: null,
      servicePrice: null,
      isPriceOverridden: true,
    });
  }

  const hasInvalidQuantity = useMemo(
    () => items.some((item) => item.quantity <= 0),
    [items]
  );

  function handleConfirm() {
    if (items.length === 0) {
      toast.error('Agregá al menos un ítem.');
      return;
    }
    if (hasInvalidQuantity) {
      toast.error('Todas las cantidades deben ser mayores a 0.');
      return;
    }
    if (operationType === 'SERVICE' && !selectedVehicle) {
      toast.error('Seleccioná un vehículo.');
      return;
    }
    const paymentsTotal = payments.reduce((accumulator, payment) => accumulator + payment.amount, 0);
    if (Math.abs(paymentsTotal - chargedTotal) > 0.005) {
      toast.error('Los pagos no coinciden con el total cobrado.');
      return;
    }
    setReviewOpen(true);
  }

  async function handleConfirmSubmit() {
    setConfirming(true);
    try {
      const sale = await createSale({
        operationDate: operationDate || null,
        shift: currentShift,
        operationType,
        baseTotal,
        notes: null,
        vehicleService:
          operationType === 'SERVICE' && selectedVehicle
            ? {
                vehicleId: selectedVehicle.id,
                mileage,
                technicalNotes: technicalNotes.trim() || null,
              }
            : null,
        items: items.map((item) => ({
          productId: item.productId,
          customDescription: item.productId == null ? item.description : null,
          quantity: item.quantity,
          customUnitPrice: item.unitPrice,
        })),
        payments: payments.map((payment) => ({
          paymentMethod: payment.paymentMethod,
          amount: payment.amount,
          installments: payment.installments,
        })),
        applyCreditSurcharge,
      });
      toast.success('Operación registrada correctamente.');
      setReviewOpen(false);
      setReceiptSale(sale);
      setReceiptOpen(true);
      resetPos();
      void listOpenOilDrums().then(setOpenDrums).catch(() => undefined);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo registrar la operación.');
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mostrador / Ventas</h1>
          <p className="text-sm text-muted-foreground">
            Registro de ventas rápidas y services de vehículos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={items.length === 0}
            onClick={() => setCopyServiceOpen(true)}
          >
            <Copy data-icon="inline-start" />
            Copiar service
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={items.length === 0 && !selectedVehicle && !isTotalOverridden}
            onClick={() => {
              if (items.length > 0) {
                setClearDialogOpen(true);
              } else {
                resetPos();
              }
            }}
          >
            <Trash2 data-icon="inline-start" />
            Limpiar venta
          </Button>
        </div>
      </div>

      {drumsError && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Error al cargar tambores abiertos</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{drumsError}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadOpenDrums()}
            >
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col flex-wrap gap-4 rounded-lg border bg-background p-4 md:flex-row md:items-center md:justify-between">
        <Tabs value={operationType} onValueChange={(value) => setOperationType(value as 'QUICK_SALE' | 'SERVICE')}>
          <TabsList>
            <TabsTrigger value="QUICK_SALE">Venta Rápida</TabsTrigger>
            <TabsTrigger value="SERVICE">Service de Vehículo</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-col flex-wrap gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap text-sm text-muted-foreground">Fecha y hora</span>
            <Input
              type="datetime-local"
              value={operationDate}
              onChange={(event) => setOperationDate(event.target.value)}
              className="w-auto"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <ProductSearchBox
            openDrumsByProduct={openDrumsByProduct}
            onAddProduct={handleAddProduct}
            onAddManualItem={handleAddManualItem}
          />

          <CartItemsTable
            items={items}
            onUpdateQuantity={updateItemQuantity}
            onUpdateUnitPrice={updateItemUnitPrice}
            onRemove={removeItem}
          />

          {operationType === 'SERVICE' && (
            <VehicleServicePanel
              selectedVehicle={selectedVehicle}
              onSelectVehicle={setSelectedVehicle}
              onClearVehicle={clearVehicle}
              mileage={mileage}
              onMileageChange={setMileage}
              technicalNotes={technicalNotes}
              onTechnicalNotesChange={setTechnicalNotes}
            />
          )}
        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <PaymentSummaryCard
          subtotal={subtotal}
          baseTotal={baseTotal}
          surchargeAmount={surchargeAmount}
          chargedTotal={chargedTotal}
          isTotalOverridden={isTotalOverridden}
          hasCreditPayment={creditPaymentPresent}
          applyCreditSurcharge={applyCreditSurcharge}
          onApplyCreditSurchargeChange={setApplyCreditSurcharge}
          onBaseTotalChange={setBaseTotal}
          onResetTotal={resetBaseTotal}
          payments={payments}
          onAddPayment={addPayment}
          onRemovePayment={removePayment}
          onUpdatePayment={updatePayment}
          onCompleteBalance={completeBalance}
          itemsCount={items.length}
          hasInvalidQuantity={hasInvalidQuantity}
          isService={operationType === 'SERVICE'}
          hasVehicle={selectedVehicle != null}
          onConfirm={handleConfirm}
          confirming={confirming}
        />
        </div>
      </div>

      <ReviewSaleDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        operationType={operationType}
        shift={currentShift}
        operationDate={operationDate}
        items={items}
        subtotal={subtotal}
        baseTotal={baseTotal}
        surchargeAmount={surchargeAmount}
        chargedTotal={chargedTotal}
        payments={payments}
        selectedVehicle={selectedVehicle}
        mileage={mileage}
        technicalNotes={technicalNotes}
        onConfirm={handleConfirmSubmit}
        confirming={confirming}
      />

      <ReceiptDialog
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
        sale={receiptSale}
      />

      <CopyServiceDialog
        open={copyServiceOpen}
        onOpenChange={setCopyServiceOpen}
        items={items}
        baseTotal={baseTotal}
        selectedVehicle={selectedVehicle}
      />

      <AlertDialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Limpiar la venta actual?</AlertDialogTitle>
            <AlertDialogDescription>
              Se quitarán todos los ítems del carrito, el vehículo seleccionado y los pagos cargados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                resetPos();
                setClearDialogOpen(false);
              }}
            >
              Limpiar venta
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}