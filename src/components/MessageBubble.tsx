import type { Message } from '../types';
import styles from './MessageBubble.module.css';

interface Props {
  message: Message;
}

function formatTime(timestamp: number): string {
  const d = new Date(timestamp);
  const h = d.getHours().toString().padStart(2, '0');
  const m = d.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

export default function MessageBubble({ message }: Props) {
  const isUser = message.sender === 'user';

  return (
    <div className={`${styles.bubbleRow} ${isUser ? styles.userRow : styles.botRow}`}>
      <div className={`${styles.bubble} ${isUser ? styles.userBubble : styles.botBubble}`}>
        <span className={styles.content}>{message.content}</span>
        <span className={styles.time}>{formatTime(message.timestamp)}</span>
      </div>
    </div>
  );
}
