import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from './supabase';

const SYNC_QUEUE_KEY = 'bukas_sync_queue';
const MAX_RETRIES = 5;

export type SyncItem = {
  id: string;
  table: string;
  operation: 'insert' | 'upsert' | 'update';
  payload: any;
  conflictColumn?: string;
  status: 'pending' | 'synced' | 'failed';
  retryCount: number;
  createdAt: string;
};

async function getQueue(): Promise<SyncItem[]> {
  const raw = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
  return raw ? JSON.parse(raw) : [];
}

async function saveQueue(queue: SyncItem[]) {
  await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
}

export async function addToSyncQueue(item: Omit<SyncItem, 'id' | 'status' | 'retryCount' | 'createdAt'>) {
  const queue = await getQueue();
  const newItem: SyncItem = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    status: 'pending',
    retryCount: 0,
    createdAt: new Date().toISOString(),
  };
  queue.push(newItem);
  await saveQueue(queue);

  // Try to sync immediately
  await processSyncQueue();
}

export async function processSyncQueue() {
  const netState = await NetInfo.fetch();
  if (!netState.isConnected) return;

  const queue = await getQueue();
  const pending = queue.filter(item => item.status === 'pending');

  if (pending.length === 0) return;

  for (const item of pending) {
    try {
      let error: any = null;

      if (item.operation === 'insert') {
        const result = await supabase.from(item.table).insert(item.payload);
        error = result.error;
      } else if (item.operation === 'upsert') {
        const result = await supabase.from(item.table).upsert(item.payload, {
          onConflict: item.conflictColumn,
        });
        error = result.error;
      } else if (item.operation === 'update') {
        const { id, ...rest } = item.payload;
        const result = await supabase.from(item.table).update(rest).eq('id', id);
        error = result.error;
      }

      if (error) {
        item.retryCount += 1;
        item.status = item.retryCount >= MAX_RETRIES ? 'failed' : 'pending';
      } else {
        item.status = 'synced';
      }
    } catch {
      item.retryCount += 1;
      item.status = item.retryCount >= MAX_RETRIES ? 'failed' : 'pending';
    }
  }

  // Keep only pending and recently failed items (remove synced)
  const updatedQueue = queue.filter(item => item.status !== 'synced');
  await saveQueue(updatedQueue);
}

export async function getPendingCount(): Promise<number> {
  const queue = await getQueue();
  return queue.filter(item => item.status === 'pending').length;
}

export async function clearSyncQueue() {
  await AsyncStorage.removeItem(SYNC_QUEUE_KEY);
}

// Network listener that auto-syncs when connection returns
let unsubscribe: (() => void) | null = null;

export function startSyncListener() {
  if (unsubscribe) return;
  unsubscribe = NetInfo.addEventListener(state => {
    if (state.isConnected) {
      processSyncQueue();
    }
  });
}

export function stopSyncListener() {
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
}
