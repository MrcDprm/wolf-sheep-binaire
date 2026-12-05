/**
 * Koleksiyon seçimi (telefonda, AsyncStorage)
 *
 * Kurulum collectionStore.ts içinde; burada yalnızca telefonun depolaması verilir.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createCollectionStore } from './collectionStore';

export const useCollectionStore = createCollectionStore(() => AsyncStorage);
