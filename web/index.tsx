/**
 * Punto de entrada de la versión web (react-native-web).
 */
import { AppRegistry } from 'react-native';
import App from '../App';

AppRegistry.registerComponent('TApp', () => App);
type WebDocument = { getElementById: (id: string) => unknown };
const { document } = globalThis as unknown as { document: WebDocument };

AppRegistry.runApplication('TApp', {
  rootTag: document.getElementById('root'),
});
