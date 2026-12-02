import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { createDemoAccount, DEMO_EMAIL } from '@/data/seed';
import { createId } from '@/lib/ids';
import {
  shopAddVehicle,
  shopBookAppointment,
  shopUpdateVehicle,
  shopCancelAppointment,
  shopCustomerLogin,
  shopDeleteCustomer,
  shopDemoLogin,
  shopHealth,
  shopMarkNotification,
  shopPayDue,
  shopPortal,
  shopRemovePaymentMethod,
  shopRespondEstimate,
  shopSavePaymentMethod,
  shopSendMessage,
  shopSignup,
  shopSubmitPickupAcknowledgment,
  shopUpdateProfile,
  shopUploadAvatar,
} from '@/lib/shop-api';
import { dueChargesForOrder } from '@/lib/billing';
import { tokenizeCard } from '@/lib/card';
import { ESTIMATE_CONSENT_VERSION, normalizePersonName } from '@/lib/estimate-consent';
import { applyLocalMaintenanceReminders } from '@/lib/maintenance-reminders';
import type {
  AccountState,
  Appointment,
  AppNotification,
  EstimateStatus,
  PersistedStore,
  Profile,
  RepairOrder,
  SavedPaymentMethod,
  ShopMessage,
  ShopPayment,
  Vehicle,
} from '@/types';

const STORAGE_KEY = 'green-torque.store.v1';
const API_SESSION_KEY = 'green-torque.api.session.v1';

type SignUpInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

type VehicleInput = Omit<Vehicle, 'id' | 'customerId'>;

type BookInput = {
  vehicleId: string;
  serviceTypeId: string;
  scheduledAt: string;
  notes: string;
  photoUris: string[];
  videoUris: string[];
  visitMode?: 'drop_off' | 'wait';
};

type AppContextValue = {
  ready: boolean;
  liveWithShop: boolean;
  account: AccountState | null;
  profile: Profile | null;
  vehicles: Vehicle[];
  selectedVehicle: Vehicle | null;
  appointments: Appointment[];
  repairOrders: RepairOrder[];
  messages: ShopMessage[];
  notifications: AppNotification[];
  unreadCount: number;
  activeRepair: RepairOrder | null;
  upcomingAppointments: Appointment[];
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  addVehicle: (input: VehicleInput) => Promise<Vehicle>;
  updateVehicle: (vehicleId: string, input: { vin: string; mileage: number }) => Promise<Vehicle>;
  selectVehicle: (id: string) => Promise<void>;
  bookAppointment: (input: BookInput) => Promise<Appointment>;
  cancelAppointment: (id: string) => Promise<void>;
  respondToEstimate: (
    repairOrderId: string,
    status: Extract<EstimateStatus, 'approved' | 'declined'>,
    estimateId?: string,
    signatureFullName?: string,
    lineDecisions?: Array<{ lineId: string; decision: 'approved' | 'declined' }>,
  ) => Promise<void>;
  deleteAccount: () => Promise<void>;
  sendMessage: (body: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  paymentMethods: SavedPaymentMethod[];
  payments: ShopPayment[];
  savePaymentMethod: (input: {
    cardNumber: string;
    expMonth: string;
    expYear: string;
    cardholderName: string;
    cvc?: string;
  }) => Promise<void>;
  removePaymentMethod: (paymentMethodId: string) => Promise<void>;
  payDue: (repairOrderId: string, paymentMethodId: string) => Promise<void>;
  submitPickupAcknowledgment: (
    repairOrderId: string,
    note: string,
    signatureFullName: string,
  ) => Promise<void>;
  updateProfile: (input: { fullName: string; phone: string; avatarUrl?: string }) => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

function emptyAccount(input: SignUpInput): AccountState {
  const id = createId('cust');
  return {
    password: input.password,
    profile: {
      id,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      role: 'customer',
    },
    vehicles: [],
    selectedVehicleId: null,
    appointments: [],
    repairOrders: [],
    paymentMethods: [],
    payments: [],
    messages: [
      {
        id: createId('msg'),
        sender: 'shop',
        body: 'Welcome to Green Torque. Book a service any time and we’ll keep you updated here.',
        createdAt: new Date().toISOString(),
      },
    ],
    notifications: [
      {
        id: createId('ntf'),
        title: 'Welcome to Green Torque',
        body: 'Add a vehicle to start booking EV and hybrid service.',
        createdAt: new Date().toISOString(),
        read: false,
        href: '/(app)/vehicle/add',
      },
    ],
  };
}

async function loadStore(): Promise<PersistedStore> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return { currentEmail: null, accounts: {} };
  }
  return JSON.parse(raw) as PersistedStore;
}

async function saveStore(store: PersistedStore) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [liveWithShop, setLiveWithShop] = useState(false);
  const [apiCustomerId, setApiCustomerId] = useState<string | null>(null);
  const [apiAccount, setApiAccount] = useState<AccountState | null>(null);
  const [store, setStore] = useState<PersistedStore>({ currentEmail: null, accounts: {} });

  useEffect(() => {
    (async () => {
      const local = await loadStore();
      const withReminders: PersistedStore = {
        ...local,
        accounts: Object.fromEntries(
          Object.entries(local.accounts).map(([email, account]) => [
            email,
            applyLocalMaintenanceReminders(account),
          ]),
        ),
      };
      setStore(withReminders);
      await saveStore(withReminders);
      const healthy = await shopHealth();
      setLiveWithShop(healthy);
      if (healthy) {
        const raw = await AsyncStorage.getItem(API_SESSION_KEY);
        if (raw) {
          const session = JSON.parse(raw) as { customerId: string };
          try {
            const snapshot = await shopPortal(session.customerId);
            setApiCustomerId(session.customerId);
            setApiAccount(snapshot);
          } catch {
            await AsyncStorage.removeItem(API_SESSION_KEY);
          }
        }
      }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!liveWithShop || !apiCustomerId) return;
    const timer = setInterval(() => {
      shopPortal(apiCustomerId)
        .then(setApiAccount)
        .catch(() => undefined);
    }, 4000);
    return () => clearInterval(timer);
  }, [apiCustomerId, liveWithShop]);

  useEffect(() => {
    if (liveWithShop || !store.currentEmail) return;
    const timer = setInterval(() => {
      void (async () => {
        const latest = await loadStore();
        const email = latest.currentEmail;
        if (!email || !latest.accounts[email]) return;
        const nextAccount = applyLocalMaintenanceReminders(latest.accounts[email]);
        const nextStore = {
          ...latest,
          accounts: { ...latest.accounts, [email]: nextAccount },
        };
        setStore(nextStore);
        await saveStore(nextStore);
      })();
    }, 15000);
    return () => clearInterval(timer);
  }, [liveWithShop, store.currentEmail]);

  const persist = useCallback(async (next: PersistedStore) => {
    setStore(next);
    await saveStore(next);
  }, []);

  const saveApiSession = useCallback(async (customerId: string, account: AccountState) => {
    setApiCustomerId(customerId);
    setApiAccount(account);
    await AsyncStorage.setItem(API_SESSION_KEY, JSON.stringify({ customerId }));
  }, []);

  const updateAccount = useCallback(
    async (updater: (account: AccountState) => AccountState) => {
      const email = store.currentEmail;
      if (!email || !store.accounts[email]) {
        throw new Error('You need to sign in first.');
      }
      const nextAccount = updater(store.accounts[email]);
      await persist({
        ...store,
        accounts: { ...store.accounts, [email]: nextAccount },
      });
    },
    [persist, store],
  );

  const localAccount = store.currentEmail ? store.accounts[store.currentEmail] ?? null : null;
  const account = liveWithShop ? apiAccount : localAccount;

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (liveWithShop) {
        const result = await shopCustomerLogin(email, password);
        await saveApiSession(result.customerId, result.account);
        return;
      }
      const normalized = email.trim().toLowerCase();
      const latest = await loadStore();
      const existing = latest.accounts[normalized];
      if (!existing || existing.password !== password) {
        throw new Error('Check your email and password, or create an account.');
      }
      await persist({ ...latest, currentEmail: normalized });
    },
    [liveWithShop, persist, saveApiSession],
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      if (liveWithShop) {
        const result = await shopSignup(input);
        await saveApiSession(result.customerId, result.account);
        return;
      }
      const normalized = input.email.trim().toLowerCase();
      if (!normalized.includes('@')) {
        throw new Error('Enter a valid email address.');
      }
      if (input.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      const latest = await loadStore();
      if (latest.accounts[normalized]) {
        throw new Error('An account with that email already exists.');
      }
      const created = emptyAccount({ ...input, email: normalized });
      await persist({
        currentEmail: normalized,
        accounts: { ...latest.accounts, [normalized]: created },
      });
    },
    [liveWithShop, persist, saveApiSession],
  );

  const signInDemo = useCallback(async () => {
    if (liveWithShop) {
      const result = await shopDemoLogin();
      await saveApiSession(result.customerId, result.account);
      return;
    }
    const latest = await loadStore();
    const demo = latest.accounts[DEMO_EMAIL] ?? createDemoAccount();
    await persist({
      currentEmail: DEMO_EMAIL,
      accounts: { ...latest.accounts, [DEMO_EMAIL]: demo },
    });
  }, [liveWithShop, persist, saveApiSession]);

  const signOut = useCallback(async () => {
    setApiAccount(null);
    setApiCustomerId(null);
    await AsyncStorage.removeItem(API_SESSION_KEY);
    const latest = await loadStore();
    await persist({ ...latest, currentEmail: null });
  }, [persist]);

  const addVehicle = useCallback(
    async (input: VehicleInput) => {
      if (liveWithShop && apiCustomerId) {
        const next = await shopAddVehicle(apiCustomerId, input);
        if (next) setApiAccount(next);
        const created = next?.vehicles[0];
        if (!created) throw new Error('Vehicle was not saved.');
        return created;
      }
      const make = input.make.trim();
      const model = input.model.trim();
      const nowIso = new Date().toISOString();
      const vehicle: Vehicle = {
        ...input,
        id: createId('veh'),
        customerId: account?.profile.id ?? '',
        vin: input.vin.trim().toUpperCase(),
        make,
        model,
        nickname: input.nickname?.trim() || undefined,
        photoUrl: undefined,
        lastPmAt: nowIso,
        lastPmMileage: input.mileage,
      };
      await updateAccount((current) => ({
        ...current,
        vehicles: [vehicle, ...current.vehicles],
        selectedVehicleId: vehicle.id,
        notifications: [
          {
            id: createId('ntf'),
            title: 'Vehicle added',
            body: `${vehicle.year} ${vehicle.make} ${vehicle.model} is ready for booking.`,
            createdAt: new Date().toISOString(),
            read: false,
            href: '/(app)/(tabs)/vehicles',
          },
          ...current.notifications,
        ],
      }));
      return vehicle;
    },
    [account?.profile.id, apiCustomerId, liveWithShop, updateAccount],
  );

  const updateVehicle = useCallback(
    async (vehicleId: string, input: { vin: string; mileage: number }) => {
      const vin = input.vin.trim().toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, '');
      if (vin.length !== 17) {
        throw new Error('VIN must be exactly 17 characters.');
      }
      if (!Number.isFinite(input.mileage) || input.mileage < 0) {
        throw new Error('Enter a valid mileage.');
      }
      if (liveWithShop && apiCustomerId) {
        const next = await shopUpdateVehicle(apiCustomerId, vehicleId, {
          vin,
          mileage: Math.round(input.mileage),
        });
        if (next) setApiAccount(next);
        const updated = next?.vehicles.find((item) => item.id === vehicleId);
        if (!updated) throw new Error('Vehicle was not updated.');
        return updated;
      }
      let saved: Vehicle | undefined;
      await updateAccount((current) => ({
        ...current,
        vehicles: current.vehicles.map((item) => {
          if (item.id !== vehicleId) return item;
          saved = { ...item, vin, mileage: Math.round(input.mileage) };
          return saved;
        }),
      }));
      if (!saved) throw new Error('Vehicle not found.');
      return saved;
    },
    [apiCustomerId, liveWithShop, updateAccount],
  );

  const selectVehicle = useCallback(
    async (id: string) => {
      if (liveWithShop && apiAccount) {
        setApiAccount({ ...apiAccount, selectedVehicleId: id });
        return;
      }
      await updateAccount((current) => ({ ...current, selectedVehicleId: id }));
    },
    [apiAccount, liveWithShop, updateAccount],
  );

  const bookAppointment = useCallback(
    async (input: BookInput) => {
      if (liveWithShop && apiCustomerId) {
        const next = await shopBookAppointment(apiCustomerId, input);
        if (next) setApiAccount(next);
        const created = next?.appointments[0];
        if (!created) throw new Error('Appointment was not saved.');
        return created;
      }
      const appointment: Appointment = {
        id: createId('apt'),
        customerId: account?.profile.id ?? '',
        vehicleId: input.vehicleId,
        serviceTypeId: input.serviceTypeId,
        scheduledAt: input.scheduledAt,
        status: 'requested',
        notes: input.notes.trim(),
        photoUris: input.photoUris,
        videoUris: input.videoUris,
        createdAt: new Date().toISOString(),
        visitMode: input.visitMode ?? 'drop_off',
      };
      await updateAccount((current) => ({
        ...current,
        appointments: [appointment, ...current.appointments],
        notifications: [
          {
            id: createId('ntf'),
            title: 'Appointment requested',
            body: 'Green Torque will confirm your drop-off time shortly.',
            createdAt: new Date().toISOString(),
            read: false,
            href: `/(app)/appointment/${appointment.id}`,
          },
          ...current.notifications,
        ],
      }));
      return appointment;
    },
    [account?.profile.id, apiCustomerId, liveWithShop, updateAccount],
  );

  const cancelAppointment = useCallback(
    async (id: string) => {
      if (liveWithShop && apiCustomerId) {
        const next = await shopCancelAppointment(id);
        if (next) setApiAccount(await shopPortal(apiCustomerId));
        return;
      }
      await updateAccount((current) => ({
        ...current,
        appointments: current.appointments.map((item) =>
          item.id === id ? { ...item, status: 'cancelled' } : item,
        ),
      }));
    },
    [apiCustomerId, liveWithShop, updateAccount],
  );

  const submitPickupAcknowledgment = useCallback(
    async (repairOrderId: string, note: string, signatureFullName: string) => {
      if (liveWithShop && apiCustomerId) {
        const next = await shopSubmitPickupAcknowledgment(
          apiCustomerId,
          repairOrderId,
          note,
          signatureFullName,
        );
        if (next) setApiAccount(next);
        return;
      }
      await updateAccount((current) => {
        const order = current.repairOrders.find((item) => item.id === repairOrderId);
        if (!order) throw new Error('Repair order not found.');
        if (order.status !== 'ready' && order.status !== 'picked_up') {
          throw new Error('Pickup acknowledgment is only available when the vehicle is ready.');
        }
        if (order.pickupAcknowledgment) {
          throw new Error('Pickup acknowledgment is locked and cannot be edited.');
        }
        const trimmedNote = note.trim();
        const trimmedSignature = signatureFullName.trim();
        if (trimmedNote.length < 10) {
          throw new Error('Add a short note confirming you received the vehicle and that it is alright.');
        }
        if (trimmedSignature.length < 3) {
          throw new Error('Type your full name as your signature.');
        }
        const normalize = (value: string) => value.replace(/\s+/g, ' ').trim().toLowerCase();
        if (normalize(trimmedSignature) !== normalize(current.profile.fullName)) {
          throw new Error('Signature must match your full name on the account.');
        }
        const signedAt = new Date().toISOString();
        return {
          ...current,
          repairOrders: current.repairOrders.map((item) =>
            item.id === repairOrderId
              ? {
                  ...item,
                  status: 'picked_up' as const,
                  pickedUpAt: item.pickedUpAt ?? signedAt,
                  pickupAcknowledgment: {
                    note: trimmedNote,
                    signatureFullName: trimmedSignature,
                    signedAt,
                  },
                }
              : item,
          ),
          notifications: [
            {
              id: createId('ntf'),
              title: 'Pickup confirmed',
              body: `You signed for repair order #${order.number}. This acknowledgment is locked in your service history.`,
              createdAt: signedAt,
              read: false,
              href: `/(app)/repair/${repairOrderId}`,
            },
            ...current.notifications,
          ],
        };
      });
    },
    [apiCustomerId, liveWithShop, updateAccount],
  );

  const respondToEstimate = useCallback(
    async (
      repairOrderId: string,
      status: Extract<EstimateStatus, 'approved' | 'declined'>,
      estimateId?: string,
      signatureFullName?: string,
      lineDecisions?: Array<{ lineId: string; decision: 'approved' | 'declined' }>,
    ) => {
      if (liveWithShop && apiCustomerId) {
        const next = await shopRespondEstimate(
          repairOrderId,
          apiCustomerId,
          status,
          estimateId,
          signatureFullName,
          lineDecisions,
        );
        if (next) setApiAccount(next);
        return;
      }
      const respondedAt = new Date().toISOString();
      if (status === 'approved') {
        const trimmed = (signatureFullName ?? '').trim();
        if (trimmed.length < 3) {
          throw new Error('Type your full name as your signature to authorize further work.');
        }
        const accountName = account?.profile.fullName ?? '';
        if (!accountName || normalizePersonName(trimmed) !== normalizePersonName(accountName)) {
          throw new Error('Signature must match your full name on the account.');
        }
        await updateAccount((current) => ({
          ...current,
          repairOrders: current.repairOrders.map((order) => {
            if (order.id !== repairOrderId) return order;
            const consent = {
              signatureFullName: trimmed,
              signedAt: respondedAt,
              termsVersion: ESTIMATE_CONSENT_VERSION,
            };
            const applyLines = <T extends { lines: Array<{ id: string; amount: number; customerDecision?: 'approved' | 'declined' | 'pending' }> }>(
              estimate: T,
            ): T => {
              if (!lineDecisions?.length) return estimate;
              const lines = estimate.lines.map((line) => {
                const hit = lineDecisions.find((item) => item.lineId === line.id);
                return hit ? { ...line, customerDecision: hit.decision } : { ...line, customerDecision: 'approved' as const };
              });
              const amount = lines
                .filter((line) => line.customerDecision === 'approved')
                .reduce((sum, line) => sum + line.amount, 0);
              return { ...estimate, lines, amount };
            };
            return {
              ...order,
              pauseReason: null,
              estimate:
                order.estimate && (!estimateId || order.estimate.id === estimateId)
                  ? { ...applyLines(order.estimate), status, respondedAt, consent }
                  : order.estimate,
              foundProblems: (order.foundProblems ?? []).map((item) =>
                estimateId && item.estimate.id === estimateId
                  ? { ...item, estimate: { ...applyLines(item.estimate), status, respondedAt, consent } }
                  : item,
              ),
            };
          }),
          messages: [
            ...current.messages,
            {
              id: createId('msg'),
              sender: 'customer' as const,
              body: `Estimate approved and work authorized (signed ${trimmed}). Please continue the repair.`,
              createdAt: respondedAt,
            },
          ],
          notifications: [
            {
              id: createId('ntf'),
              title: 'Estimate approved',
              body: 'You authorized further service with your signature.',
              createdAt: respondedAt,
              read: false,
              href: `/(app)/repair/${repairOrderId}`,
            },
            ...current.notifications,
          ],
        }));
        return;
      }
      await updateAccount((current) => ({
        ...current,
        repairOrders: current.repairOrders.map((order) => {
          if (order.id !== repairOrderId) return order;
          return {
            ...order,
            estimate:
              order.estimate && (!estimateId || order.estimate.id === estimateId)
                ? { ...order.estimate, status, respondedAt, consent: undefined }
                : order.estimate,
            foundProblems: (order.foundProblems ?? []).map((item) =>
              estimateId && item.estimate.id === estimateId
                ? { ...item, estimate: { ...item.estimate, status, respondedAt, consent: undefined } }
                : item,
            ),
          };
        }),
        messages: [
          ...current.messages,
          {
            id: createId('msg'),
            sender: 'customer',
            body: 'I need to decline this estimate for now. Please contact me before continuing.',
            createdAt: new Date().toISOString(),
          },
        ],
        notifications: [
          {
            id: createId('ntf'),
            title: 'Estimate declined',
            body: 'The shop has been notified that you declined the estimate.',
            createdAt: new Date().toISOString(),
            read: false,
            href: `/(app)/repair/${repairOrderId}`,
          },
          ...current.notifications,
        ],
      }));
    },
    [account?.profile.fullName, apiCustomerId, liveWithShop, updateAccount],
  );

  const deleteAccount = useCallback(async () => {
    if (liveWithShop && apiCustomerId) {
      await shopDeleteCustomer(apiCustomerId);
      setApiAccount(null);
      setApiCustomerId(null);
      await AsyncStorage.removeItem(API_SESSION_KEY);
      const latest = await loadStore();
      await persist({ ...latest, currentEmail: null });
      return;
    }
    const email = store.currentEmail;
    if (!email) return;
    const latest = await loadStore();
    const accounts = { ...latest.accounts };
    delete accounts[email];
    await persist({ currentEmail: null, accounts });
  }, [apiCustomerId, liveWithShop, persist, store.currentEmail]);

  const savePaymentMethod = useCallback(
    async (input: {
      cardNumber: string;
      expMonth: string;
      expYear: string;
      cardholderName: string;
      cvc?: string;
    }) => {
      const token = tokenizeCard(input);
      if (liveWithShop && apiCustomerId) {
        const next = await shopSavePaymentMethod(apiCustomerId, input);
        if (next) setApiAccount(next);
        return;
      }
      await updateAccount((current) => {
        const methods = current.paymentMethods ?? [];
        if (methods.length >= 3) {
          throw new Error('Remove a card before adding another.');
        }
        if (methods.some((item) => item.last4 === token.last4 && item.expMonth === token.expMonth && item.expYear === token.expYear)) {
          throw new Error('That card is already saved.');
        }
        return {
          ...current,
          paymentMethods: [
            {
              id: createId('pm'),
              ...token,
              addedAt: new Date().toISOString(),
            },
            ...methods,
          ],
        };
      });
    },
    [apiCustomerId, liveWithShop, updateAccount],
  );

  const removePaymentMethod = useCallback(
    async (paymentMethodId: string) => {
      if (liveWithShop && apiCustomerId) {
        const next = await shopRemovePaymentMethod(apiCustomerId, paymentMethodId);
        if (next) setApiAccount(next);
        return;
      }
      await updateAccount((current) => ({
        ...current,
        paymentMethods: (current.paymentMethods ?? []).filter((item) => item.id !== paymentMethodId),
      }));
    },
    [apiCustomerId, liveWithShop, updateAccount],
  );

  const payDue = useCallback(
    async (repairOrderId: string, paymentMethodId: string) => {
      if (liveWithShop && apiCustomerId) {
        const next = await shopPayDue(apiCustomerId, repairOrderId, paymentMethodId);
        if (next) setApiAccount(next);
        return;
      }
      await updateAccount((current) => {
        const method = (current.paymentMethods ?? []).find((item) => item.id === paymentMethodId);
        if (!method) throw new Error('Choose a saved payment method.');
        const order = current.repairOrders.find((item) => item.id === repairOrderId);
        if (!order) throw new Error('Repair order not found.');
        const due = dueChargesForOrder(order, current.payments ?? []);
        if (!due.length) throw new Error('Nothing is due on this repair order.');
        const paidAt = new Date().toISOString();
        const payments: ShopPayment[] = due.map((charge) => ({
          id: createId('pay'),
          customerId: current.profile.id,
          repairOrderId: order.id,
          sourceId: charge.sourceId,
          kind: charge.kind,
          amount: charge.amount,
          description: charge.description,
          paidAt,
          methodBrand: method.brand,
          methodLast4: method.last4,
        }));
        const total = due.reduce((sum, item) => sum + item.amount, 0);
        return {
          ...current,
          payments: [...payments, ...(current.payments ?? [])],
          notifications: [
            {
              id: createId('ntf'),
              title: 'Payment received',
              body: `You paid $${total.toLocaleString()} for repair order #${order.number} with ${method.brand} •••• ${method.last4}.`,
              createdAt: paidAt,
              read: false,
              href: `/(app)/repair/${order.id}`,
            },
            ...current.notifications,
          ],
        };
      });
    },
    [apiCustomerId, liveWithShop, updateAccount],
  );

  const sendMessage = useCallback(
    async (body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      if (liveWithShop && apiCustomerId) {
        const next = await shopSendMessage(apiCustomerId, trimmed);
        if (next) setApiAccount(next);
        return;
      }
      await updateAccount((current) => ({
        ...current,
        messages: [
          ...current.messages,
          {
            id: createId('msg'),
            sender: 'customer',
            body: trimmed,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    [apiCustomerId, liveWithShop, updateAccount],
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (liveWithShop && apiCustomerId) {
        const next = await shopMarkNotification(apiCustomerId, id);
        if (next) setApiAccount(next);
        return;
      }
      await updateAccount((current) => ({
        ...current,
        notifications: current.notifications.map((item) =>
          item.id === id ? { ...item, read: true } : item,
        ),
      }));
    },
    [apiCustomerId, liveWithShop, updateAccount],
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (liveWithShop && apiCustomerId) {
      const next = await shopMarkNotification(apiCustomerId, undefined, true);
      if (next) setApiAccount(next);
      return;
    }
    await updateAccount((current) => ({
      ...current,
      notifications: current.notifications.map((item) => ({ ...item, read: true })),
    }));
  }, [apiCustomerId, liveWithShop, updateAccount]);

  const updateProfile = useCallback(
    async (input: { fullName: string; phone: string; avatarUrl?: string }) => {
      const fullName = input.fullName.trim();
      const phone = input.phone.trim();
      if (!fullName) throw new Error('Enter your full name.');
      if (!phone) throw new Error('Enter your phone number.');

      let avatarUrl = input.avatarUrl;
      if (liveWithShop && apiCustomerId) {
        if (avatarUrl && !/^(https?:|data:|\/uploads\/)/i.test(avatarUrl)) {
          avatarUrl = await shopUploadAvatar(apiCustomerId, avatarUrl);
        }
        const next = await shopUpdateProfile(apiCustomerId, { fullName, phone, avatarUrl });
        if (next) setApiAccount(next);
        return;
      }

      await updateAccount((current) => ({
        ...current,
        profile: {
          ...current.profile,
          fullName,
          phone,
          ...(avatarUrl !== undefined ? { avatarUrl } : {}),
        },
      }));
    },
    [apiCustomerId, liveWithShop, updateAccount],
  );

  const vehicles = account?.vehicles ?? [];
  const selectedVehicle =
    vehicles.find((vehicle) => vehicle.id === account?.selectedVehicleId) ?? vehicles[0] ?? null;
  const appointments = account?.appointments ?? [];
  const repairOrders = account?.repairOrders ?? [];
  const messages = account?.messages ?? [];
  const notifications = account?.notifications ?? [];
  const paymentMethods = account?.paymentMethods ?? [];
  const payments = account?.payments ?? [];
  const unreadCount = notifications.filter((item) => !item.read).length;
  const activeRepair =
    repairOrders.find(
      (order) =>
        order.status !== 'picked_up' &&
        order.status !== 'cancelled' &&
        (!selectedVehicle || order.vehicleId === selectedVehicle.id),
    ) ??
    repairOrders.find((order) => order.status !== 'picked_up' && order.status !== 'cancelled') ??
    null;
  const upcomingAppointments = appointments
    .filter((item) => item.status === 'requested' || item.status === 'confirmed')
    .sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt));

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      liveWithShop,
      account,
      profile: account?.profile ?? null,
      vehicles,
      selectedVehicle,
      appointments,
      repairOrders,
      messages,
      notifications,
      unreadCount,
      activeRepair,
      upcomingAppointments,
      signIn,
      signUp,
      signInDemo,
      signOut,
      addVehicle,
      updateVehicle,
      selectVehicle,
      bookAppointment,
      cancelAppointment,
      respondToEstimate,
      deleteAccount,
      sendMessage,
      markNotificationRead,
      markAllNotificationsRead,
      paymentMethods,
      payments,
      savePaymentMethod,
      removePaymentMethod,
      payDue,
      submitPickupAcknowledgment,
      updateProfile,
    }),
    [
      account,
      activeRepair,
      addVehicle,
      appointments,
      bookAppointment,
      updateVehicle,
      cancelAppointment,
      deleteAccount,
      liveWithShop,
      markAllNotificationsRead,
      markNotificationRead,
      messages,
      payDue,
      paymentMethods,
      payments,
      notifications,
      ready,
      removePaymentMethod,
      repairOrders,
      respondToEstimate,
      savePaymentMethod,
      selectVehicle,
      selectedVehicle,
      sendMessage,
      signIn,
      signInDemo,
      signOut,
      signUp,
      submitPickupAcknowledgment,
      unreadCount,
      upcomingAppointments,
      updateProfile,
      vehicles,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return value;
}

export { DEMO_EMAIL } from '@/data/seed';
