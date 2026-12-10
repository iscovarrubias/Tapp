import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'tapp.tutorial';

/** true si el tutorial ya se vio (o se saltó). */
export async function tutorialSeen(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY)) === '1';
  } catch {
    return true;
  }
}

export function setTutorialSeen(seen: boolean) {
  return AsyncStorage.setItem(KEY, seen ? '1' : '0').catch(() => {});
}
