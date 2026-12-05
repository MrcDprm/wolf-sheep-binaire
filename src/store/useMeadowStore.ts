/**
 * Mera: alınan parçalar (telefonda, AsyncStorage)
 *
 * Kurulum ve kurallar meadowStore.ts içinde; burada yalnızca telefonun depolaması verilir.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createMeadowStore } from './meadowStore';

export const useMeadowStore = createMeadowStore(() => AsyncStorage);
