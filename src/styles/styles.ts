import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 24, marginBottom: 10 },
  timer: { fontSize: 18, marginBottom: 15, color: '#555' },
  exercise: { fontSize: 32, marginBottom: 20 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    width: '80%',
    padding: 10,
    fontSize: 24,
    marginBottom: 20,
    borderRadius: 5,
    textAlign: 'center',
  },
  keyboard: {
    width: '80%',
    marginBottom: 20,
  },
  keyboardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  key: {
    flex: 1,
    marginHorizontal: 5,
    paddingVertical: 15,
    backgroundColor: '#ddd',
    borderRadius: 5,
    alignItems: 'center',
  },
  keyBackspace: {
    flex: 1,
    backgroundColor: '#f88',
  },
  keyText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  buttons: { flexDirection: 'row', justifyContent: 'space-around', width: '80%' },
  result: { marginTop: 20, fontSize: 28 },
  errorIndicators: {
  flexDirection: 'row',
  justifyContent: 'center',
  marginVertical: 10,
  gap: 8,
},

errorDot: {
  width: 14,
  height: 14,
  borderRadius: 7,
  backgroundColor: 'lightgray',
},
});

export default styles;