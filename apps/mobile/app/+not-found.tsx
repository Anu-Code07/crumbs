import { Message } from '../src/components/Message';
import { goBackToShop } from '../src/navigation';

export default function NotFoundScreen() {
  return (
    <Message
      title="We can't find that page"
      action={{ label: 'Back to shop', onPress: goBackToShop }}
    />
  );
}
