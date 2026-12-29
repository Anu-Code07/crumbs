import { StyleSheet, Text } from 'react-native';

/** Says on screen what is wrong with a block. Only drawn when showProblems is on. */
export const ProblemNote = ({ text }: { text: string }) => <Text style={styles.note}>{text}</Text>;

const styles = StyleSheet.create({
  note: {
    marginBottom: 8,
    padding: 12,
    borderWidth: 2,
    borderColor: '#B3202F',
    backgroundColor: '#FFF1F2',
    color: '#7A0F1B',
    fontSize: 14,
  },
});
